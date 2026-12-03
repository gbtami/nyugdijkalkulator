# Disjoint historical unemployment and wages — Phase 347

Scope: diagnostic investigation of disjoint ordinary employment and unemployment
benefit periods in 1994–1997 (a research window within the existing daily-cap
implementation, not a statutory effective interval). No newly prepared years,
netting rates, benefit mappings or calculation eligibility changes. All test
records are independently invented.

## Legal and evidence boundary

The controlling 2026 award provisions are [Tny §22(2)(a), (h)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV)
and [Vhr §16(1), (3)](https://net.jogtar.hu/jogszabaly?docid=99700168.KOR)
(consulted 2026-12-02). The former provides favourable treatment for specified
benefits and earnings during their receipt; it does not identify an unknown
registry label as a particular benefit. The latter ties the divisor to counted
income days, with additional restrictions for concurrent insurance. Disjoint
ordinary wages must not be discarded merely because a different part of the
year contains a benefit. The legal eligibility of a broad historical benefit
label, the actual benefit contribution/tax regime, and the complete favourable
comparison remain unresolved. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md).
No new historical rate or verified effective interval is asserted.

`benefitBaseline` currently has narrow modern and historical GYES paths;
`historicalBenefitOnly` does not accept ordinary wages. Extending either by
changing its date range alone would fail to account for ordinary bonuses,
multiple disjoint employment records and unidentified benefit labels.

## Opt-in amount-free checks

`--residual-blockers` adds `historicalBenefitChecks` where the annual sources
contain a historical unemployment insurance label and ordinary or mixed-insured
earnings in the diagnostic window. It does not modify `--coverage-audit` or
`--blocked-years`, select a proposal or issue consent. The screen checks valid
references, complete reviewed year, source dates, full recognition, disjoint
insurance/earnings geometry and unsupported evidence. Cross-year insurance
intervals are clipped only for day geometry, never to prorate money. Every
reported financial row must have a unique compatible owner for `allRowsOwned`.
That flag alone does not establish complete earnings coverage.

- `wageChecks`: one result for each ordinary insurance interval, requiring a
  single exact wage interval within the year. Ordinary monetary accounting
  preserves the regular and bonus distinction, including reported contributions
  as corroboration, and checks the existing daily aggregate ceiling separately
  per owner. No cap clipping or implied payroll reconstruction. JENYI-like
  `mixed-insured` earnings remain `legacy-mapping-required`.
- `benefitChecks`: one result per unemployment insurance interval. Report
  explicit, broad, absent, conflicting or unidentified labels separately,
  financial interval coverage, base-only field shape and positive reported base.
  A missing amount is not a zero payment; even complete date coverage and a
  positive base do not prove the benefit's subtype or a valid included net.

The new projection contains only fixed status strings and booleans, not dates,
amounts, source references, raw labels, or inferred benefit amounts. It remains
a local developer diagnostic, not legal confirmation. An unavailable or absent
screen does not establish that no other component could eventually be supported.

## Next implementation decision

First distinguish a recognizable statutory label from a genuinely broad or
unidentified one. If the printed category is explicit but the parser does not
recognize its wording, audit that normalization independently with synthetic
PDFs. Do not equate any other generic benefit label with unemployment allowance.
Then investigate an exclusion-only scoped component preserving ordinary gross,
bonus, day and ceiling accounting and full service, while clearly deferring
favourable comparison. Missing or unmatched ordinary earnings must remain
blocked. A broad source label would require a separately defensible evidence
rule, not just consent to an unknown classification. A mixed-insured wage needs
its own historical mapping evidence. Do not introduce a fixture-specific rule
based on the year, row count or values in a local document.

No release-gate change; independent legal and award validation remain required.

## Further classification lead

The promulgated [1997 LXXX §5(1)(d), §26(2)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
explicitly groups keresetpótló juttatás, munkanélküli járadék and nyugdíj előtti
munkanélküli segély under the collective unemployment-benefit term; all three
are named by current Tny §22(2)(a). This is a useful group-level classification
lead, potentially sufficient for the exclusion branch without identifying the
individual subtype. However, the Tbj regime begins in 1998, not 1997; it does
not itself establish the meaning of a pre-1998 registry label. The
[1996 LXXXVII §13](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00) amendment to
1975 II §103/C also refers to unemployment allowance and earnings-replacement
support. Verify its effective text, coverage of other historical categories,
and the authority's mapping of JENYI/older reporting into the present label.
This is a research lead only; no new mapping or contribution rate is enabled.

## Phase 348 — exclusion accounting draft

`historicalBenefitExclusionDraft` shares the Phase 347 structural evidence
screen without exporting source records through the amount-free probe. It is
research-only: not registered in the shared proposal inventory, not selected
by either estimate mode and not exposed by the UI or private export helpers.
The proposed scope `historical-disjoint-unemployment-exclusion` covers every
annual insurance and earnings source; even an issued token cannot currently
activate the draft. The 1994–1997 window remains an implementation boundary.

Require complete disjoint ordinary wage ownership, all wage and bonus amounts
within the existing per-period aggregate daily ceiling, and fully covered
benefit periods with positive base-only payment rows explicitly identifying
unemployment allowance. A broad unemployment insurance hint may contain
explicit allowance rows (see FAV-08 for the earlier analogous evidence rule),
but does not classify an unidentified or broad financial row. No generic
label is promoted. The accounting ledger consumes all seven monetary cells
per source: benefit bases are excluded in this alternative; reported pension
contributions corroborate but do not enter included gross or deductions.
No cross-year money allocation, missing base substitution, or JENYI mapping.
The resulting wage row retains regular/bonus separation and only wage earning
days, while the separate recognised-day total retains the benefit days.
Favourable comparison is explicitly deferred. The draft's complete accounting
is not independent legal validation or a complete favourable calculation.

The 1997 historical text lead in 1996 LXXXVII §13 (1975 II §103/C) identifies
allowance and earnings-replacement support in the contribution provision.
Current Tny §22(2)(a),(h) provides the exclusion alternative for specifically
listed benefits; the broad registry category and its relationship to historical
reporting still require verification. The existing diagnostic projection and
all calculation eligibility remain unchanged. See synthetic draft tests for
exact ceilings, leap days, split payments, cross-year insurance clipping,
malformed references, missing money, and unsupported labels and regimes.
No authentic source shapes or diagnostic results are committed as fixtures.

## Phase 349 — combined unemployment category

Recognize the exact closed, unambiguous registry category `Munkanélküli
járadékban, keresetpótló juttatásban részesülő` as a distinct source hint
`unemploymentAllowanceOrEarningsReplacement`. Neither individual subtype
is inferred. Both benefits are enumerated in current [Tny §22(2)(a)](https://net.jogtar.hu/jogszabaly?docid=99700081.tv); §22(2)(h) and Vhr §16
remain relevant to the paired earnings/day treatment. This establishes a
research basis for the exclusion alternative, not a historical contribution
rate or a completed favourable comparison. Exact historical reporting-code
semantics and independent award validation remain outstanding.

The existing 1994–1997 disjoint exclusion draft accepts this exact combined
payment hint as well as a specific allowance. A generic or unidentified
payment remains insufficient; malformed/overlapping evidence and all other
existing accounting guards remain unchanged. Preserve the combined hint in
the trace, including when a separate specifically identified allowance is
also present. Modern baseline and included-netting paths do not accept this
new hint. No production proposal registration, confirmation acceptance,
calculation eligibility or public release gate changes. Synthetic geometry
and monetary fixtures are independently invented; no authentic records or
private diagnostic observations are included.


## Phase 350 — scoped exclusion integration

The existing disjoint exclusion component is now discoverable as
`historicalUnemployment` through the shared annual proposal inventory. The
calculation selects `historical-unemployment-scenario` only with an issued
`historical-disjoint-unemployment-exclusion` confirmation for the exact review,
year and all annual source references. Automatic benefit and concurrent-service
precedence, terminal rejection guards and the 1994–1997 research window are
unchanged. No historical rate, date or missing-value substitution is added.
The selected preparation retains the complete monetary ledger, each wage
ceiling screen and recognised service. The UI offers individual and grouped
confirmation, discloses the exclusions and preserves the reset path.

Both modes retain ordinary wages and bonuses; only their paid days enter the
divisor. The excluded benefit base and days remain recorded in the trace and
recognised service is unchanged. Both amounts carry conditional and deferred
favourable-calculation qualifications. The detailed plan retains ordinary
netting for this year; it does not pretend to calculate an included benefit
alternative. The existing hypothetical gross-only upper-bound diagnostic now
includes the entire included wage gross (regular, bonus and exempt fields),
not just the regular wage. As before, its bound assumes the reported benefit
base is complete eligible gross in that year and makes no legal grouping or
favourable selection. Incomplete or unclassified benefit evidence remains
blocked. JENYI mappings and missing benefit payment records are not enabled.

Coverage and blocked-year diagnostics use the inventory; hypothetical coverage
is not persistent consent. Both private comparison export and MÁK form export
remain ineligible for this new family pending independent verification. Frozen
Phase 330 observations are unchanged; the historical inventory enumeration
checks explicitly distinguish the twelve original audited families from the
new thirteenth. Updated synthetic draft/diagnostic tests reflect the deliberate
eligibility change; added integration tests exercise the selected result,
bonus-inclusive bound, exact scope/foreign-review rejection, two independent
years, UI/reset, residual diagnostics and private-export restrictions. No
private records, filenames or amounts are included in fixtures. Local trial
coverage must be reassessed separately; legal evidence classifications and the
public release gate remain unchanged.

## Phase 351 — disjoint JENYI and missing benefit evidence (research draft)

Reuse ORD-17 ([PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), phase 62) and
ORD-33's conditional primary-wage treatment, not a new primary-occupation
classification. `historicalJenyiWageAccounting` checks salary-shaped JENYI
records in the 1994–1996 implementation window. Require exact matched,
fully recognised employee insurance, disjoint periods, positive regular
wages, optional bonus, no other positive earnings components or absence,
and valid monetary cells. The reported contribution is corroboration only.
Screen each period separately against the existing daily aggregate ceiling;
no ceiling transfer or clipping. `jenyiWageChecks` in the amount-free residual
probe separately reports the conditional wage-shape/ceiling result; the
original `legacy-mapping-required` status remains. It does not assert actual
primary status, payment dates or historical payroll correctness.

`historicalJenyiBenefitExclusionDraft` shares the Phase 350 accounting but
has a separate research-only scope, `historical-jenyi-unemployment-exclusion-draft`.
It requires at least one matched JENYI wage. A wholly absent financial row
may be omitted from this alternative only when its fully recognised,
disjoint insurance period explicitly identifies an eligible allowance or
combined allowance/replacement category. Other reported benefit rows still
require explicit eligible labels, positive bases and complete date coverage.
The precedent is the historical exclusion-only treatment in
`historicalBenefitOnly` (different implementation windows, not a newly
verified rule for 1994–1996). Incomplete benefit evidence is marked by
`reportedBaseIncomplete` and a separate missing-interval trace. The reported
gross subtotal is not the unknown total benefit amount, even when the
subtotal is zero. No fictitious monetary cells or zero benefit payments.
Missing wage records, partial benefit payment coverage and broad/unidentified
benefit payment labels remain rejected. No included-benefit upper bound can
be derived from the incomplete reported subtotal. Favourable comparison
remains deferred. The draft is NOT selected by either estimate mode or the
inventory, even with its own issued scope; the Phase 350 active branch remains
unchanged.

Historical collective category caveat (reviewed 2026-12-03):
[1992 IX §22](https://mkogy.jogtar.hu/jogszabaly?docid=99200009.TV) introduced
1975 II §103/C with contribution rules covering several unemployment benefits,
including the former school-leaver allowance. [1995 CXXIV §30(3),(8)](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV)
repealed Flt §§32–35 from 1996-07-01 but preserved already awarded school-leaver
allowances until expiry. The exact subgroup may matter: current Tny §22(2)(a)
does not explicitly name that former allowance. The later [1996 LXXXVII
§13 and §27(1),(5)](https://mkogy.jogtar.hu/jogszabaly?docid=99600087.TV)
are a useful lead for 1997; the new contribution provisions first apply to
January 1997 contributions, not all of 1996. These texts do not establish the
present MÁK export's generic historical label mapping, nor prove that an old
benefit falls outside or inside the current favourable grouping. No new legal
eligibility or deduction is inferred from them. Seek the historical reporting
code semantics and any applicable preservation/mapping provisions before
promoting broad labels. No legal evidence status or release gate changes.

Synthetic tests cover 1994–1996, leap-year accounting, complete/absent benefit
amounts, mixed ordinary/JENYI wages, per-owner cap equality and excess,
invalid references/fields, missing wages, broad or contradictory benefit
labels and inactive research scope. No authentic records are used.

## Phase 352 — cross-year unemployment continuity evidence

The legal question is not whether the period is recognised service, but whether
its earnings belong to the favourable-comparison grouping for a 2026 award.
[168/1997 Korm. §29(4)](https://net.jogtar.hu/jogszabaly?docid=99700168.kor)
recognises the former school-leaver allowance for service; this does not add
it to the list in [Tny §22(2)(a)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.95).
Do not treat service recognition as proof of income exclusion.

Historical duration checkpoints (consulted 2026-12-03):

- [1991 IV original §33(2)](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0),
  effective 1991-03-01, limits school-leaver allowance payments to six months.
  [1991 LXXXIX §§17,28](https://njt.jog.gov.hu/jogszabaly/1991-89-00-00),
  effective 1991-12-29, specifies six months in total, including repeated
  unemployment within the specified period. [1995 LII §11](https://mkogy.jogtar.hu/jogszabaly?docid=99500052.TV)
  amends the monthly amount, not the duration.
- [1995 CXXIV §30(3),(8)](https://njt.jog.gov.hu/jogszabaly/1995-124-00-00)
  repeals the regime from 1996-07-01 and preserves previously established
  awards until expiry. Suspension, resumption and the full effective-text
  chain still matter. Do not equate a registry span with actual payment days.
- [1996 LXXXVII §§13,27](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00)
  and the following-year explicit allowance/replacement terminology provide
  a classification lead, not a retroactive definition of the earlier label.
  The original registry code mapping is still unavailable.

`historicalUnemploymentContinuationEvidence` adds an amount-free
`continuationChecks` projection for broad payment labels in the existing
1994–1996 research window. Require the exact same original, fully recognised
insurance record in both annual reviews, with disjoint geometry and compatible
unique ownership, rather than merely adjacent records or equal categories.
Check complete annual financial coverage, positive bases and base-only
financial shapes on both sides; the following year's rows must have explicit
eligible allowance or combined allowance/replacement labels. The following
annual review must pass the shared structural evidence screen, which also
requires wage evidence. `fullIntervalExceedsSixMonths` compares the original
interval to a conservative 184-calendar-day maximum (not a statutory daily
payment formula). It is only an extra screening observation; a long interval
can group different benefits. A `corroborated-continuation` result is not
proof of subtype identity, payment dates or legal eligibility. The residual
coverage report also exposes `continuationDraftAvailable`, a boolean for the
complete inactive draft, not an offer of a calculation.

`historicalJenyiContinuationExclusionDraft` remains inactive, like the
Phase 351 research draft. It requires the complete continuity checks and
long-interval screen in addition to the prior JENYI, absent explicit benefit,
financial and service guards. It accounts only the current year's money and
clipped service/divisor days, without using later money as earlier earnings or
renaming a broad source label. A separate exact next-year scope covers the
shared insurance source and its explicit later financial rows. Both scopes
would be required if ever activated; issuing both now does not authorize an
estimate. Neither the engine, inventory, UI nor private helpers select the
new research alternative. The incomplete benefit subtotal and deferred
favourable comparison remain explicit.

Synthetic cases cover all three research years, the 184/185-day arithmetic
boundary, separate adjacent insurance sources, missing/partial/conflicting
later payments, malformed sources, overlap, money and independent wage guards.
No authentic records, intervals, amounts or diagnostic results are committed.
No legal evidence promotion, active calculation change or release-gate change.
Before activation, evaluate the local diagnostic and decide whether the
continuity hypothesis is defensible or additional legal/reporting evidence
is required. Preserve the existing strict explicit-label paths.

## Phase 353 — conditional continuity research integration

The Phase 352 alternative is now selectable for **developer research only**
through the existing `historicalUnemployment` family. The explicit-label
alternative retains precedence and its previous scope. All Phase 352 evidence
screens remain mandatory; the 1994–1996 range remains an implementation window,
not a verified legal effective interval. The historical classification and
payment dates, actual benefit subtype, primary occupation and complete
favourable grouping remain unresolved. The evidence and statutory references
above are unchanged; there is no new legal rate or eligibility finding.

The earlier-year exclusion and the following-year corroboration have separate
exact scopes (the existing research rule identifiers). Both must be accepted
before selecting the earlier-year preparation. A following-year corroboration
scope cannot authorize the following year's independent exclusion; that year
requires its own proposal and confirmation. No following-year earnings or days
are transferred to the earlier year. The earlier label is not reclassified.
The Phase 351 standalone JENYI draft remains inactive.

The selected annual preparation retains the continuity marker and the missing
benefit intervals. An incomplete reported subtotal is not a complete amount.
The result flags `unverified-benefit-continuity` and, where applicable,
`incomplete-benefit-evidence` are displayed beside both amounts and survive
recent-employment supplementation. Favourable comparison remains deferred;
no known-gross upper bound is asserted for the continuity year even when all
its payment rows exist. This is a hypothetical exclusion branch, not a
validated estimate, award calculation, or conclusion that the exclusion is
legally permissible. The private comparison and MÁK form export remain barred.

The coverage probe uses the same inventory and issued hypothetical scopes;
`continuationDraftAvailable` retains its name for compatibility, but now
indicates availability of the continuity research proposal, not independent
validation or consent. Optional amount-free counts distinguish selected
continuity years and incomplete benefit evidence from other prepared years,
even when another year still blocks the career calculation.

Tests exercise all three implementation years, both scope requirements,
separate following-year acceptance, stale and cloned confirmations, both
calculation modes, complete versus absent benefit rows, deferred upper-bound
research, local UI disclosure/reset, supplementation, private export rejection
and the previous negative evidence cases. The public synthetic-only gate and
independent legal/award-validation requirements are unchanged. No authentic
records or diagnostic results are committed.
