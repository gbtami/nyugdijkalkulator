# PDF preparation: generalisation and migration (phase 226)

## Problem and scope

The statutory annual/final calculation is shared, but `prepareSimplifiedPdf`
currently chooses a single whole-year preparation branch. Several branches
encode the combinations and calendar years encountered during development.
`prepareDetailedPlan` then switches on the selected annual status and sometimes
on its year again. An accepted salary, EFO record, mandate and sickness record
cannot necessarily be combined even if each independently passes a supported
rule. Fixing another sample-specific annual branch will not solve that problem.

Authentic PDFs are discovery and regression inputs, not specifications of legal
applicability. The phase 219 coverage metric remains useful, but a conditional
result on the existing corpus does not measure generalisation. Do not equate
conditional preparation, exact MÁK baseline parity and a verified legal result.
All existing source/evidence limitations and public release gates remain.

## Inventory of annual preparation and date restrictions

The following is a code audit, **not an audit of every effective legal version**.
A date in this table describes the current implementation, not a finding that
other dates are legally excluded. Where both genuine transitions and incomplete
research influence a restriction, keep them distinct; a gap may remain until
verified. Consult the linked evidence documents before widening any window.

| Current branch or rule family | Implemented date/shape policy | Nature of restriction and migration target |
|---|---|---|
| `annual-review`, `ordinary-draft`, `divisor-draft` | Ordinary wage candidates, 1988–commencement; early-ceiling branch 1992–93; pre-1997 primary-occupation guard; exempt bonus 1988–90 and profit-share 1988–91; drafts from 1997 or 1994–96 | Some genuine transitions; review categories and candidate shapes are not statutory rules. Separate lexical/structural evidence from earnings eligibility; preserve exact known transitions and incomplete audit windows. [DIVISOR-DAYS](DIVISOR-DAYS.md), [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), [EXEMPT-BONUSES](EXEMPT-BONUSES.md), [PROFIT-SHARING](PROFIT-SHARING.md). |
| `early-baseline`, `daily-baseline` | 1992–93 early monthly/daily ceilings; 1994–2012 mixed daily cap | Genuine ceiling regime changes; current nonoverlap and absence restrictions are sufficient evidence conditions, not general legal limits. Make shared cap calculation consume eligible components and independently established ceiling days. [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md). |
| `jenyi-baseline`, `jenyi1993SicknessScenario` | 1992–96 matched salary, split March 1992; opt-in 1993 sickness-only extension | Historical primary-occupation and cap changes are real; isolated sickness year is an evidence/implementation restriction. Reuse annual absence reconciliation and period-cap rules; retain unidentified JENYI income uncertainty. [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md). |
| `reported-base-baseline` | 1989–2026 category-dependent branches; July 1989, 1992, 1993 and 2020 cutoffs; some post-2013 cases full-year only; sole proprietors restricted to historical periods | Real contribution regime transitions coexist with incomplete partial-period and eligibility evidence. Resolve category and statutory base by effective period; a supported contribution rate alone does not establish a usable PDF base. [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md). |
| `concurrent-baseline`, `sequentialWageMandateBaseline` | 1997–2026 except 2020 concurrent; 1997–2012 except 2010 sequential | Tny pre/post-1997 earnings distinction, ceilings and contribution changes are legal; whole-year exclusions reflect missing mixed-rate/transition support. Reuse reviewed relationship-level divisor and common cap; don't infer relationship identity. [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md). |
| `concurrent-mandate-scenario` | 1997, 1998, 2004, 2006, special 2010; partial recognition hard-coded to 2004/2010 | Sample-shaped implementation; 2010 payment-date transition genuine, historical exemption and cap allocation still unresolved. Separate wage/mandate contributions, identified vs unidentified absence, relationship coverage and distinct-payment assumptions. [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md). |
| `partial-insurance-baseline` | 2013–19 standard; opt-in 2000, 2007, 2009; bonus only 2000; unidentified absence only 2007 | Cap end and contribution floor transition genuine; single historical years and bonus gates implementation/evidence limits. Reconcile exact leave and annual counts independently of wages/bonuses; apply cap and service rules afterward. [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md). |
| `full-year-sickness`, `passive-sickness`, `sickness-evidence` | Full-year 2013–19; passive 1999–2011; ordinary sickness hint broad, accident/child-care hints 2013–19 | Distinct absence types and historical passive-sickness law; support windows also reflect incomplete evidence. Separate category, exclusion, interval/count and recognition; never infer exact dates of annual totals. [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md), [PASSIVE-SICKNESS](PASSIVE-SICKNESS.md). |
| `overlapping-wage-scenario` | 2002–03 capped; 2019 uncapped with exactly two full-month anchors and nested third wage | The cap transition is real; exact years and row counts sample-shaped. Separate coverage/duplicate detection, distinct-payment hypothesis and cap. Distinct dates/amounts cannot establish whether a record is a correction. [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md). |
| `concurrent-efo-scenario` | 2017, 2021, first half of 2022; one full ordinary wage row and disjoint EFO intervals | Explicitly narrower than existing date references; fixed/percentage transition July 2022 is real; gaps 2018–20 etc are implementation/audit limits. Separate reported statutory base, theoretical contribution, date-based references, coverage and fallback netting. [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md). |
| `ekho-scenario` | 2011–21; 2011 mixed mandate, 2012 partial recognition, leave 2011–13, overlapping wages 2011–14 | Sample combinations superimposed on real EKHO and cap transitions. Reuse leave, payment identity, cap and contribution components; do not infer subtype or settle disputed netting. [EKHO](EKHO.md). |
| `cooperative-scenario` | 1994–96 isolated matching base/wages, standard annual fallback | Pre-1993 special averaging and 1992 insurance transition real; narrow isolated shape and start year evidence limits. Keep unresolved subtype and ten-hour workday issues; use legal averaging only once inputs suffice. [AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md). |
| `benefit-baseline`, `historicalBenefitOnly`, `sequential-1996`, `mixed-1998` | Mixed benefit windows 1998–2000 and 2021–25, subtype exclusions; older exclusion-only unemployment 1990–92, GYES/GYED 1997–2000; named single-year branches | Actual benefit eligibility and tax changes are real; composite branch years are implementation restrictions. Normalize each benefit into a legally defined inclusion/exclusion group, retain missing benefit records and jointly recalculate tax/days. No arbitrary maximisation or invented inclusion amounts. [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md), [FAVOURABLE](FAVOURABLE.md). |
| `proportional-service`, `assumedContributionFloor`, `recent-employment`, `retirement-forecast` | 1997–2026 amount-service reference; mandate/sequential and floor subwindows; 2025–26 supplements; hypothetical 2027 | Separate service from divisor and cap; check statutory regime applicability, minimum-wage dates and award pack. Forecast is not historical reconstruction or enacted 2027 rules. [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), [2027-CHANGES](2027-CHANGES.md). |
| `missingEarningsScenarioDays`, reference-only AM/EFO, KATA, agricultural-producer and benefit upper bounds | Explicit hypothetical missing earnings; wider date-based research helpers than production preparation | Data insufficiency or unverified legal treatment, not a date to remove. A research reference is not preparation permission. [MISSING-EARNINGS](MISSING-EARNINGS.md), [KATA](KATA.md), [AGRICULTURAL-PRODUCER](AGRICULTURAL-PRODUCER.md). |

## Target interfaces and rule contract

Keep parser, evidence interpretation, legal rules, aggregation and final
engine separate. Build the new path incrementally behind the existing public
interfaces; do not create a second pension engine. A future intermediate model
should express the following, rather than a single mutually exclusive annual
status:

1. Source evidence: immutable table-specific row references, category hints,
   exact intervals or count-only absences, monetary cells with missing values
   preserved, recognition counts, and document coverage. No inferred employer
   identity from dates/serials. Never split aggregate money across transitions
   without adequate evidence.
2. Eligibility and dated rule selection: each rule has stable identity, exact
   income-date effective intervals, separate commencement applicability,
   required source facts, exclusions, evidence reference/status and supported
   fallback. Distinguish legal exclusion, unverified law, missing source fact,
   and unimplemented combination. Known legal windows are contiguous where the
   law is; unsupported gaps are named, not implicit year allowlists. Do not use
   tests or authentic samples as evidence of a legal effective interval.
3. Component decisions: regular/bonus/exempt/benefit/statutory special base,
   verified or explicitly assumed eligible gross, contribution treatment and
   ceiling group, relationship coverage, source ownership and reasons. Every
   relevant monetary cell is accounted for once per calculation alternative:
   earnings, deduction, corroborating evidence, explicit exclusion, absence,
   zero or unresolved. Row dates can independently support day decisions. No duplicated or omitted monetary inputs.
4. Day and service decisions: exact interval geometry separate from legal
   earning days, ceiling days and recognised/amount service. For concurrent
   insured relationships use `reviewedDivisorDays` (Vhr 16(3)) only after
   relationship evidence is established. Count-only absences are usable when
   the aggregate is identifiable; do not place them on invented dates or use
   union minus total when overlap cannot be determined. Do not deduct an
   absence twice from service already reduced by the authority.
5. Aggregation: combine compatible components; allocate shared caps only once,
   apply verified pension-specific deductions then perform annual notional tax
   once (not per row). Construct legally allowed favourable inclusion/exclusion
   branches before annual tax; preserve whole-history coverage and service
   constraints. Report each unresolved component rather than choose an
   incomplete annual subset. Reuse `PensionRow`, `PensionInput`, `netEarnings`
   and `calculateEstimates` where sufficient; extend contracts explicitly if
   they cannot represent the rule.
6. Produce both estimates and component/year traces; no silent approximation.
   Explicit development confirmations are scoped to one assumption and its exact
   source references, not all assumptions in a year. They are not proof, nor a future requirement
   to reconstruct missing payroll. Keep legacy adapters until migrated paths
   reproduce existing validated outputs and unsupported cases, then retire them.

## Migration sequence and acceptance criteria

| Step | Work | Exit criterion |
|---|---|---|
| 225 | Inventory; extract common source/date/money checks and calendar geometry; use existing fixed EFO reference | Existing behavior preserved on regression suite; new date/geometry tests independent of sample years. No new legal eligibility. |
| 226 | Scoped assumption acceptance and monetary-field accounting contracts | Exact scope checks through annual preparation, independent synthetic multi-assumption tests, field-level accounting including negative cases; legacy callers unchanged. See PREPARATION-HANDOFF. |
| Next | Ordinary absence/divisor and service reconciliation | Generic exact vs count-only absence evidence; single unambiguous owner; independently supported effective periods, leap/partial/cross-year and concurrent rejection/handling tests. 1988–89 are regression inputs, not rules. Reuse existing ceiling and wage/bonus paths. |
| Next | Ordinary wage eligibility and cap/deduction assembly | Reuse the same rule across supported periods, ordinary and overlapping distinct-payment hypotheses separated; compare legacy paths on independent synthetic records, new combinations and boundary dates. |
| Next | EFO component | Audit full dated EFO windows and netting; use reference tables rather than selected sample years. Support all identifiable cases within verified periods, including distinct/covered days as law allows. Handle cross-transition and unknown subtype without fabricating a rate. |
| Next | Mandate, EKHO and other reported bases | Remove sample-specific composition of absences, overlapping wages and special income when reusable rules and evidence permit. Retain independently unresolved caps, exemption and identity constraints. |
| Next | Favourable benefit branches | Generate complete, legally grouped alternatives from components; compare entire netted annual rows and aggregate pension inputs. Keep missing inclusion data unresolved; avoid arbitrary subsets. |
| Throughout | Shadow comparisons and adapter retirement | Compare prepared rows, service, assumptions, final amounts and failure reasons; no unintended expansion, narrowing or silent legacy fallback. Remove a legacy branch only when its legal and negative cases are covered. |

These are staged migration targets, not claims that the new pipeline exists.
Legal verification is per rule family and effective period, not per encountered
applicant-year. Do not add a new hand-picked year branch as a shortcut. If a
rule cannot be migrated safely yet, record why and keep the existing boundary.

## Test strategy

- Retain all independent MÁK observations and synthetic regressions. Use
  local authentic-document coverage audits as a separate integration check,
  never commit authentic inputs or applicant-derived fixtures.
- For every migrated rule, generate cases from independently invented inputs
  in each supported effective interval, including unobserved years, both sides
  of transition dates, leap years, partial periods and unsupported neighbours.
  Test combinations independently of sample years (e.g. salary + bonus + leave;
  salary + EFO + benefit; multiple periods; capped/uncapped as applicable).
- Test invariants: order independence where records have no ordering semantics;
  no double-counted calendar days, duplicated earnings or missing amount silently
  becoming zero; no duplicate reduction of recognised service; single annual
  tax computation; no unverified extrapolation. Geometry alone is not a legal
  divisor, especially when an active job has no earnings on covered days.
- Include negative cases for conflicting categories, unknown identity,
  missing fields, overlaps, insufficient coverage and incomplete effective law.
  Assert *why* preparation is blocked. Do not freeze known implementation
  gaps as statements of legal exclusion.
- Measure coverage over independent synthetic combinations per rule period,
  plus local applicant counts and automatic/conditional status. Passing test
  count alone does not establish generalisation or correctness. Independent
  legal and official numerical validation remains separate.

## Implemented phase 225 foundation

`preparation-evidence.ts` separates calendar interval validity, numeric field
checks, complete-year structural preconditions and aggregate geometry from legal
classification. The overlap adapter consumes coverage counts instead of its own
sets; EFO shares the complete-year source guard, and mandate/EKHO share the
basic date/money helpers. The legacy shape predicates and consent are retained.
`calendarCoverage` is bounded to 10,000 intervals to keep processing bounded;
it rejects malformed or cross-year intervals rather than splitting them. Its
counts are not eligible earning days. `fixedEfoIntervalBaseCandidates` consumes
the existing fixed daily reference for a contiguous interval instead of a
second hardcoded set of rates. It provides possible amounts only, not a proof
of entitlement, payment identity or deduction. See [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md)
for the incomplete amendment audit. The existing EFO year gate and all other
eligibility restrictions intentionally remain pending their migrations.

Tests exercise aggregate geometry across 1988–2026 and fixed EFO reference
amounts across 2010–June 2022, including years not yet supported by preparation.
They explicitly distinguish aggregate coverage from reviewed legal divisor days.
No legal evidence level, scenario acceptance, detailed fallback, release gate
or annual calculation formula is promoted by this extraction.


## Phase 226 contracts (no new legal coverage)

[PREPARATION-HANDOFF](PREPARATION-HANDOFF.md) is the independent review and
acceptance specification. An independently invented applicant-relevant history,
available PDF fields and applicable legal evidence are sufficient to justify a
migration. Private documents are not required to contribute.

`preparation-contracts.ts` defines two reusable contracts:

- `AssumptionScope` identifies one rule, year and exact set of table/page/serial
  references. `confirmPreparationAssumption` issues an in-memory token for an
  explicitly accepted scope, bound to the current immutable `RegistryReview`
  object. New reviews (including changed commencement dates) require new
  confirmations; do not mutate a review in place. `missingPreparationAssumptions`
  checks each requirement independently, including two instances of one rule.
  Neither source order nor equal serials in different tables broaden acceptance.
  This is application state, not an authentication/security credential or proof
  of legal validity. Existing annual preparation/estimate functions accept
  `{confirmations: [...]}` as an alternative to the year-only array. For each
  legacy adapter a scoped token must name that adapter's assumption and all of
  its annual source records. Old UI and CLI callers retain the legacy array
  path for compatibility only; no new component may use it. The dispatcher is
  still mutually exclusive. In particular EFO plus ambiguous overlapping wages
  is withheld even if both legacy assumptions are confirmed. No new UI consent
  flow or component composition is claimed in this phase.
- `accountMonetaryCells` checks that all seven monetary columns of each
  supplied earnings row are assigned exactly one reasoned role within one
  alternative. `absent` is a deliberately unused null, not zero; a required
  missing cell must be `unresolved`. Positive source amounts may be earnings,
  reported deductions, corroborating evidence or explicitly excluded; a paid
  contribution cannot directly be counted as earnings. Invalid amounts,
  duplicate/unknown cells, missing decisions and unresolved cells cannot yield
  complete totals. Dates, unpaid-day counts and service are a separate contract.
  The ledger accounts for whole cells, not allocation across periods or
  computed deductions; totals do not establish statutory eligibility and must
  not be interpreted as the pension engine's net earnings. Each alternative
  must supply its complete relevant row set. It is not yet wired into runtime
  annual preparation; the first migration must supply and reconcile its
  decisions, not merely add a ledger after the fact.

Synthetic integration tests exercise separate scoped confirmations in one
complete career through `prepareSimplifiedPdf` and `estimatePdfComparison`,
compare their results with the existing accepted legacy path, reject wrong
rules, wrong record sets and stale review tokens, and keep combined unsupported
cases blocked. An independently constructed wage/bonus/EFO ledger reproduces
the legacy annual gross inputs without counting reported contributions or
adding dates; alternatives, null/zero, missing and duplicated cells are tested.
These are engineering checks only. No new statutory rule, independent award
observation, assumption broadening, release permission or automatic coverage
increase follows.

For the first absence migration, write the handoff's acceptance cases before
changing eligibility, pass invented layouts through `reviewRegistry` and
`prepareSimplifiedPdf`, then compare complete careers through
`estimatePdfComparison`. Separate exact and count-only absence evidence,
recognised service, amount-service, ceiling days and earning days. Keep
transition/missing-source rejection tests and the legacy adapter until its
supported and rejected cases are covered.

### Phase 227 — first runtime migration

`ordinary-absence.ts` separates calendar reconciliation (typed exact/count-only
absences, recognised-day deficit and earning days) from the dated monetary
adapter. The latter uses `accountMonetaryCells` to produce the actual annual
inputs in the existing uncapped 2013–2019 ordinary regime. Exact leave and
count-only absence cases now share the same rule, with no sample-year list;
see [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md) for precise evidence bounds.
A sufficient full-period minimum-wage check permits missing exact dates without
inventing them, but low-pay count-only and unresolved bonus/service comparisons
remain unavailable. This is one migrated component, not yet support for all
historical regimes or composition with EFO/mandates. Existing historical and
clean exact-sickness adapters remain until separately migrated. The ledger
is now authoritative for gross totals in this path only. Scoped acceptance
for multi-rule composition and the legacy UI migration remain pending.

### Phase 228 — pre-ceiling ordinary earnings and absences

`ordinary-money.ts` shares the existing annual-review column mappings and the
runtime ledger for ordinary uncapped regimes. `ordinaryAbsencePreparation`
uses this component independently of the absence geometry. For income years
1988–1991 the already supported taxable profit share joins the bonus component;
explicit exempt fields are supported only in 1988–1990. The recognised service
is retained without the post-1996 proportional-service comparison. A fully
recognised multi-year insurance row can establish its annual slice when it
matches the annual wage interval exactly. A partial multi-year service total
cannot establish that slice. This latter geometry also applies in the migrated
2013–2019 regime. Existing clean candidate and capped/transition adapters remain.
See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md) for the legal bounds and tests.

### Phase 229 — capped ordinary absence monetary component

`ordinaryDailyCeiling` in `ordinary-money.ts` consumes separately reconciled
non-contributory days and ledger gross; it never allocates gross above a cap.
The existing daily-ceiling income interval 1994–2012 now supports the same
ordinary absence geometry as the other migrated regimes under a distinct
conditional rule. No individual applicant-year list. The accepted path
requires positive contribution corroboration, one matched ordinary
relationship, all monetary components within the reduced aggregate cap,
and (from 1997) regular pay sufficient for full amount service. See
[PARTIAL-INSURANCE](PARTIAL-INSURANCE.md) for precise evidence and limitations.

The first new record-scoped runtime UI acceptance uses
`capped-ordinary-absence`; legacy year-based acceptance is kept separate
for old mutually exclusive adapters, and cannot activate this component.
The amount-free coverage audit issues hypothetical scopes for its local
feasibility run only. Existing 2000/2009 exact-leave outcomes are preserved;
the unknown-absence adapter is not retired. The rest of the annual selector
and clean automatic wage paths are still legacy; mixed regimes, above-cap
allocation, and 1992–93/2020 transitions require subsequent work.

### Phase 230 — early transition monetary component

The 1992–93 ordinary absence component reuses `earlyAggregateCeiling` for
exact paid dates and tests a conservative allocation-independent bound under
the existing capped-period reference. Unlike aggregate capacity alone, the
bound requires the whole gross to fit in any possible capped payment bucket.
Count-only absence is supported in wholly uncapped or wholly daily periods;
partial capped months and unknown cross-transition absence placement remain
unresolved. `transition-ordinary-absence` is separate from the daily ceiling
confirmation. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md). The ledger and
calendar reconciliation are shared; no new year-specific whole-year scenario,
no replacement of the legacy no-absence/JENYI paths, and no legal evidence
promotion. The remaining modern transition, ordinary multiple-source
aggregation and above-cap allocation are separate migrations.

### Phase 231 — modern ordinary absence monetary component

The shared absence/ordinary monetary path now has supported conditional
cases through 2026. `ordinaryModernFloor` identifies pre-floor periods,
one-month no-uplift cases and an explicitly assumed absence of monthly
uplifts for high aggregate earnings. The 2020 ordinary deduction is unchanged
across July; the September floor boundary is independent. The multi-month
screen is not a proof of monthly payment allocation. New cases require
`modern-ordinary-absence` confirmation; low-pay missing allocation and new
absence-specific floor uplifts remain outside the migration. See
[PARTIAL-INSURANCE](PARTIAL-INSURANCE.md). Ordinary absence now has components
in all income regimes, not complete support for every record combination.
Keep legacy paths and release gates; composable multiple-source preparation
and independent component acceptance remain the next architectural task.

### Phase 232 — first relationship-level composition

`prepareOrdinaryRelationship` separates the single matched ordinary period
from annual orchestration; it supports no-absence components as well as
reconciled absence components. In the existing uncapped 1988–91 and
2013–19 regimes, the migrated absence path can now combine any number of
pairwise disjoint, exactly matched same-year employee periods. Every wage
and absence has exactly one date-compatible owner; all monetary cells are
revalidated together by the annual ledger. Keep per-component source refs
(including absence ownership), day evidence and minimum-wage references.
Emit one annual gross row and net it once in the existing engine.

This is the first composition step, not the general concurrent engine.
Reject ambiguous ownership, missing records, special income and overlapping
periods, and require full amount service under each component's regular-pay
reference after 1996. For periods sharing a month also check the combined
full-coverage minimum upper bound to avoid the partial-month/full-February
boundary. Do not sum individually rounded proportional reductions. Existing
clean no-absence annual paths and single-relationship legacy fallbacks are
unchanged. Capped, transition and modern-floor multiple relationships require
separate shared monetary and assumption logic, not independently applied
caps or implicit confirmations. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).

### Phase 233 — annual shared daily ceiling

Extend disjoint ordinary relationship composition to 1994–2012 under the
existing conditional daily-ceiling regime. Component preparation defers the
cap; the annual orchestrator revalidates the full monetary ledger, sums
nonoverlapping contribution-day evidence and checks one annual ceiling before
emitting the annual row. No individual component clips or applies a full
annual cap. Preserve scoped acceptance over all affected records, the
post-1996 full-service guards and no above-cap allocation. See
[PARTIAL-INSURANCE](PARTIAL-INSURANCE.md) for the legal/evidence boundary.
Concurrent relationships, early hybrid ceilings and modern monthly floors
remain separate composition migrations.

### Phase 234 — relationship-local modern floor composition

Extend the existing disjoint ordinary absence composition to 2020–2026
under Phase 231 assumptions. Apply `ordinaryModernFloor` to each matched
component before annual aggregation, preserve each screen in the relationship
trace and propagate any assumed multi-month no-uplift to the annual result.
Do not pool wages to satisfy a different relationship's floor. Retain full
amount-service and shared-month minimum bounds, record-scoped acceptance,
annual monetary accounting and annual netting. No new uplift, concurrent
service or low-pay composition rules. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).
The 1992–93 transition remains a separate shared-ceiling migration.

### Phase 235 — early transition composition

Extend the disjoint ordinary absence preparation to 1992–93. Reuse one
transition component for both the single and composed paths. Defer the
ceiling to annual aggregation, bound potentially attributable income in each
complete monthly bucket and in the combined 1993 daily pool, and account for
all gross only once. Keep the existing conditional attribution assumptions,
per-relationship complete capped months, count-only regime restrictions and
record-scoped acceptance. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).
All income years now have supported single and disjoint ordinary absence
cases; this does not establish general concurrent or mixed-category support.

### Phase 236 — compose ordinary and EFO monetary components

Use the effective-date EFO reference for each independently validated EFO
record, combine its monetary decisions with the ordinary relationship ledger,
and reuse the disjoint ordinary minimum and floor checks. In the first
uncapped 2013–2026 composition, EFO must be wholly covered by established
ordinary paid days. No additional day inference. Require separate scopes for
EFO eligibility/netting fallback and any ordinary monthly no-uplift fallback;
accepting just one is insufficient. New scope paths work without arbitrary
year lists, legacy adapters remain for compatibility. See [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md).
Future migrations must resolve the capped interaction and independent EFO
service/divisor days rather than merely extending the date range. Legal
uncertainty belongs to developers; missing source facts may warrant clearly
labelled estimates. Do not equate conditional acceptance with verified law.

### Phase 237 — independently recognised EFO earning days

Compose EFO-only periods and periods between ordinary employment components
in the uncapped regime. The first-table service evidence must match the
second-table EFO earning dates exactly and be fully recognised and disjoint.
Add those days to the annual divisor only under a distinct provisional
assumption; do not modify recognised service or apply ordinary proportional
service to EFO. A second EFO component on already covered paid days adds no
days. Do not infer missing dates or service from a monetary total. See
[CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md) for unresolved divisor wording and
netting, source guards and the evidence boundary. No cap integration yet.

### Phase 238 — EFO outside the historical ordinary contribution ceiling

For qualifying flat-levy EFO from August 2010 through December 2012, reuse
ordinary annual ceiling aggregation with only ordinary gross and contributing
calendar days. Keep the EFO subset and additional divisor days distinct;
require separate scoped acceptance for this historical pension interpretation
and retain the netting and independent-day assumptions. The annual engine
validates the explicit EFO subset and ordinary cap days, including zero
ordinary days in EFO-only years. No above-cap ordinary allocation or
pre-August 2010 EFO migration. See [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md).

### Phase 239 — distinguish the transitional EFO reference regime

The April–July 2010 special regime requires source evidence of the §7 branch
and the paid-net-wage pension base, unlike the later daily base. Reuse an
explicit dated reference-window classification; retain the unresolved
preparation guard rather than assume the later fixed base or ordinary wage
netting. See [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md). No new calculation
adapter or eligibility expansion. Prioritise the shared EFO pension-specific
netting rule before further rare historical source-shape research.

### Phase 240 — isolate annual tax from unresolved EFO deductions

Retain the provisional standard EFO netting in both modes. Actual EFO
contribution exemption and registry theoretical contribution are distinct
from pension-specific deductions. Reuse the unchanged annual notional tax
stage for synthetic-only deduction sensitivity comparisons; no production
rate selection or evidence promotion. See [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md).
Defer further EFO legal interpretation until new evidence or an independent
EFO-specific worked calculation becomes available.

### Phase 242 — modern mandate composition

Extend the phase 241 independent monetary component to 2020–2026. Use
separately dated 2020 envelopes for the provisional old-law subset, and the
standard unified rate thereafter. Keep the ordinary floor on each ordinary
relationship, not on mandate bases. Separate timing and ordinary-floor
acceptance from mandate eligibility. Do not infer the new 2026 separately
registered long-term regime. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md).

### Phase 243 — historical mandate composition

Reuse phase 241/242 mandate accounting and phase 233 shared daily ceiling
for 1997–2012. Defer relationship-level caps; one combined check includes
all wage, bonus and mandate earnings without adding mandate cap days.
Keep historical standard deduction and shared ceiling scopes distinct
from mandate eligibility. No inferred 36-hour exemption or payment dates;
retain January 2010 boundary and existing legacy adapters. See
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md).

### Phase 244 — independent ordinary mandate service

Exact fully recognised disjoint mandate pairs now add their own earning days
and historical ceiling capacity, with relationship-specific amount service
and a separate scoped assumption. Preserve authority entitlement days;
reuse existing proportional-service arithmetic and aggregate tax once.
Multiple full-reference components may compose; multiple low-reference
components and shared months remain unresolved rather than infer identity
or rounding. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md).

### Phase 247: compose a legally conditional exclusion

The historical secondary mandate component now demonstrates explicit
whole-cell exclusion alongside included wages and independent mandates.
The record-scoped primary/full-working-time hypothesis is separate from
monetary accounting and unique recognised-day reconciliation. No excluded
money is allocated to a ceiling or taxed. Part-time supplements require
additional legal and source evidence; they are not approximated by a
fraction or selected by maximisation. See PRIMARY-OCCUPATION phase 247.

Phase 248 reuses the mandate monetary ledger and existing annual netting for
explicit 2026 long-term mandates. The long-term trace records the reported
base, aggregate floor reference, fully recognised days and uncovered
additional divisor days separately. It never uses the ordinary mandate
proportional-service result. The separate scoped acceptance is required even
when another component's annual scope has already been accepted. See
[CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md#phase-248--separately-registered-long-term-mandates-2026-conditional-d).

### Phase 249 — uncapped EKHO alongside ordinary paid days

Account for original EKHO base cells in the shared ledger, preserve their
corroborating contributions, then convert the annual aggregate once before
passing it to the existing netting engine. Reuse disjoint ordinary relationship,
absence and minimum/floor checks. No independent EKHO divisor or service days.
Separate the original-base/full-rate/netting hypothesis from any ordinary
monthly floor assumption. Existing legacy adapters remain available for their
previously supported shapes. The 2013–2021 interval is a first migration;
capped years, later years and cross-special-regime composition are pending.
See [EKHO](EKHO.md#phase-249--uncapped-ekho-monetary-composition-20132021-d).

### Phase 250 — extend the uncapped EKHO component

The same original-base ledger and conditional netting now span 2013–2026
income before the supported award, including partial 2026 years. The 2022
payer-side change needs no separate individual monetary regime. Keep the
legacy adapter's interval, source scopes, ordinary floor checks and all
other regime exclusions; extend the arithmetic-only local diagnostic as
well. See [EKHO](EKHO.md#phase-250--later-uncapped-ekho-income-20222026-d).

### Phase 251 — historical capped EKHO composition

Reuse the ordinary component with deferred annual ceiling verification.
Check the entire original EKHO base (before conversion) alongside wages and
bonuses, plus independent period/union/group screens on EKHO envelopes.
Only emit the explicit non-clipped cap marker after the screen and require
a separate historical assumption scope; no allocation of above-cap amounts.
Retain legacy adapters and the provisional netting interpretation. See
[EKHO](EKHO.md#phase-251--historical-capped-ekho-composition-20082012-d).

### Phase 252 — original EKHO regime

Share income-year conversion and provisional deduction parameters between
preparation and annual netting. In 2006–07 the combined ceiling uses half
of the original base, unlike 2008–12. Preserve the original amount in the
ledger; convert once after aggregation. No independent EKHO days or
new cross-regime coverage. See [EKHO](EKHO.md#phase-252--original-ekho-regime-20062007-d).

### Phase 253 — separately recognised EKHO paid days

Reuse the EKHO original-base ledger and ordinary preparation. Add a separate
insurance/earnings match, full-recognition and converted-minimum screen for
disjoint independent EKHO periods, plus a source-scoped paid/full amount-service
assumption. The divisor increases only by those previously uncovered paid days;
service remains the reported total, and money is still aggregated exactly once.
Keep overlaps, low-base cases, ambiguous payments and EKHO-only years unresolved.
See [EKHO](EKHO.md#phase-253--separately-recognised-ekho-periods-20062026-d).

### Phase 254 — overlapping recognised EKHO periods

Reuse the full-recognition/converted-minimum independent EKHO component and
the authority's unique-day service proof for distinct wage/EKHO overlaps.
Require a separate annual-record-scoped all-relationships-paid hypothesis
(Vhr §16(3)); count only EKHO days outside wage coverage as additional
paid days. Merge intervals before the minimum screen; do not infer pay
from aggregate calendar geometry. Preserve historical cap and netting,
service totals, same-family overlap/absence/ambiguous-payment exclusions,
and final per-overlap-year gate. See [EKHO](EKHO.md#phase-254--overlapping-recognised-wage-and-ekho-periods-20062026-d).

### Phase 255 — first uncapped cross-regime composition

`mixed-regime-composition.ts` is an annual orchestrator for ordinary wages
and any two or three of the existing mandate, EFO and EKHO monetary
components, not one adapter per combination. Each wage relationship is
prepared once; family components account for original source cells, a
single ledger checks their completeness, and aggregate EKHO is converted
once. The existing annual engine applies one notional PIT calculation.
The simplified branch uses standard deductions for wages, mandates and
EFO; the detailed branch reuses the 2013–2019 17% mandate subset; EKHO
keeps the provisional 5.5% deduction on 61% converted gross in both.
From 2021 ordinary mandates share the standard 18.5% rate. The annual
engine permits the existing explicitly composed 2013–2019 mandate marker
alongside EKHO only if a positive ordinary remainder survives.

This first migration covers 2013–2026 uncapped income, excluding mandates
in 2020; 2020 EFO plus EKHO remains eligible. Require at least one matched,
fully recognised, absence-free ordinary wage relationship, mutually
disjoint insurance, and payment-only special records contained in one
ordinary relationship. The wage-only full-service and monthly-floor
screens cannot be cured by special earnings. Reject ambiguous source
flags, same-family mandate/EFO overlaps, duplicate EKHO or identical
cross-family envelopes/bases, and all unsupported source cells. Count
only wage days and keep the authority's recognised service total. No
independent periods, 2020 mandate attribution, separately registered
long-term mandates, capped years or absence reconciliation in this path.
Keep legacy adapters and all release/export gates. See the phase 255
entry in [LEGAL-EVIDENCE](LEGAL-EVIDENCE.md) for inherited hypotheses.

### Phase 256 — 2020 cross-regime mandate timing

Extend phase 255 to standard mandates in 2020 only when each reported
mandate period lies wholly on one side of July 1. Reuse phase 242's
conditional payment attribution; reject crossing rows rather than
prorate their bases. `mixed-regime-2020-timing` covers exactly the mandate
earnings records in both halves. Preserve the 18.5% simplified deduction
and track the aggregate first-half subset for detailed 17% netting via
`2020-H1-composed-standard`; the existing annual engine now permits this
marker with EKHO only if a positive ordinary remainder survives. EFO
and EKHO assumptions, wage floor scope, unique paid days and one annual
PIT calculation remain unchanged. No new rates or independently verified
payment dates; see LEGAL-EVIDENCE phase 256. All existing exclusions and
release gates remain.

### Phase 257 — historical capped cross-regime composition

Extend the phase 255 orchestrator to 2006–2012 (EFO only from August
2010). Defer the ordinary wage component's annual ceiling and verify
one combined pool: wages + bonus + mandate + the statutory historical
fraction of original EKHO base, excluding flat-levy EFO. Reuse the EKHO
conservative envelope/union/interval-group screen and reject over-cap
amounts rather than allocate. The annual engine repeats the cap check
with a narrowly guarded `assumedCappedMixedRegime` marker and explicit
cap days equal to divisor days; preserve legacy single-family guards.
Retain distinct payments, fully recognised absence-free wage coverage,
individual family confirmations, and a separate historical ceiling scope.
Reuse the detailed historical mandate subset and conditional 2010
post-Jan-10 window. No new rates, separate day paths, clipping or
release/export permissions. See LEGAL-EVIDENCE phase 257.

### Phase 258 — separately recognised mixed-regime periods

Extend the phase 257 orchestrator with disjoint, fully recognised special
periods, each with a single exact category/date match and no competing
payment envelope. Keep at least one prepared ordinary wage period and two
special families. Payment-only special records still require ordinary paid
coverage. Reuse the phase 244 mandate period service screen and reduction,
phase 253 converted EKHO minimum screen and shared-month wage/EKHO check,
and phase 237–238 EFO independent-day hypothesis. Never infer recognition
from a payment. Reject independent mandate periods sharing a month with
another relationship or more than one low mandate period; do not pool
income to cure a low mandate. All overlapping insurance, partial recognition,
absences and long-term mandates stay blocked in this path.

The ledger is unchanged. Record the matched refs, divisor days and amount
service days for each independent period; require one separate scoped
confirmation per independent family. The authority's entitlement total
is not increased. Apply only the separately calculated mandate reduction
in both estimation modes. For 2006–12, cap days equal total paid days less
independent EFO days. The annual engine requires the explicit capped mixed
marker and, when cap days differ, `assumedMixedIndependentEfoDays`, with
consistent positive days and plausible EFO base. It repeats the same cap
and subset checks; this is not independently verified source evidence.
Also carry the historical EKHO reduced/private-rate ambiguity screen into
the mixed path. No new legal parameters, release/export permissions or
legacy retirement. See LEGAL-EVIDENCE phase 258.

### Phase 259 — long-term mandates in mixed composition

Treat `long-term-mandate` as a distinct preparation category within the
mandate family, available for 2026 income only. Reuse the standalone
reported-floor helper and mandate monetary component. Each independently
matched long-term period keeps all recognised days in both the divisor and
amount-service, with a separate floor/base trace and exact paired-record
scope; do not apply ordinary proportional service to it. Combine the two
mandate bases once in the ledger at the common 18.5% rate; EKHO conversion,
EFO hypotheses and annual taxation remain unchanged. The mixed dispatcher
runs before the long-term-only guard, which still blocks unsupported cases
from unrelated legacy adapters. Two distinct special families and ordinary
wages remain required. All overlapping insurance, partial recognition and
absences remain outside this path. See CONTRACTUAL-ELIGIBILITY phase 259.

### Phase 260 — distinct-category overlapping mixed periods

Keep the phase 258–259 monetary components and matched record requirements.
Permit distinct categories to overlap (ordinary and explicitly registered
long-term mandates retain separate preparation categories), with no
same-category insurance overlap or competing same-category payment.
Require the reconciled unique service statement and a separate annual
record-scoped paid-overlap assumption. Each ordinary wage and ordinary
mandate overlapping another recognised period must independently meet its
period minimum; a reduced ordinary mandate may only be disjoint, with the
existing restrictions on shared months and multiple rounded reductions.
Retain EKHO's individual converted-gross minimum and screen its combined
union with wages excluding gaps; retain the EFO and long-term floor/service
hypotheses. `reviewedDivisorDays` consumes the matched paid envelopes; a
second calculation omits EFO to establish the ordinary ceiling union.
The annual `overlapDays` trace counts dates with at least two recognised
periods once; `additionalDays` per special period is incremental after
wages and earlier family records, not a legal attribution of service.
Summing additional days plus ordinary days must reproduce the divisor.
Only EFO-exclusive days decrease `capDays` relative to the divisor. Keep
separate monetary ledger, amount-service reductions and entitlement days.
Final preparation requires accepted scopes for all overlapping years;
2020 mixed geometry is opt-in without changing mandate timing guards.
See LEGAL-EVIDENCE phase 260. Same-category overlap, partial recognition,
absences and unresolved reduced-service allocation remain deferred. No
legacy adapter retirement or change to public release gates.

### Phase 261 — legacy retirement audit

The ten conditional legacy assumption families have been inventoried and
compared on representative synthetic cases. See [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md)
for common numerical results, non-equivalent assumption scopes, preserved
legacy-only cases and a historical mandate payment-window guard discrepancy.
Keep all legacy dispatch and calculation paths until each retirement criterion
is satisfied; the automatic baseline paths require a separate audit.

### Phase 262 — independent review corrections

Address the four reproductions in [PREPARATION-HANDOFF-PHASE-261](PREPARATION-HANDOFF-PHASE-261.md).
Compare the ordinary regular amount against `minimumWageTotal`, not rounded
`amountDays`, in the count-only, bonus, capped low-pay, modern floor and
shared-month screens. Preserve rounded amount-service arithmetic itself.
The 2021 February 28–March 1 fixture with one paid day rejects 100 and
5,579 HUF but accepts 5,580 HUF with the existing no-uplift scope.

The combined preview uses a single typed offer (explanation and legacy or
scoped action). Prefer the composed alternative when both qualify; retain
individual legacy actions. The dual-eligible 1998 mandate fixture checks
both rendered actions and missing-scope rejection.

Composed EFO can prepare a disjoint year in a career with otherwise
reconciled concurrent service. Keep the existing overlap-year restriction
and final career-level accepted-overlap check. The independent 2018 EFO /
2021 EKHO fixture compares standalone annual rows and checks missing overlap
acceptance and an incorrect authority total. Do not equate service geometry
with earnings evidence.

Review-wide guard audit: ordinary absence (both paths), ordinary mandate
(except its specific concurrent paths), complete-year source evidence,
legacy partial-insurance, mandate, EKHO, cooperative, mixed-1998,
sequential-1996, benefit and sickness paths still have restrictive global
checks. Reported-base and JENYI paths have their own reconciliation policies;
EKHO and mixed composition have explicit concurrent-service allowances.
`probe-details` also contains global checks. These are potential additional
cross-year coverage restrictions, not newly verified calculation bugs.
Keep their guards until each annual path is audited with positive and
negative career-level fixtures. No global weakening is part of phase 262.
The remaining direct amount-day comparisons in the historical legacy
absence/mandate and EKHO screens also check the monetary threshold; the
proportional-service trace uses day equality only to omit a zero reduction.

Private mode comparison corrects its historical absence confirmation filter.
If the public estimate is calculated but has no prepared detailed branch,
and an automatic absence exists, the local diagnostic can explicitly
reconcile unchanged annual rows with fallback-only decisions. It labels
this `comparisonBasis: unchanged-baseline`; a real prepared detailed
comparison is `prepared-detailed`. Do not replace unavailable or favourable
branches or silently accept unmatched year confirmations. The public
estimation path is unchanged.

No new statutory rate, award rule, independent legal validation, authentic
PDF observation or release permission. Preserve the phase 261 historical
mandate cap discrepancy and all legacy adapters. Next: EFO retirement audit
and compatibility work only after these corrective checks.

### Phase 263 — retire legacy concurrent EFO

The single-family EFO path now exclusively uses `composedEfoPreparation`
with exact component scopes. Remove the old narrow annual adapter and
`concurrent-efo` legacy rule ID; move the trace definition into the composed
module with mandatory ledger and floor fields. Keep stable diagnostic and
result status names to avoid unnecessary downstream migrations. Do not
convert a year-only or old record token into new scopes. Other legacy
acceptance contracts remain unchanged. The private official export guard
continues to reject EFO; the hypothetical coverage audit already uses the
scoped path. See [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md#phase-263--concurrent-efo-retired)
for the pre-removal synthetic matrix, frozen calculation checkpoints and
explicitly rejected malformed old-domain records. No new legal rule or
release approval. Nine legacy assumption families remain.

### Phase 265 — distinct wage-payment accounting

The shared `overlapping-wage-composition` component selects exact unique wage
anchors for disjoint recognised ordinary relationships, screens anchor minimums
independently, and accounts for additional wage reports without adding days.
Standalone, mandate and EKHO preparation reuse it; their annual ceiling and
netting calculations remain independent of payment identity. Distinct-payment
confirmation is record-scoped, not proof of correction provenance. No change
to the legacy adapters or public release gates. See [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md).

### Phase 266 — unidentified absence component

`ordinary-absence` can select an exact amount-free, unqualified absence
interval for the post-1996 capped ordinary regime under a new annual-source
scoped hypothesis. Ownership and the recognised deficit must reconcile within
one matched relationship; all monetary cells retain original references.
Standalone, mandate and EKHO preparation reuse the relationship helper,
with explicit additional acceptance for the special-income paths. No parser
reclassification, guessed dates, relaxed payment-overlap guards or new rates.
See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-266--scoped-unidentified-non-earning-interval-composition).

### Phase 267 — distinct wage and exact absence composition

`distinctOverlappingWages` accepts optional exact absence rows, checks
unique ownership and uses `prepareOrdinaryRelationship` for each anchor.
Extra wages are accounted separately and cannot cover absence dates or
supply additional day evidence. Require both the distinct-payment scope and
`distinct-wage-exact-absences` with all involved refs; unidentified and
monthly-floor scopes are retained. The standalone, mandate and EKHO callers
use the same helper and enforce their own annual caps and special-income
restrictions. No count-only allocation or unresolved partial recognition,
no arbitrary wage anchor and no new legal formula. EFO/mixed integration
and legacy fixtures with additional payment/absence conflicts remain open.
See OVERLAPPING-EARNINGS and LEGACY-RETIREMENT.

### Phase 268 — EFO and mixed distinct wage integration

The EFO and mixed preparation paths now consume `distinctOverlappingWages`
when there are more ordinary wage records than ordinary insurance anchors.
Each path checks anchor-only minimums before adding extras to the ledger;
extras do not supply coverage, service, or monthly-floor evidence. In mixed
composition the wage/EKHO union minimum also excludes extra payments. Keep
family-specific historical cap and payment restrictions, including the
2006–07 EKHO half-base cap and EFO outside the cap. The same distinct wage
and exact absence scopes are required; unknown absences retain their own
scope and 1997–2012 boundary (within the caller's effective years).

For mixed exact absences, require the distinct wage group, disjoint insurance
relationships, and no special payment covering any absence date. Build the
reviewed divisor from the matched anchor's paid intervals (subtract exact
reconciled absences), and separately compute non-EFO paid coverage for the
historical cap. Check the divisor against both the calendar geometry minus
absence days and the incremental day accounting. Recognised service is not
reduced twice. Mixed overlaps without absences still use the existing unique
service reconciliation. Existing EFO disjoint insurance and exact independent
EFO conditions remain unchanged. No general mixed single-wage absence path,
count-only allocation, concurrent absence allocation, or adapter removal.
See OVERLAPPING-EARNINGS. No new legal interpretation or release approval.

### Phase 269 — same-window wage groups

The shared distinct-wage component now returns prepared relationship
components and all original matching wage references. All five callers
reuse them rather than rebuilding the relationship from a single selected
wage. For fully recognised absence-free exact-window groups, the ordinary
relationship preparation reconciles the common interval once and combines
separately accounted source ledgers before the period minimum, floor and
ceiling screens. Extra nonmatching wage payments remain money-only. Each
matched group's original refs are retained in the additional
`distinct-wage-same-window` scope and in applicable monthly-floor scopes.
The mixed reviewed divisor receives all owned exact-window records as one
relationship, not multiple insurance relationships. Duplicate date/amount
records, ambiguous coverage, absences in grouped years and all existing
family restrictions still fail closed. No synthetic source row or annual
netting change; no evidence or release promotion. See OVERLAPPING-EARNINGS
phase 269 and LEGACY-RETIREMENT.

### Phase 270 — additional wage envelopes spanning exact absences

Permit a money-only extra within one uniquely matched ordinary insurance
owner to span reconciled absence dates under the additional
`distinct-wage-absence-envelope` scope. Require a nonempty paid part of the
envelope; in capped years screen the extra against its reduced paid-window
reference without allocating money to dates. Anchor minimum/floor, unique
paid-day reconciliation and reduced shared annual ceiling stay unchanged.
All five callers pass the new scope and affected-count trace through to the
Hungarian confirmation and accepted result. A mandate `unpaid-unmatched`
diagnostic may pass only with a reconciled wage group or existing scoped
unidentified absence path; other special-payment and ownership guards
remain. Same-window groups with absences and cross-owner spanning extras
are not generalized. See OVERLAPPING-EARNINGS phase 270; D/U unchanged.

### Phase 271 — retire legacy overlapping wages

The wage-only overlap path is exclusively composed; the old rule and
fallback, UI action and diagnostic fallback are removed. Preserve result
and diagnostic names, but never accept the retired year-only or scoped
legacy rule as component confirmation. `OverlappingWageTrace` is owned by
`overlapping-wage-composition.ts` and requires complete monetary accounting.
A pre-removal synthetic matrix and independent captured checkpoints are
recorded in [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md#phase-271--legacy-overlapping-wages-retired).
Low historical wage and same-window-cap discrepancies intentionally remain
unresolved; malformed references and impossible workday counts cannot
bypass the composed guards. No change in composition formulas, ORD-27 D/U
status, official export restrictions or release gates.

### Phase 272 — retire historical unpaid leave

Remove the historical branch of `partialInsuranceBaseline` and its
legacy assumption ID and UI action. The existing scoped ordinary absence
component owns capped day/monetary reconciliation, including the 2007
unidentified interval hypothesis. Preserve result/diagnostic identifiers
and the separate automatic 2013–2019 fallback. No year-only acceptance
translation, calculation or legal rule change. The compatibility matrix
and frozen reference outcomes are in LEGACY-RETIREMENT phase 272; the
same historical export and public gates remain.

### Phase 273 — overlapping ordinary mandate payment envelopes

Share `overlappingMandatePaymentScope` between standalone mandate and
mixed-regime preparation. Test every overlapping pair of ordinary mandate
payment records for distinct reporting windows, unique common ordinary
insurance ownership, and no competing mandate insurance or absence.
The scope contains the affected earnings and owning insurance references
once each, alongside the existing annual, timing, and cap scopes. A
non-overlapping input requires no new scope. Preserve the existing day
calculation and original monetary cells, and disclose the extra hypothesis
before and after confirmation. No same-window group, separate insured
mandate overlap or absence-envelope extension for special payments.
See CONTRACTUAL-ELIGIBILITY and LEGACY-RETIREMENT phase 273.

### Phase 274 — special-income reporting envelopes and absences

Share `specialAbsenceEnvelopeScope` and `paidEnvelopeDays` across mandate,
EKHO and mixed preparation. Affected money-only ordinary mandates and EKHO
payments must lie inside one ordinary insurance interval and span at least
one paid day as well as exact, disjoint absence dates already reconciled by
the ordinary preparation component. A new scope covers the affected
payment, absence and owner references without consuming any extra monetary
cell or day. Affected historical mandate windows must fit the reduced daily
reference; historical EKHO union and grouped window screens use the reduced
references while preserving each income year's cap fraction. Annual ceiling
capacity and service/divisor days remain those established independently.
No special insurance in the year with this new hypothesis; no EFO/long-term
mandate absence envelopes. Mixed preparation still requires the existing
wage-group path for absences. Distinct overlap and ordinary absence scopes
remain required where applicable; Hungarian offer and accepted assumptions
disclose the new hypothesis. No legal formula or release change. See
CONTRACTUAL-ELIGIBILITY and EKHO phase 274; D/U unchanged.

### Phase 275 — collective wage coverage of one insurance relationship

The shared wage-group component also accepts a nonmatching collection of
regular wage records when every record touching a fully recognised ordinary
insurance interval belongs wholly to that interval and the records form an
exact, disjoint, gap-free partition. Internal boundaries must be month
starts; partial exterior months are permitted. Require each reported
segment independently to meet its existing period-specific monetary minimum,
positive reported contribution, supported ordinary monetary fields and
historical daily window limit. The group must also meet the existing
relationship and annual screens. Do not select a primary record, synthesise
a source row, allocate earnings, or compensate a low segment with another
segment's earnings. Aggregate original monetary decisions and count the
relationship days once. Modern multi-month segments still require a scoped
no-monthly-uplift hypothesis where applicable.

Return the actual anchor records by insurance owner so all consumers use
the reconciled group, not a reconstructed exact-date match. EKHO covers all
matched segment dates; EFO may lie across a segment boundary within the
same ordinary owner, without additional days; mixed preparation uses all
segments in `reviewedDivisorDays`. The new `distinct-wage-partition-coverage`
scope covers the affected owners and original records (all ordinary sources
when no overlapping wage scope is required). If another owner has overlapping
wage reports, retain both assumptions. Disclose the partition hypothesis in
Hungarian before acceptance and in the result. Uncomplicated split wages
already accepted by the ordinary baseline keep their original path.

The shared wage component's existing 1997–2026 interval, 2026 award preview,
and narrower family effective intervals remain in force. No partition with
absences, partially recognised or overlapping ordinary insurance, mid-month
internal splits, crossing owner boundaries, incomplete coverage or extra
payments touching the partitioned owner. Calendar geometry is not proof of
payroll identity or of actual paid dates. Existing Tny §22, §39, §43, Vhr
§16 and §56 evidence and phase 218 NYENYI observations apply; no new verified
legal rule or statutory rate, evidence D/U and all release/export gates
unchanged. See LEGACY-RETIREMENT phase 275 for migration limitations.

### Phase 276 — same-window wage groups with exact absences

Combine the phase 269 exact-window group with the phase 267 reconciled
absence component. For 1997–2026 income in the 2026 preview, each group
still belongs to one disjoint ordinary insurance owner. The first wage row
supplies the common interval, not a uniquely identified primary payment.
The ordinary relationship ledger now accounts for all exact-window wages
and each owned absence row exactly once. The existing
`distinct-wage-same-window` scope includes the relevant absence references;
`distinct-overlapping-wage-payments` and `distinct-wage-exact-absences`
remain separately required, along with applicable unidentified-absence,
modern floor, historical ceiling and narrower-envelope scopes. No new
assumption ID or annual netting path. The UI discloses the reduced paid-period
minimum and unchanged absence treatment.

Use the combined exact-window regular earnings alone to check the paid-period
minimum. Do not use rounded service days to pass a low group or narrower
extras to rescue it. Keep the reduced group-window and annual historical cap
screens, exact recognition reconciliation, existing family-specific absence
restrictions and full monetary ledger. Count-only/overlapping/monetary
absences, inconsistent recognition, identical-looking payments, ambiguous
owners, wage partitions with absences and low groups remain unresolved.
Narrower extras spanning absences still need the phase 270 scope.
Unidentified absences remain limited to 1997–2012. No new evidence
about payment identity, legal eligibility, payroll timing or settlement;
existing ORD-27, SRV-01/05/06 and phase 218 evidence apply, D/U unchanged.
The original 2013 legacy EKHO fixture still conflicts with recognised-day
evidence; a synthetic variant reducing recognised days by its eight exact
unpaid-leave days is composable. Preserve the legacy adapter and release gates.

### Phase 277 — cross-owner wage reporting envelopes

The shared wage component can establish an otherwise unmatched, fully
recognised ordinary relationship from a single regular wage report which
contains its entire interval and spills into exactly one adjacent ordinary
relationship. The latter must have its own unique exact-window report and
both components must independently satisfy the monetary minimum and other
existing screens. Calendar coverage cannot contain gaps or overlapping
insurance. A report covering both entire owners is not eligible. No absence
records or partial recognition are admitted to this new path. Other reports
cannot touch the unmatched owner. Existing extra-payment and partition paths
are preserved.

`distinct-wage-cross-owner-envelope` scopes the original insurance and wage
records. It explicitly assumes that the entire spilling payment belongs to
the unmatched owner, not that the reporting dates identify the owner. The
ordinary gross ledger uses the unmodified monetary source; the owner's own
insurance interval supplies the paid days, monetary minimum, conservative
historical relationship cap and modern floor screen. The mixed-regime
reviewed divisor uses those established paid intervals rather than passing
an out-of-owner monetary envelope to the divisor helper. Neither dates nor
money are fabricated or apportioned. The general distinct-payment, historical
ceiling and modern floor scopes remain separately required when applicable.

The five general preparation families propagate the additional scope and
trace, including the Hungarian explanation and confirmation summary. The
original 2011 legacy EKHO history is still unresolved because its absence
and other-work evidence is not addressed here. No new legal rules or
release changes; D/U remains unchanged.

### Phase 278 — recognition versus absence evidence

Keep relationship-level recognition, assumed earning days and historical
ceiling days distinct. The 2011–2013 legacy EKHO exceptions are not general
composition rules. Diagnose the count discrepancy in the local blocked-year
probe without modifying records, guessing benefit status, or issuing a new
assumption. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-278--recognition-versus-absence-evidence-audit).

### Phase 279 — generic absence proposal guard

The clean annual/document-boundary proposal and the incomplete ordinary
subset now require disjoint, exactly dated, amount-free supported sickness
with unique fully recognised ordinary insurance ownership before deducting
an absence from the generic divisor. Otherwise the generic proposal is
blocked (or the affected wage omitted from an explicitly incomplete subset).
Preserve the separate reconciled absence, composed and legacy paths; do not
reinterpret reported recognition or infer a legal exception. See
[PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-279--generic-annual-absence-reconciliation).

### Phase 280 — explicit other-work regime alternative

A calculation-local category view allows the existing mandate and mixed
components to consume a narrowly corroborated broad work payment in 2010–12.
The original review, source category and ledger references remain unchanged.
A separate scope binds the regime hypothesis to the affected records; no
insurance is fabricated and no additional days are inferred. See
CONTRACTUAL-ELIGIBILITY for the legal references, exact ratio screen and
limitations. General composition still requires its original annual and
relationship-level evidence. No legacy retirement or release-gate change.

### Phase 281 — shared fully recognised sickness evidence

Move the phase-279 generic evidence check into `pdf/sickness-evidence.ts`
and reuse it in the standalone divisor draft consumed by the ordinary
concurrent baseline. Classification, monetary emptiness, unique employee
ownership and disjointness must be established before the calendar union;
reject duplicate table-local source references, missing source rows and
invalid calendar intervals there as well. Keep the existing stricter capped
and transition guards, service reconciliation and concurrent proportional
service disclosure. Dedicated composed and legacy paths retain their existing
contracts, and no recognition counts or pension formulas change. See
[PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-281--concurrent-baseline-and-divisor-draft-absence-consistency).

### Phase 282 — special payment envelopes across successive employment

After independently preparing every ordinary relationship, use
`pdf/special-cross-relationship.ts` to recognise payment-only ordinary mandate
and EKHO records spanning two or more consecutive, non-overlapping ordinary
insurance intervals. Their entire reporting window must be covered; no gap,
intersecting absence or competing special insurance is accepted in the new
cross-relationship path. Exact separately insured records continue through
their existing exact-match paths. The shared geometry is not evidence of
payment dates, payer identity or simultaneous earnings. The new
`special-payment-cross-relationship` scope covers each crossing earnings
record and all intersected ordinary insurance records. The family-specific
scopes, wage/minimum/floor checks, historical cap and window checks, and 2020
timing restrictions remain mandatory. No amount is split across owners; no
additional divisor, ceiling or service days arise from this envelope.

Reuse this geometry for the phase-280 corroborated broad work label in its
existing 2010–12 window and for overlapping ordinary mandate envelopes with
separate distinct-payment confirmation. Same-window mandate corrections,
EFO and long-term mandate crossing extensions, and cross-owner absence
windows are not supported. Standalone EKHO previously accepted contiguous
ordinary coverage; it now additionally requires the explicit crossing scope.
The original 2011 legacy EKHO fixture still conflicts with absence/recognition
evidence; do not migrate it by silently changing the authority's recognition.

### Phase 284 — bonus-bearing distinct ordinary wage groups

Reuse the existing ordinary gross-cell ledger for taxable ordinary bonuses
on exact anchors, same-window groups, narrower money-only payments, complete
month-aligned partitions and scoped cross-owner reports. The regular wage
alone must still meet each paid-period minimum and the combined ordinary
minimum; bonus money cannot establish full amount service or a modern
no-uplift floor. Standalone bonus-only records, profit sharing, exempt
payments, ambiguous duplicates (including equal regular amounts with
unequal bonuses), missing contribution evidence and unresolved absence
geometry remain excluded. No payment-date or monthly allocation is inferred.

For the 1997–2012 daily-cap period, screen regular plus bonus at the original
reporting window, the actual paid owner or segment, reduced paid absence
windows and the annual shared ceiling. EFO's ordinary-only ceiling must
include the extra wage bonus as well as the anchor bonus; the other special
families already use the full bonus ledger. Preserve the existing separate
EKHO original-base, mandate and EFO cap treatment. Days and service are
unchanged. All prior source-scoped acceptance and floor hypotheses apply,
with the actual bonus cells included in the review binding. No new legal
parameter or automatic eligibility. The original 2010 exact-leave legacy
mandate fixture now composes with numerical parity; see LEGACY-RETIREMENT.

### Phase 285 — count-only residual recognition deficit

Keep default ordinary reconciliation exact. The opt-in residual component
requires positive recognised days below the span less disjoint, exactly dated
unpaid leave. The residual is a count, not a new absence row, a date allocation
or a classification. Do not mix it with sickness, an unidentified absence
record, count-only leave, a partition or a same-window group. The matched
wage's regular money must meet the paid-period minimum calculated using only
known leave (an upper bound for any placement of the residual days); no
proportional service is reconstructed from that bound.

The initial caller is the existing 1997–2012 capped ordinary mandate
composition for a single ordinary insurance owner, exact wage anchor and
additional overlapping wage payments, without separately insured mandates.
This is an implementation boundary, not a statutory interval for residual
days. Other special-income, uncapped and standalone wage callers do not opt
in. Keep the original contribution corroboration, eligibility, timing,
source uniqueness and all monetary-cell checks. Both the additional wage
(regular plus bonus) and mandate windows must pass the conservative daily
ceiling screen using max(0, window days minus intersecting known leave minus
residual days). Reject empty paid windows and do not use the reporting-window
excess exception for this path. The annual combined ceiling uses the reduced
count; it does not allocate amounts among payments. No payment adds days.

Require the additional `unexplained-recognition-deficit` assumption with
all annual source references, separate from the exact-absence, eligibility
and historical ceiling scopes. Both estimate modes keep the reported service
time and disclose the residual assumption; no diagnostic exports of the
private count are added. Existing legacy acceptance is unchanged, and the
new component cannot be confirmed by a year-only token. See LEGACY-RETIREMENT
and LEGAL-EVIDENCE for synthetic parity and remaining blockers.

## Phase 306 — exact mixed anchors with absences

When the distinct overlapping-wage component is unavailable, the mixed
preparation may use one exact wage record for each disjoint ordinary
insurance relationship in 2006–2019. This extension requires all insurance
owners to be ordinary employees, each absence to have an exact dated count
and one owner, and all monetary cells to be consumed once. Use the existing
ordinary relationship preparation and insist on the actual regular-pay
minimum, not merely a rounded full-service result; retain the conservative
per-owner paid-window ceiling (regular plus bonus) in capped years and the
combined minimum and shared annual ceiling checks. Require the existing
`distinct-wage-exact-absences` scope over the wage, insurance and absence
records, without a fictitious overlapping-wage or cross-owner wage scope.
Existing special-payment envelope scopes are independent. If the existing
EKHO recognition-preserving hypothesis applies, require the full owner
minimum and its separate scope, retaining the reported service and excluding
leave only from paid-day geometry. A single supported unidentified interval
still needs its own scope. No count-only or unexplained residual dates,
separately insured special periods or modern exact-anchor floor extension.
These are implementation/evidence boundaries, not statutory cutoffs.

### Phase 309 — month-resolved ordinary floor

`monthlyFloorComponent()` is a reusable monthly statutory-adjustment arithmetic
component. Keep original regular cells and hypothetical additional base distinct.
`monthlyFloorPreparation()` requires a single fully recognised ordinary owner
and an exact, disjoint month-resolved partition, without absences or other
monetary regimes. `ordinary-monthly-contribution-floor` scopes all source
records; use one annual relationship service calculation rather than summing
monthly rounded days. No automatic adjustment of annual aggregates, no
new deduction from the actual contribution column, no inferred exemption or
extra service/divisor days. Existing baseline fallback and public gates remain.

### Phase 310 — month-resolved floor in special-income composition

Extract the ordinary monthly partition evidence/ledger as a reusable
component. The standalone monthly preparation retains its existing scope
and proportional-service calculation. EKHO, mandate, EFO and mixed-regime
callers may use the same component for one fully recognised employee owner
with all special payments money-only, no absences, and exact monthly wage
coverage. Require the actual adjusted ordinary monetary minimum, not a
rounded full-day result. Keep the reported wage in each caller's ledger and
add the adjustment exactly once to the prepared regular pension earnings.
The ordinary monthly scope is additional to the existing special-income
scopes, not an overlapping-wage or no-uplift hypothesis. The yearly trace
carries the monthly evidence for the UI, service bookkeeping and private
MÁK export guard. No independent special insurance, new service days or
new EKHO proportional-service rule. Existing automatic/conditional paths
outside this slice remain unchanged.

## Phase 312 — EKHO compatibility path retired

The legacy `ekho` assumption and `ekho-scenario.ts` are removed. The prepared
`ekho-scenario` status now refers exclusively to scoped composed EKHO; mixed
histories use the composed mixed status. The mandatory monetary ledger and
all record scopes remain intact. Private comparison accepts the exact issued
EKHO/mixed scopes and cannot translate legacy year selections into them.
Five original legacy assumption families remain (cooperative, missing
earnings, sequential 1996, mixed 1998, JENYI sickness). See LEGACY-RETIREMENT
Phase 312 for immutable synthetic observations and remaining evidence gaps.

## Phase 313 — cross-year monthly-floor reconciliation

Both monthly-floor entry points use the same service-evidence gate. A
reconciled unique-day overlap elsewhere in the career does not suppress a
monthly partition in a disjoint year. The gate uses the existing final
career reconciliation domain (including supported historical and 2020
mixed-category overlaps), and excludes overlap years themselves. The
standalone EKHO and mandate callers permit this exception only for a valid
monthly-floor proposal; their non-monthly service guards remain unchanged.
The final career preparation still requires each overlap year to be
separately resolved and its applicable scopes accepted. An inconsistent
service statement cannot authorise the monthly proposal. The standalone
ordinary no-uplift fallback remains unchanged. No monetary threshold,
statutory deduction, source classification or export rule changes.

## Phase 314 — independent ordinary monetary minimum

Resolve finding 3 of PREPARATION-HANDOFF-PHASE-312. Ordinary relationships
used by the EKHO, mandate, EFO and mixed special-payment preparations must
pass `ordinaryRelationshipMeetsMinimum()` in addition to the existing
no-reduction and structural screens. From 1997 the independently established
ordinary base must reach the component's monetary minimum reference; a
rounded full amount-service day count is not interchangeable evidence.
Use regular earnings, except for the already corroborated Phase 304 bonus
base when its separate scope is issued. Retain the full-period reference for
recognition-preserving leave and conservative count-only upper bounds.
The pre-1997 mandate path, scoped capped mandate pooling, monthly-floor
monetary screen, overlapping wage screens and independently recognised
special relationships retain their existing rules. No special income is
silently added to the ordinary numerator. Ordinary-only proportional
arithmetic, recognised days, source ledgers and confirmation contracts are
unchanged. This is a conservative preparation boundary, not a new legal
interpretation of EKHO proportional service.

## Phase 316 — service reconciliation across a career

The whole-career matrix in `tests/pdf-whole-career-composition.test.mjs`
compares 18 isolated supported annual fragments across 153 pairs. 135
calculate with unchanged annual entries and scopes; 18 are blocked. The
review's `concurrentServiceEvidence()` currently requires every insurance
row to be fully recognised, even disjoint rows outside the overlap years.
This prevents proving a unique-day total for otherwise disjoint partially
recognised employment. Eight pairs show this limitation. Ten others have
valid concurrent evidence but an unrelated annual preparer's global
`serviceIssues` guard still rejects the review (1993 JENYI sickness, 1996
cooperative, mixed 1998, 2006 pooled mandate, 2016 overlapping wages).

Next separate these changes: establish safe unique recognised-day evidence
for disjoint partially recognised intervals without locating unknown days;
then make disjoint annual guards consistent with the final career gate.
Do not infer overlap deductions where any involved record is partly
recognised; do not make an unresolved overlap, statement mismatch or layout
issue acceptable. Every overlap year must still independently qualify, and
scope acceptance must remain bound to the review and affected sources.
No runtime change in this audit. Its blocked expectations are regression
observations to replace with parity assertions as the limitations are fixed.

## Phase 317 — concurrent proof with disjoint partial recognition

Replace the global full-recognition prerequisite with a sorted inclusive
interval sweep. Every connected overlapping group must still consist of
fully recognised insurance records. A disjoint record contributes its
reported recognised count, not its calendar span. Track the maximum end
of the group to catch nested and chained overlaps, including a partial
record at a shared endpoint. Require positive integral recognised counts
no greater than the span; zero, malformed counts and reversed periods
remain unsupported. Report overlap years only where dates truly overlap.
No unknown missing dates are assigned, including for a disjoint record
crossing a year boundary. This does not allocate its count to annual
preparation or establish any new earnings eligibility.

The existing `reconciledConcurrentService` checks and the final career
coverage, statement equality, independent overlap-year preparation and
confirmation gates remain unchanged. Preserve manual review diagnostics.
All eight Phase 316 proof failures now reconcile; two 2012 EKHO pairs
calculate with unchanged annual entries and scopes. The other six still
fail their annual guards. The matrix is now 137 successful and 16 blocked
pairs, and the complete 18-scenario career has only `unresolved-years`
(1993, 1996, 1998, 2004, 2006, 2009, 2010 and 2016). Phase 318 must address
these independent guards without authorising unresolved overlap years.

## Phase 318 — shared disjoint-year service gate

`service-reconciliation.ts` owns the existing concurrent service proof gate
and the new `disjointYearServiceAvailable` predicate. Move the former without
changing its historical and 2020 opt-ins; retain its compatibility export.
A disjoint annual proposal can proceed when the career has no service issues,
or when the final career gate's full reconciliation is available and the
selected year is outside every overlap year. This is not a preparation or
acceptance of the overlap itself. Use the same predicate for monthly floors,
ordinary absences, overlapping wage reports, disjoint mandate and EKHO paths,
EFO, benefits, historical reported bases and disjoint legacy scenarios, and
associated research screens. Own-year overlap-specific checks and the final
career gate still require supported, accepted annual overlap preparations.
Do not remove the ordinary local source checks, infer missing service dates,
or change the manual review flags. The original 153-pair audit now has full
annual parity in every pair; all 18 fragments also calculate together.
This is representative coverage, not an exhaustive cross-regime proof.

### Phase 319 — own-year overlap guards

The 41 additional distinct-year overlap pairs expose 16 integration
failures before correction. The narrower proof flags of the ordinary
concurrent, historical/long-term mandate and EKHO callers accidentally
veto other supported overlap types elsewhere in the career. Use
`overlapYearServiceAvailable(review, year)` for own-year overlap paths,
paired with `disjointYearServiceAvailable` for disjoint paths. Both rely on
the final career's existing proof policy; the own-year predicate additionally
requires that year to occur in the proved overlap set. This is not annual
eligibility: ordinary concurrent preparation still excludes 2020 and
pre-1997, mandates retain the historical/long-term local overlap rules,
and standalone EKHO requires distinct eligible categories and exact local
recognition and earnings evidence. Mixed-regime eligibility is unchanged.
The final gate must still receive a prepared supported entry for every
proved overlap year. Keep the independent confirmation and monetary checks.
All 194 tested distinct-year pairs (153 original and 41 added) and three
24-fragment careers now calculate. No legal inference or release change.

### Phase 320 — cooperative migration inventory

The isolated 1994–1996 conditional cooperative fallback does not have a
composed equivalent. Preserve the source category rather than changing it
to `employee` to reuse an ordinary preparer. A new component can share the
structural scope validator, exact date evidence and monetary-cell ledger;
its two equal monetary columns are not two payments. The original 6%
reported contribution is corroboration, not an actual or statutory
deduction input. Keep the existing simplified netting assumption and
unchanged authority-reported service. The historical levy/subtype and
pre-1993 workday/divisor rules remain unresolved. The 235-case audit
identifies 18 invalid source-reference cases accessible through legacy
acceptance; do not count them as coverage to preserve. See the Phase 320
cooperative documentation for the matrix and fixed pension observations.

### Phase 321 — scoped cooperative component

The narrow Phase 205 fallback now accounts for every monetary field through
`accountMonetaryCells`; equal regular/base amounts and the reported 6%
contribution do not create multiple earnings or an actual deduction. The
separate exact interval/recognition screen and the conditional 11.5% annual
netting are unchanged. Require an issued `composed-cooperative-netting`
scope covering both tables; retire the year-only and `cooperative` legacy
acceptance. Preserve the existing annual status and disclosure, which are
not assumption-scope IDs. All 60 valid Phase 320 proposals retain their rows;
157 unsupported and 18 malformed-reference cases are withheld. The component
participates in the existing distinct-year reconciliation without adding
service days. See AGRICULTURAL-COOPERATIVE Phase 321 for scope, evidence,
ledger and private helper restrictions. Four legacy assumption families
remain: missing earnings, sequential 1996, mixed 1998 and JENYI sickness.

### Phase 323 — sequential 1996 scoped component

Replace the sequential JENYI/JEL adapter with a 14-cell ledger and exact
`composed-sequential-1996-netting` scope. Retain the distinct occupation ceiling
checks, divisor spans, recognised service and unknown uncovered days; only the
reported eligible amounts enter the common annual tax calculation. Preserve the
conditional detailed JEL marker. Replay the frozen Phase 322 matrix: 74 supported
proposals, 33 now-rejected defective acceptances and 125 still unsupported. Both
frozen pensions and separate-year overlap reconciliation are unchanged. The UI,
probe, coverage audit and private helpers use scoped preparation. See
PRIMARY-OCCUPATION Phase 323 for evidence limits and private export policy.
Three legacy families remain. No legal coverage or public release expansion.

### Phase 325 — mixed 1998 scoped component

Replace the mixed wage/mandate/GYES adapter with a 28-cell ledger and exact
`composed-mixed-1998-netting` scope. Eligible pre-cap income and excluded
benefit bases have distinct monetary roles; the annual shared cap applies
once after whole-cell accounting, without an invented source allocation.
Preserve the conditional detailed fallback and separate GYES research
alternatives, including the unknown upper bound when clipping occurs.
Retain 102 valid annual proposals and close 35 defective acceptances in the
frozen Phase 324 matrix. Preserve distinct-year composition and private
simplified export under exact consent. See CONCURRENT-CONTRIBUTIONS Phase
325. Only JENYI sickness and missing earnings remain legacy assumption rules.

### Phase 329 — scoped incomplete evidence and final legacy consent retirement

The missing-earnings component records unknown income without a completed
empty monetary ledger or a synthetic zero-earnings row. Its insurance-only
scope is specific to the calendar year and immutable review, even when the
same source spans several years. Preserve the recognised days separately from
known earnings/divisor days, the existing eligibility window, half-coverage
screen and strict private form-coverage rule. Reject malformed/duplicate
references, impossible dates and contradictory cooperative metadata. See
MISSING-EARNINGS Phase 329 and the frozen Phase 328 matrix.

`PreparationAcceptance` now contains only issued `confirmations`. All ten
original conditional legacy assumption families have been retired; no
production UI, annual preparer, private helper or coverage audit consumes a
year-only selection. Untyped obsolete arrays convey no consent. Ordinary
automatic preparation and distinct-year service reconciliation remain; this
is not a claim that every rule is now legally resolved or every PDF is
supported. The old CLI year flag is retired, not automatically translated.
Future work should use a single scoped proposal inventory shared by dispatch,
UI and diagnostic tools, while keeping automatic and conditional evidence
separate. Public release and independent validation gates remain unchanged.

### Phase 330 — proposal discovery audit

See [PROPOSAL-DISCOVERY](PROPOSAL-DISCOVERY.md) for the six independent consumers,
12 conditional proposal families and their distinct selection/export policies.
Freeze 40 synthetic histories, including optional monthly-floor alternatives,
whole-career blockers and separate private helper policies. Preserve the existing
engine dispatch guards and distinguish discovery from consent and selection.
Next: typed shared discovery inventory, initially without changing selection.
