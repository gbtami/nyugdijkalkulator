# Conditional proposal discovery — Phase 330 audit

The Phase 329 tree has retired all ten legacy acceptance families. There are
now twelve conditional proposal families (counting ordinary absence as one,
including its historical/transition/modern variants). This is an architectural
compatibility audit, not a change to eligibility, calculation, consent or export.

## Six consumers, different responsibilities

| Consumer | Current behaviour to preserve initially |
|---|---|
| `src/pdf/simplified-estimate.ts` | Evaluates preparers at ordered dispatch points, checks issued exact scopes, integrates chosen annual row or incomplete evidence, then reconciles whole-career service and coverage. |
| `src/pdf/review-ui.ts` | Discovers monthly-floor alternatives even on prepared years; other individual actions normally require unavailable annual preparation. Grouped offers select the first registered offer for each unavailable year and require a successful hypothetical whole-career run plus an initial blocker list containing only `unresolved-years`. Explicit local consent is still required. |
| `scripts/pdf-coverage-audit.mjs` | Selects a hypothetical proposal for each automatically unavailable year, issues ephemeral diagnostic confirmations, and reports aggregate counts only. Does not select optional alternatives on prepared years or supply applicant consent. |
| `scripts/pdf-mode-comparison.mjs` | Re-discovers selected families from prepared statuses, checks exact count/matching of confirmations, detailed-plan availability and annual reconciliation. Returns private financial data, not a form expression. |
| `scripts/pdf-mak-fill.mjs` | Re-discovers only missing/sequential/mixed-1998 scopes after explicit scenario restrictions; also checks exact confirmations, form coverage, service, unsupported period splitting and representability. |
| `src/pdf/probe-details.ts` | Re-discovers candidate availability for automatically blocked years, with family-specific category/year filters, additional evidence screens and failure callbacks (notably JENYI). Does not issue consent; output remains amount-free and contains no source references or raw row text. |

Discovery is not selection; selection is not confirmation; confirmation is not
legal verification; calculation is not export eligibility. In particular,
ordinary automatic preparation is not a conditional proposal, and a missing
wage proposal remains incomplete evidence, not an empty monetary ledger.

## Dispatch ordering is not one interchangeable priority list

Engine order, with automatic paths omitted for readability:

1. Monthly floor if confirmed; otherwise continue with ordinary preparation.
2. Mixed regime: terminal if present, including when not confirmed.
3. Long-term mandate source: mandate dispatch is terminal, even when no
   proposal exists. Do not silently fall back to ordinary wages.
4. EFO, then EKHO. Unconfirmed EKHO with a monthly-floor trace is terminal.
5. Overlapping wages, then ordinary mandate, then cooperative.
6. Ordinary absence, including its nonconditional path and unresolved guard.
7. Reject unresolved special-category/overlapping/profit-share evidence;
   handle passive sickness, partial insurance and full-year sickness.
8. Missing earnings, sequential 1996, mixed 1998.
9. Automatic concurrent, sequential wage/mandate and benefit routes precede
   the JENYI decision; ordinary JENYI precedes conditional JENYI sickness.
   Remaining automatic reported-base/ceiling/candidate and empty-year routes
   follow. Reconciled concurrent overlap must not silently become wage-only.

UI first-offer order: monthly, mixed (terminal), EKHO, EFO, overlapping wage,
mandate, absence, JENYI sickness, cooperative, sequential, mixed 1998, missing.
Individual actions can be distinct from grouped selection. Coverage audit
first-match order: monthly, mixed, EKHO, mandate, EFO, overlapping wage,
cooperative, sequential, mixed 1998, JENYI sickness, absence, missing.

These are source-inspected differences, not proof of overlapping valid
proposals. No two proposals for the same year were found in the Phase 330
matrix. Current guards often make branches disjoint. Preserve terminal guards
and ordering until independently demonstrated safe to simplify; do not make
all-proposal consent or first-match selection a new engine rule.

## Private helper policy (current conditional families)

| Family | Private comparison under current confirmation checks | Private MÁK form |
|---|---|---|
| Missing earnings | Eligible subject to career/detailed guards | Eligible subject to representability |
| Sequential 1996 | Eligible | Eligible |
| Mixed 1998 | Eligible | Eligible |
| Cooperative | Eligible | Rejected |
| JENYI sickness | Eligible | Rejected |
| EKHO | Eligible | Rejected |
| Mixed regime | Eligible, unless another restriction applies (e.g. monthly floor) | Rejected |
| EFO | Rejected (unmatched confirmation) | Rejected |
| Mandate | Rejected (unmatched confirmation) | Rejected |
| Overlapping wage | Rejected (unmatched confirmation) | Rejected |
| Ordinary conditional absence | Rejected (unmatched confirmation) | Rejected |
| Monthly floor | Rejected (unmatched confirmation) | Rejected |

This describes current code, not a recommendation to expand or permanently
retain the helper allowlists. In particular, `confirmed()` in mode comparison
classifies historical absence and overlapping wages, but the subsequent
scope mapping does not support them. Mandate/EFO are omitted from that
classifier and fail the exact confirmation-count check instead. Modern
ordinary absence similarly fails matching in both helpers. These differences
should become explicit consumer policies, not accidentally disappear when
scope discovery is unified. Do not change error precedence during the initial
consolidation. An eligible family does not guarantee helper success (e.g.
ordinary comparisons can lack a detailed decision, and missing-earnings
histories can fail the form's stricter coverage screen).

## Frozen synthetic observations

`tests/pdf-proposal-discovery-audit-fixtures.mjs` enumerates direct component
proposals independently of the consumer priority lists; it is not the proposed
production inventory. `tests/fixtures/phase-330-proposal-discovery-observations.json`
records the observations from the unchanged Phase 329 engine. It contains
only invented data, including synthetic local scope references. The 41 tests
in `tests/pdf-proposal-discovery-audit.test.mjs` replay 40 histories and check
family completeness. There are 50 annual proposal instances and 107 scope
requirements (counting each proposal's requirements, not unique rule names).

Each observation includes exact scopes, prepared status/row and complete
preparation and estimate SHA-256 fingerprints, single-proposal acceptance,
leave-one-scope-out checks for multi-scope proposals, automatic and all-proposal
hypothetical results, rendered individual/grouped actions and their click
results, aggregate coverage, blocked-year probe fingerprint, and private-helper
outcomes (including individual proposal acceptance). Input reviews must remain
unchanged. The lightweight element double exercises the actual renderer but
is not browser, accessibility, layout or privacy validation. Hashes compact
synthetic traces; a changed hash should be diagnosed, not blindly rebaselined.
Existing detailed family-specific audits remain the primary numerical and
invalid-evidence controls. The new matrix is representative, not exhaustive.

- 8/40 automatically calculate; 34/40 calculate after all discovered
  confirmations; 6 remain unavailable. The aggregate coverage run also reaches
  34/40, but this count does not imply identical selected alternatives.
- 25 grouped UI offers. A reconciled mixed-regime 2020 overlap has an initial
  `service-unavailable` and `unresolved-years` blocker pair; individual consent
  yields 267,635 / 267,655 Ft and clears both. Grouped consent remains hidden
  under its initial blocker filter. This is a separate policy question, not
  something to fix silently in an inventory refactor.
- A standalone optional 2021 monthly-floor alternative changes the synthetic
  simplified pension from 266,765 to 266,785 Ft; automatic calculation is
  already available, so coverage does not select it and the blocked-year
  probe does not list it. With zero uplift the alternative is still offered.
- A career containing both mixed 1998 and optional monthly floor illustrates
  selection: grouped consent selects only 1998 (277,430 / 277,445 Ft); full
  diagnostic consent also selects the 2021 alternative (277,450 Ft simplified).
  Private comparison and form export accept the 1998-only confirmation but
  reject all-proposal acceptance. Do not silently opt into the monthly floor.
- At the half-coverage boundary, all nine annual missing-wage proposals in
  the failing history can be prepared individually, yet the complete career
  remains unavailable. Coverage's newly prepared year count is not a count of
  successful pension calculations.
- 16/40 private comparisons and 8/40 private exports succeed with all the
  discovered confirmations. These are policy observations, not external MÁK
  comparisons; no external service was contacted.

## Proposed consolidation sequence

1. Introduce a pure, typed annual discovery inventory (`preparation-proposals.ts`
   or equivalent) with discriminated component kind, exact scopes and existing
   payload/trace. Keep automatic paths and failure diagnostics distinct.
   Normalise the one-scope monthly/absence APIs without changing their guards.
   Missing earnings retains its different payload. Do not issue confirmations
   while discovering. Use lazy evaluation or review-local ownership to avoid
   repeated expensive evaluation; do not cache across reviews or mutable inputs.
2. Route the engine through the shared discovery interface at its existing
   dispatch points. Preserve terminal guards, precedence, prepared annual
   decisions and service/coverage reconciliation. Verify all frozen matrices.
3. Migrate UI, coverage and probe discovery, retaining independent selection
   policies, Hungarian disclosures, explicit clicks and amount-free diagnostics.
   Keep failure callbacks where they carry evidence not captured by successful
   proposals. Do not leak scope refs or full payloads into probe output.
4. Migrate private helper scope lookup to the actual selected component and
   explicit allowlists, preserving exact token-count checks and existing
   restrictions. Evaluate any widening or grouped-UI change separately.
5. Reassess the 0.2.0 development-preview checkpoint, including local coverage
   observations, release notes, privacy and outstanding legal/validation gates.
   Do not confuse internal architectural completion with public release approval.

No production files, legal evidence statuses or release gates were changed in
Phase 330. No same-year collision was observed; ordering has been documented
from source rather than proved by adversarial collision tests. No authentic
PDF, external award comparison or browser privacy test was performed.

## Phase 331 — shared typed annual inventory

`src/pdf/preparation-proposals.ts` now exposes
`annualProposalInventory(review, entry)` for an exact annual entry of a review.
It is a discovery interface, not a selection or acceptance interface. It does
not import the engine, UI or any private helper; none of those consumers has
been switched to it in this phase.

- `get(kind)` returns the corresponding typed proposal or `undefined`.
  `AnnualPreparationProposal` is a discriminated union; its `kind` determines
  the native component `payload` type. `year` and `scopes` are common fields.
  Existing multi-scope requirements are preserved in order, and the standalone
  monthly and conditional ordinary-absence scopes become one-element arrays.
- `all()` enumerates the twelve families in alphabetical order. This order
  is descriptive only, not a priority list or a prescription to accept all
  proposals. Optional monthly-floor alternatives remain discoverable even
  when automatic preparation succeeds.
- `ordinaryAbsence()` retains the full ordinary preparation result, including
  automatic, unresolved and not-applicable decisions. A conditional absence
  proposal reuses that prepared payload and derives its existing scope with
  `ordinaryAbsencePreparedScope()`. The existing scope functions delegate to
  the same derivation and retain their year guards. This is the only change
  to an existing production module; no consumer call sites have changed.
- `jenyiFailure()` preserves the existing preparer's callback diagnostic,
  separate from proposal availability. The successful payload and failure
  reason are evaluated together, so a future probe need not run it twice.
- The missing-earnings payload has recognised service and incomplete evidence,
  but no monetary row or trace. All other payloads retain the native row,
  trace and any auxiliary service fields.

The inventory is lazy and operation-local: constructing one does not run
preparers, a lookup evaluates only its requested family (and that preparer's
own dependencies), and successful and unavailable lookups are memoised within
that instance. Absence and JENYI diagnostics share their respective local
results. There is no global/review-wide cache. The entry must be an actual
member of `review.years`; callers must treat the review and returned payloads
as immutable and discard the inventory with the review. The type exposes
read-only envelope fields, not deeply frozen runtime copies. Do not retain
or serialize these financial payloads in diagnostics. Discovery does not
issue tokens; callers still need the existing exact, issued confirmation
checks. It neither reconciles whole-career service nor makes a final pension
or export decision.

The independent Phase 330 observation fixture is unchanged. The new 45 tests
compare all 40 histories directly against its frozen discovery observations
(50 proposals, 107 scope requirements, all twelve families), including native
payload fingerprints and scope order. For absence the earlier fingerprint
covers only the scope; the new tests additionally compare the full payload
with the existing ordinary absence preparer. Other tests cover local lazy
lookup, negative caching, entry ownership, automatic/failed absence and JENYI
diagnostics, optional proposals and issued-token isolation. Existing Phase 330
consumer replays still test the old call sites. This proves discovery parity
for the synthetic observations, not the equivalence of yet-unmigrated dispatch
or selection paths; same-year collisions remain an outstanding coverage limit.

Phase 332 can introduce a single inventory per annual engine iteration and
request individual kinds at the existing dispatch points, preserving all
terminal guards and automatic paths. Do not replace dispatch with `all()[0]`,
move expensive preparers before their current guards, or add implicit consent.
No legal evidence or release gate changes, authentic PDFs or external comparisons
are involved in Phase 331.

## Phase 332 — calculation engine integration

`prepareSimplifiedPdf()` now creates one lazy `AnnualProposalInventory` per
annual iteration after the existing annual sequence validation. Every
conditional proposal lookup in the engine goes through `get(kind)` and uses
the inventory envelope's exact `scopes` for the existing issued-confirmation
check. The selected native payload supplies the same annual row, trace or
incomplete evidence. The engine does not enumerate `all()` or issue tokens.

Dispatch remains at the old decision points: monthly floor, mixed regime,
mandatory long-term mandate branch, EFO, EKHO, overlapping wages, ordinary
mandate, cooperative, ordinary absence, the intervening terminal issue and
automatic sickness/partial-insurance guards, missing earnings, sequential
1996, mixed 1998, and conditional JENYI in the existing baseline fallback
chain. An unconfirmed mixed-regime proposal, long-term mandate evidence with
no accepted proposal, and an unconfirmed EKHO proposal with monthly-floor
trace still stop fallthrough at their original guards. The ordinary JENYI
baseline retains precedence over the conditional sickness alternative in
its own branch. The engine does not use inventory enumeration order as
selection policy.

The ordinary absence result is obtained through `ordinaryAbsence()`; automatic
and unresolved decisions retain their existing handling. Conditional scope
lookup through `get('absence')` shares the already evaluated result rather
than re-running the preparer. Neither its year guards nor failure traces
are changed. Whole-career reconciliation, contribution/service reductions,
coverage screening, input construction, detailed netting and favourable
benefit analysis remain untouched. No persistent or cross-operation cache
was added. Performance has not been benchmarked.

The 41 new engine integration tests use inventory-discovered scopes for
all 40 frozen Phase 330 histories, compare exact preparation and estimate
fingerprints (automatic and hypothetical), replay individual and partial
multi-scope consent, and verify that unissued scopes, cloned tokens and tokens
from a structurally identical different review cannot change automatic
selection. Repeating an operation without consent must restore the automatic
result; evidence remains unchanged. The additional test checks that an
invalid annual sequence stops before source discovery. The independent
Phase 330 consumer audit and Phase 331 discovery tests remain unchanged,
as do the family-specific compatibility fixtures. Same-year proposal
collisions have not been independently demonstrated, so preservation of
those priorities rests on retaining the dispatch structure and its guards.

The other five consumers still have their original discovery paths and
policies. No new legal rules, confirmation rules, release gates, actual
PDF or external MÁK validation are introduced. Phase 333 can migrate the
UI, coverage audit and probe separately, preserving optional proposals,
blocked-year selection, failure diagnostics and the current grouped UI gate.

## Phase 333 — UI, coverage and probe integration

The three consumers now use `annualProposalInventory()` with their existing
annual selection filters. UI obtains scopes from the proposal envelope and
reads disclosures from its native payload. An operation-local map retains
annual inventories for the grouped missing-earnings disclosure, rather than
running the preparer again. The existing individual action order, terminal
monthly/mixed branches, first-offer-per-year grouping, explicit confirmation
and reset behaviour remain unchanged. The grouped feasibility run retains its
initial `unresolved-years`-only blocker gate; it does not automatically opt
into optional monthly-floor proposals for otherwise prepared years.

Coverage considers unavailable years only and performs a lazy first-match
search in its documented original order (monthly, mixed, EKHO, mandate, EFO,
wage, cooperative, sequential, mixed 1998, JENYI, absence, missing). This is
hypothetical diagnostic acceptance, not applicant consent. Its summary and
count semantics are unchanged. The blocked-year probe keeps the original
calendar/issue filters and amount-free projection. It uses the inventory's
ordinary-absence result and JENYI failure callback result, and reads only the
necessary booleans or trace predicates. It does not expose proposal envelopes,
scopes, ledgers or tokens. No shared cross-operation cache is added.

The original Phase 330 observations and Phase 331–332 tests are unchanged.
The 40 additional consumer tests freeze the complete lightweight UI element
projection (tag, class, text, open state and children) of the pre-integration
Phase 332 tree, including each individual/group action, confirmation prompt,
accept/decline and reset outcomes. The fixture
`tests/fixtures/phase-333-pre-integration-ui.json` was generated using the
Phase 332 production modules and their own synthetic fixtures, before the
new consumer integration was used for comparison. Hashes compact rendered
synthetic text/structure; do not rebaseline unexplained differences. Tests
repeat the UI observation after diagnostic runs, verify evidence immutability
and assert no raw envelope/source/token keys appear in diagnostic outputs.
The existing amount-free probe tests remain the more specific checks for
private values. The lightweight element double is not a real browser,
accessibility or privacy audit.

Four of six consumers now use the inventory. Private comparison and MÁK form
helper discovery and policies remain untouched for Phase 334. No numerical
rules, legal evidence or release gates change. Same-year proposal collision
coverage remains limited; no performance benchmarking or authentic PDF/MÁK
validation was performed.

## Phase 334 — private consumer integration

Both private helpers now use the same annual inventory through
`scripts/pdf-private-proposal-policy.mjs`. The policy identifies the selected
family from the prepared annual status and trace, not from the first
available proposal or the order of `all()`. For a composed regime with an
auxiliary monthly-floor trace, the actual composed status determines the
scope requirements; the standalone monthly alternative has a different
scope. Ordinary automatic JENYI and ordinary automatic absence are not
conditional selections.

| Selected family | Private comparison | Private MÁK form |
|---|---|---|
| Missing, sequential, mixed 1998 | Eligible | Eligible |
| Mixed regime, EKHO, cooperative, JENYI sickness | Eligible | Rejected |
| EFO, mandate, wage, conditional absence, monthly floor | Rejected | Rejected |

Eligibility is only the existing family-level policy, not proof of legal
verification or a guarantee of output. Both consumers require exact issued
confirmations of the selected components, with no surplus or missing tokens,
no other acceptance properties, and no year-only, unissued, cloned or foreign
consent. Unsupported families are now explicitly rejected rather than relying
on their tokens being unmatched. A missing inventory proposal also fails
closed. Comparison retains the existing fallback for automatically prepared
absence, detailed-plan guards and annual reconciliation. Its MÁK availability
indicator still calls the strict form helper without returning the expression.

The form helper deliberately retains its ordered scenario/representability
checks: failed preparation first, then monthly-floor, assumed EKHO base,
mixed regime, cooperative, mandate, EFO, wage, historical/transition absence
and JENYI sickness restrictions. Only then does it verify exact confirmations
and family eligibility. The original form coverage, service, delay and annual
input restrictions and the expression itself are unchanged. Modern conditional
absence remains rejected with `Unmatched confirmation`. No network call,
persistence or public export capability is introduced.

All six audited production consumers now use the inventory. The Phase 330
independent direct-preparer observations remain unchanged. The additional
Phase 334 fixture was generated against the Phase 333 private helpers before
editing them. It freezes complete result fingerprints and exact rejection
messages for 44 synthetic histories and 552 acceptance variants per helper
(1,104 observed calls). These include the 40 original histories and four
combinations of restricted families, reversed confirmation order, surplus,
duplicate, omitted, cloned, unissued and foreign tokens, obsolete acceptance
shapes, and no-consent repeats. The new tests also check evidence immutability
and the precedence of composed statuses over auxiliary monthly-floor traces.
This is synthetic compatibility coverage, not an external MÁK comparison or
a proof for all same-year proposal collisions. No legal evidence, numerical
calculation rule or release gate changes. Phase 335 can audit the consolidated
architecture and remaining policy questions before the next release review.

## Phase 335 — architectural checkpoint

The six consumers remain consolidated. A source scan of `src` and `scripts`
found no direct use of the twelve conditional annual entry points or their
ordinary-absence scope wrappers outside their defining modules and the
inventory. The two private consumers access the inventory indirectly via
`pdf-private-proposal-policy.mjs`. Automatic preparers and lower-level
relationship/payment/scope helpers are not discovery bypasses: they remain
reusable components. Direct calls in tests (particularly the independent
Phase 330 oracle) are deliberate. `ordinaryAbsenceScope` and
`cappedOrdinaryAbsenceScope` now have test-only callers; retain them for
independent baseline checks rather than rewrite the oracle to depend on its
subject. `ordinaryAbsencePreparedScope` remains used by the inventory.
`AnnualPreparationProposal` and `AnnualProposalInventory` describe its typed
interface; no removal of those contracts or independent entry points is
justified. This is a targeted audit, not a whole-project dead-code proof.

The runtime enumeration previously used `satisfies` to disallow invalid
kinds, but this alone could not detect an omitted member of the union. A
compile-time `Exclude`/`never` check now also requires completeness. The
reader map already requires every declared kind. The runtime checkpoint
checks uniqueness and agreement with all twelve frozen families. The new
source-level test detects uses of the named entry points (including named
imports/re-exports) outside the intended owners. It is an architectural
tripwire, not a security proof against arbitrary dynamic lookup or future
unregistered entry points; extend it when adding a preparer.

The 42 new tests include 40 synthetic histories, all 50 proposals and all
107 requirements. For each proposal, the engine-selected row maps to the
same private-policy family. Both private policy allowlists are checked in
isolation from whole-career/export guards. Exact issued tokens and reversed
reference order match; wrong-rule tokens, truncated scopes, additional
available references (where applicable), cloned tokens, unissued scopes and
issued tokens belonging to other review instances cannot satisfy a different
requirement. Other proposals in the same review can satisfy a requirement
only when the complete year/rule/reference set is identical; this is by
scope, not by family name. The source and enumeration checks add two tests.
Existing frozen observations and all family-specific regressions remain
unchanged. No same-year proposal collisions occur in these fixtures.

`confirmPreparationAssumption` is a local issuance primitive: valid source
references and a nonempty rule alone do not prove a proposal exists or that
consent was obtained. Its caller must ensure explicit consent (or an isolated
hypothetical diagnostic run); matching separately verifies the required
scope. Reviews are treated as immutable by contract. Tokens are associated
with review object identity, not a digest of every monetary field, so do not
mutate a review in place. The cache and consent tests do not establish
security against arbitrary same-origin code or guarantee secure erasure.
No runtime code, dispatch policy, legal evidence or release gate changes.

### Open policy and test organization questions

- The grouped UI initially filters on `unresolved-years` only. A reconciled
  2020 overlap can be prepared after individual consent while the grouped
  offer is absent. This is a known behavioural difference; investigate
  whether the initial service blocker is actually resolved by the exact
  selected proposals. Never simply suppress unresolved service errors.
- Optional monthly-floor proposals remain separate from blocked-year
  selection, and private comparison/export retain their narrower policies.
  The engine, UI and coverage priority orders are still distinct; absence
  of collisions in the present matrix does not prove equivalence. Future
  synthetic same-year collision cases should precede any priority merge.
- The inventory is intentionally local to one annual iteration. Independent
  consumer calls repeat work: coverage performs automatic and hypothetical
  estimates, UI tests repeat fresh renders and accept/reset transitions,
  private comparison calls the form helper to evaluate availability, and
  the Phase 330–334 replay suites cover some of the same histories. Preserve
  the independent frozen outputs; do not substitute a single producer's
  expectation for another's. The expensive replay suites can be profiled
  separately, and test-only fixture construction or equivalent identical
  runs can be deduplicated after measurement. Never share consent-bearing
  state or cache across reviews to accelerate tests. The default full suite
  stays intact; no tests skipped, merged or removed here.
- The private policy's consumer lookup currently uses a plain object with
  two known literal callers (`comparison`, `mak`). It is not a public API;
  if that parameter is later exposed, make unknown keys (including inherited
  object property names) fail closed explicitly. Do not treat this audit as
  a security assessment of the JavaScript runtime.

### Next: local coverage and v0.2.0 preview assessment

The architectural milestone is complete, not legal or public release
approval. Run `npm run --silent pdf:probe -- --coverage-audit` locally for
each available private PDF; see the current roadmap. Compare against the
same cohort and fixed award preview if an earlier baseline is available.
Separate automatic availability from hypothetical conditional availability,
missing earnings, service/coverage failures and deferred favourable decisions.
Keep PDF-derived reports local, outside the repository. No actual cohort
coverage, external MÁK comparison, browser security/accessibility check,
standalone Windows packaging test or independent pension award validation
was performed for this checkpoint. The version and release gates are
unchanged.

The Phase 335 Node 22.16.0 run completed 5,699 tests in about 68 seconds
of test-runner elapsed time (72 seconds for `npm test` including TypeScript).
As a rough profiling lead, summed TAP subtest durations for the Phase 330,
331, 332, 333 and 334 suites were respectively 5.2, 0.5, 3.5, 8.8 and 6.0
seconds; the five Phase 312 tests summed to 20.7 seconds. These are elapsed
subtest durations under parallel execution, not additive wall-clock savings
or isolated CPU measurements. Profile those tests independently before
altering their organization. The full suite remains the release checkpoint.
