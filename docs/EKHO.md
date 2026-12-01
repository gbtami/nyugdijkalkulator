# EKHO pension earnings — phase 80 (ORD-25)

Research date: 2026-11-26. Scope: historical income for the 2026 award
preview. Diagnostic only; no automatic special-regime preparation.

## Statutory gross pension earnings

- [2005 CXX, original act, §§3–4, 7, 9, 13–14](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0): the regime commenced on 2006-01-01. It is a taxation regime, not an employment relationship; the original act inserted the 50% rule into Tny §22(1)(g).
- [Tny, 2026-09-27 consolidated text, §22(1)(g), (6)–(7), (10)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103): qualifying remuneration subject to individual 15% EKHO contributes 50% of its base in 2006–07, and 61% from 2008-01-01. The amendment history identifies 2007 CXXVI §419(2). The January and July 2026 versions also contain this rule.
- These percentages define gross pension earnings, not a deduction rate, a service-time ratio or the final net amount. Do not equate actual EKHO deductions with the statutory pension netting under Tny §22(6). The historically applicable pension-specific deduction sequence, lower EKHO rates, private pension fund distinctions, ceilings, payment-year assignment and service-time interaction require further audit.

## Source-field evidence and its limits

The archived [NAV 0808 instructions](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2008%2F0808%2F0808), form 0808-12, printed pp. 107–109 (page images checked), distinguish the original base (line 610), lower-rate remuneration (line 614), and the individual EKHO and contribution components (lines 615–621). This is evidence of separate historical payroll reporting, not evidence that the exported MÁK decision's generic contribution-base field has the same meaning.

For synthetic qualifying 2008 remuneration of HUF 1,000,000, the statutory gross pension earnings amount is HUF 610,000. If the decision already reports that amount, reducing it again would produce HUF 372,100 incorrectly. An ordinary or combined base may also appear; do not identify the field from a numerical ratio, generic contractual label or concurrent insurance. Actual contribution amounts alone do not prove which transformation the authority performed. No authentic EKHO record or independent official numerical checkpoint was available.

## Preparation boundary

The geometry adapter recognises an explicit `EKHO` token or full `egyszerűsített közteherviselési hozzájárulás` phrase in a role label in either table as a coarse `ekho` blocking hint (existing positive benefit evidence retains precedence as a category, but the separate EKHO signal is also retained). These are invented lexical test examples, not verified authentic decision labels. Neither a generic mandate nor a broad contractual label implies EKHO. The original amount fields remain unchanged; raw identity and role text are not retained.

Any affected year receives `ekho-unresolved`. No complete or partial ordinary candidate, ordinary or divisor draft, automatic simplified preparation or incomplete/manual PDF prefill is produced for it. No change to calculation rates, pension formula or manual independently supplied annual inputs. The guard cannot identify an EKHO payment that the source does not explicitly identify; it is not legal validation of other rows.

Evidence D for the statutory gross rule and conservative diagnostic; U for the PDF field mapping and automatic pension-specific calculation. Synthetic tests only. Before enabling automatic preparation, obtain authoritative field definitions or a privately verified authentic comparison against separately known original remuneration and official pension earnings, establish how mixed and lower-rate amounts are represented, audit the applicable netting and service rules, and obtain independent validation. No real-user release approval.

## Phase 162 — amount-free ratio corroboration (2026-11-28)

The 2011–2021 arithmetic probe compares the reported pension contribution
against 3.9% of the reported base only for explicit EKHO hints. This is a
research comparison, not a new legal rate table. For example, the
[2015-era act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.17),
§§9 and 11, and the [2020-07-01 version](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.27),
§§9 and 11 (through 2021-12-31, next version effective 2022-01-01),
show the distinction between the pre-transition pension contribution and
post-transition fund allocation (26% of 15%). Historical exceptions,
including pensioner, private-fund and ceiling cases, prevent using a ratio
as a universal eligibility test. The probe does not establish payment dates.

The optional blocked-year probe reports only rounded-match, within-one-forint,
different or unavailable per explicit EKHO earnings record. A difference may
reflect aggregated payment rounding, rather than a different income regime.
No amounts or exact ratios are emitted. No change to eligibility, annual
preparation, netting, divisor days, calculation or release gates.

Tny §22(1)(g) establishes the 61% gross rule; §22(6) requires further statutory
contribution and notional PIT deductions. [NyugdíjGuru's 2023 explanation](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/korbetoltott-oregsegi-nyugdij/netto-atlagkereset-szamitasa/hogyan-kell-figyelembe-venni-az-ekho-t-a-nyugdijszamitas-soran-2023-ban)
corroborates combining contribution-reduced ordinary and EKHO income before
notional annual PIT, but does not supply an independently verified numerical
checkpoint or unambiguously specify the contribution deduction base/rate for
all historical EKHO components. These remain open. No automatic mapping is
approved on the strength of ratio matches alone.

## Phase 163 — separate full-payment comparison

The full individual EKHO payment (15%) and pension component (3.9%)
are distinct statutory quantities: see Ekho tv. §4(2), §9 and §11 in
the historical versions linked above. Private inspection suggests both
ratios can occur in the generic contribution column; a change in export
semantics is a hypothesis, not a verified reporting rule or a change to
the statutory pension contribution rate.

The same 2011–2021 opt-in diagnostic now provides a separate
`ekhoFullRateCheck` comparing 15% of the reported base. It uses the same
status vocabulary, rounding and input guards as `ekhoRatioCheck` (3.9%).
The checks are independent: for very small amounts both can match within
the tolerance. Neither proves eligibility, actual payment date, field
semantics or statutory pension netting. No amounts, dates or exact
ratios are emitted; the output is still private. No change to calculation,
preparation or release gates. Synthetic tests only.

## Phase 164 — explicit conditional 2015–2021 research scenario

For the 2026 award preview only, an opt-in annual preparation path covers
ordinary paid employee periods with separate full-rate EKHO remuneration.
Tny §22(1)(g), (6), (9)–(10) (2026-09-27 consolidated text linked above)
provides the gross rule, contribution/netting order and divisor basis. The
2015-01-01 and 2020-07-01 Ekho Act versions linked above, §§4, 9 and 11,
distinguish the full 15% payment, 5.5% combined insurance components and
3.9% pension component/allocation. The precise historical payment-date
boundaries and special-rate exceptions are not fully audited. The 2017
[HR Portal discussion](https://www.hrportal.hu/hr/nyugdijszamitas-ekho-eseten-20170321.html)
contains a question proposing deduction of 5.5% on the 61% amount; the
answer cites Tny §22(6) but does not independently verify this base or
provide a worked example. Accordingly **5.5% on the reduced gross is an
explicit hypothesis, not a verified statutory implementation**.

Private, amount-free inspection corroborates both reporting conventions;
small whole-forint discrepancies are compatible with aggregate rounding.
The original-base mapping, distinct payment identity, full-rate eligibility,
payment year, absence of special rules and unchanged amount-service days
remain assumptions. Do not select reporting convention by year. The strict
probe is unchanged. For the opt-in scenario only, require exactly one
of the two rates within both 3 HUF and 0.001 percentage points of the
unrounded aggregate; this conservative engineering threshold is not a
statutory tolerance. No automatic adjustment to the source contributions.

Preparation checks all sources, ordinary fully recognised insurance with
exact matched nonoverlapping wage periods, no unresolved issues other than
the EKHO field flags, no conflicting special regimes, no missing/unpaid days,
no cross-year records, explicit positive distinct EKHO bases and paid amounts,
and full containment in the union of wage days. Distinct EKHO records may
overlap each other; identical-looking records are blocked. No inferred
additional service or divisor days. The contribution floor for 2020 onward
and proportional service remain unverified; the existing disclosed fallback
is retained. No support for 2011–14 or EKHO-only years in this phase.

Aggregate the original EKHO base once per calendar year, round 61% to HUF,
then round 94.5% of that gross to HUF. Add to separately contribution-reduced
ordinary regular wages and bonus for the existing annual notional PIT (16%
in 2015, 15% in 2016–21), then valorise using the unchanged 2026 engine.
Both conditional comparison modes share the same EKHO assumption. The
ordinary MÁK prefill cannot represent the split deduction and rejects the
scenario; it is not a MÁK-parity result. Other blocked years still withhold
any final calculation. The UI can activate all available EKHO years in one
action; the local probe reports availability without amounts. Synthetic
regressions cover both ratios, rounding, 2015–16 tax boundary, 2020 split
employment, bonus and 2021, duplicate/unsupported records, and explicit
opt-in. Independent official numerical comparison is still outstanding.
No evidence promotion or public release approval.

## Phase 169 — combined 2014 EKHO and overlapping wages

For the 2026 conditional preview, extend the Phase 164 hypothesis to 2014
only when the additional ordinary wage overlap can be prepared under the
separate-payment assumption described in [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md).
The [2014-01-01](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.15)
and [2014-03-15](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.16)
versions of Act 2005 CXX, §§4(2), 9(1), 11(1), through the next version
on 2015-01-01, retain the full-payment and component distinctions (15%,
1.6% health, 3.9% pension and 9.5% PIT). This does not establish that
5.5% of the reduced pension gross is the correct pension-specific deduction.
Tny §22(1)(g), (6), (10) continues to govern the 2026 award; the existing
standard 2014 ordinary deductions and 16% notional PIT are reused, with no
new statutory rate or rounding rule.

Require disjoint fully recognised ordinary insurance, an exact wage match
for each insurance interval, every wage and EKHO day within the insurance
union, and an actual overlap between ordinary wage records. Aggregate
all distinct-looking wages and EKHO bases, with the same bounded ratio
corroboration; reject repeated wage date/regular/bonus tuples or repeated
EKHO date/base tuples even if contributions differ. Different tuples do
not prove independent payments. No other special income, absences,
partial recognition or unresolved issue is accepted. Count the paid-day
union once; preserve service and retain the disclosed no-proportional-
reduction assumption. The ordinary and EKHO netting remains separate
before one annual notional tax. The UI discloses the separate-payment
assumption and overlap days; the existing EKHO availability probe and
private MÁK prefill refusal apply unchanged. The nonoverlapping 2015–21
path is unchanged; 2011–13 are still unsupported. Synthetic regression
coverage only; official netting, payment identity, field semantics and
independent amount validation remain outstanding. No public release.

## Phase 175 — conditional 2013 EKHO, overlapping wages and unpaid leave

Extend the phase 169 distinct-payment hypothesis to the single, fully
recognised full-year ordinary employee relationship in 2013 with overlapping
wage reports and explicit unpaid-leave records. Act 2005 CXX, §9(1), in the
[2013-01-01 version](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.14)
through the next version dated 2014-01-01, retains the 1.6% health, 3.9%
pension and 9.5% PIT components. The same 61% pension-gross and assumed
5.5% deduction model is used; the historical components do not establish
the pension-specific netting base. Existing uncapped 2013 ordinary rates
(18.5% standard contributions, 16% notional PIT) are unchanged.

For the 2026 conditional preview, Vhr §16(1)–(3) separates recognised
service from days with earnings; concurrent relationships require a
separate divisor assessment. The full-year recognised insurance and
explicit leave reports do not establish the reason for the recognition
or whether the other relationships remunerated those particular days.
Assume the leave days had no qualifying earnings in the concurrent
relationships, and that reported wage and EKHO rows are separate payments
with reporting intervals, not a daily payment ledger. Retain the authority's
service total, exclude the union of the exact explicit leave days once
from the paid-day divisor (and from the overlap-day trace), and include
all the accepted monetary records. Require disjoint leave intervals, exact
reported calendar day counts, no money or competing flags on those rows,
full ordinary wage coverage, an actual remaining overlap, the same
ratio and duplicate guards as 2014, and ordinary annual wages at least
12 times the general monthly minimum (98,000 HUF; see MINIMUM-WAGE-EVIDENCE,
390/2012 (XII. 20.) §§2(1), 3(1)). The minimum is a cautious screening
assumption, not proof of no proportional reduction. Reject other unresolved
issues, partial recognition, cross-year records and other absences.

The default review remains blocked. The existing opt-in EKHO action
explicitly discloses the leave and distinct-payment assumptions before
and after confirmation. The trace shows excluded leave days, paid days
and overlap days; the same calculation applies to both conditional
comparison modes. The 2013 engine input range is extended only for the
explicit assumed EKHO component; the existing statutory rates, standard
netting and other years are unchanged. No MÁK prefill for EKHO. Synthetic
regressions cover full recognised service, single exclusion, separate
netting and shared annual tax, duplicates, malformed leave and special
regimes, and UI disclosure. Independent authority validation, actual
absence attribution and netting remain outstanding; 2011–12 still blocked.
No evidence promotion or public release approval.

## Phase 176 — conditional capped 2012 EKHO and absence reconciliation

For the 2026 preview, extend the separate-payment and EKHO netting hypotheses
only to the restricted 2012 shape with two nonoverlapping ordinary insurance
records, one partially recognised, exact wage matches and overlapping ordinary
wages, explicit or unclassified unpaid records without monetary fields, and
concurrent full-rate EKHO. Reconcile the partial record's recognition deficit
exactly against its reported absence intervals. Preserve the authority's total
service. Assume all reported absence days have no qualifying earnings in any
concurrent relationship; count the remaining union once for the divisor and
conservative ceiling screen. Unclassified unpaid days remain unclassified.
Require exact day counts, disjoint contained absences, full wage coverage,
ordinary wages at least 12 times the general minimum (93,000 HUF; 298/2011
(XII. 22.) §§2(1), 3(1)), and existing ratio and duplicate guards.

The [2012 historical Ekho Act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.13)
(2005 CXX §§4(2),9(1)) includes the original full-rate EKHO base in the
pension contribution ceiling assessment and provides an 11.1% reduced rate
for above-ceiling income, including the per-relationship cap. The
[2012 budget act](https://njt.jog.gov.hu/jogszabaly/2011-188-00-00), 2011
CLXXXVIII §55(1), sets the daily ceiling at 21,700 HUF in 2012. Use unchanged
ordinary gross plus ORIGINAL EKHO bases against the reduced annual ceiling;
also screen each EKHO record and the aggregate EKHO base against its paid-day
period/union ceiling. The latter is a deliberately conservative screen, not
an adjudication of relationship identity or legal cap settlement. No clipping,
allocation or lower-rate inference. The engine requires an explicitly
non-clipped capped input and repeats the original-base annual check. The
historical source chain, payment dates, special eligibility and actual cap
settlement are not fully verified.

Reuse 61% pension gross and the hypothetical 5.5% deduction, the existing
standard 2012 ordinary 18.5% deduction, and the existing annual notional PIT
calculation (16% with 27% supplement above 2,424,000 HUF of annualised
contribution-reduced income). Assume ordinary 2012 payment-year rules, not
the old-law January transition for prior-year income; no payment dates are
inferred. The exact applicable amendment chain and payment timing remain
unverified. Both conditional modes share this scenario; MÁK prefill remains
blocked. No change to other statutory rates. No independent official amount
validation or proportional-service refinement. The default block and public
release gates remain unchanged. The amount-free probe reports the first
failed 2012 scenario guard as `ekho2012ScenarioCheck`. Synthetic tests only.

## Phase 177 — conditional 2011 wages, other-work income, EKHO and leave

2026 award development only. Extend the opt-in EKHO scenario to ordinary
2011 payment-year assumptions. Require two disjoint, fully recognised
employee insurance periods covering the year, each covered by an ordinary
wage reporting interval; wage records must cover the insured union and be
assumed distinct payments, not corrections. Accept only explicit unpaid
leave with matching calendar counts, disjoint intervals within a single
insurance period, and no monetary fields. Assume no pension-eligible earnings
in any concurrent relationship on those days. Preserve recognised service;
use the paid-day union once for the divisor and conservative ceiling screen.
Ordinary wages must reach the full-year general minimum; bonuses and other
special regimes remain unsupported in this combined shape.

The [2011 budget act](https://njt.jog.gov.hu/jogszabaly/2010-169-00-00), 2010
CLXIX §58(1), gives the 21,000 HUF daily ceiling. The [historical Ekho Act
text](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.12), 2005 CXX §§4(2),
9(1),(3), includes the original full-rate EKHO base in the ceiling check and
identifies the 1.6% health, 3.9% pension and 9.5% tax components. Reuse the
existing 61% gross/assumed 5.5% deduction, not an independently established
pension netting rule. Check unchanged wage + other-work base + ORIGINAL EKHO
base against the reduced annual ceiling. Screen the other-work and EKHO
records individually and by their respective paid-day unions; these are
conservative aggregate screens, not actual cap settlement. No clipping or
allocation. The netting engine repeats the original-base annual check.

Other-work records must have distinct positive contribution bases and
positive reported contributions, with no other earnings fields. Assume
insured mandate status, identical contribution bases, ordinary payment-year
rules and no 36-hour exemption. The existing ORD-41 standard 2011 rates
(17.5% wages, 16% mandates; see CONCURRENT-CONTRIBUTIONS.md) apply; simplified
mode uses 17.5% for both, detailed mode deducts the mandate component
separately, with one combined notional PIT calculation (27% tax-base
supplement and existing 2011 credit). The 2011 36-hour exemption could
change the appropriate deduction; the payroll and pension-specific treatment,
payment timing, actual eligibility, absence attribution, full historical
amendment chain and authoritative independent amount validation remain open.
No extra service, verified regime, statutory rate or public release approval.
Default blocks remain; MÁK prefill remains unavailable for EKHO. The private
amount-free probe adds `ekho2011ScenarioCheck` with the first failed guard.
Regression tests use invented amounts only.


### Phase 178: exact whole-forint rounding versus aggregate tolerance

Accept an unambiguous exact nearest-forint match to 15% or 3.9% independently
of the aggregate tolerance. On a small base, even a correctly rounded
contribution may differ by more than 0.001 percentage points. For example,
a synthetic base of 10,003 HUF at 15% yields 1,500 HUF after rounding, despite
an unrounded difference of 0.45 HUF. Otherwise retain both existing limits
(3 HUF and 0.001 percentage points), require exactly one matching rate and
reject inconsistent monetary fields. This is a correction to corroboration
of reported bases, not a change to the legal rates, netting hypothesis,
ceilings, default blocks, prefill restrictions or public release gates.
Independent validation remains outstanding. Regression records are synthetic.


## Phase 182 — netting evidence review and discriminating example

Research on 2026-11-28 for the 2026 award preview. The [Tny consolidated
text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), §22(1)(g), (6),
sets the recognised gross and subsequent notional deductions. The [historical
2015 Ekho Act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.17), §9(1),
specifies 1.6% health and 3.9% pension components of the ORIGINAL base.
The [2020-07-01 version](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.27)
uses a combined 5.5% social insurance component. These are actual payment
rates; neither cited provision alone explicitly demonstrates the
pension-specific deduction base after the 61% conversion. The full payment-date
amendment chain and exceptions remain to be audited.

The [2017 HR Portal question and answer](https://www.hrportal.hu/hr/nyugdijszamitas-ekho-eseten-20170321.html)
proposes the reduced-base deduction in the question, not as an independently
calculated answer. The same author's [2020 explanation](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/nyugdijszamitas-ekho-eseten)
describes separate netting of the two income parts, whereas his [2023
explanation](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/korbetoltott-oregsegi-nyugdij/netto-atlagkereset-szamitasa/hogyan-kell-figyelembe-venni-az-ekho-t-a-nyugdijszamitas-soran-2023-ban)
explicitly combines the contribution-reduced amounts before notional ordinary
PIT. The newer explanation supports the present tax ordering, but the older
wording does not establish a separate legally applicable historical tax rule.
Neither provides a numerical checkpoint for the disputed contribution base.
The sources are supporting commentary, not statutory authority.

Discriminating synthetic example: 2021 full-year ordinary employee wages
3,600,000 HUF and additional qualifying original full-rate EKHO base
1,000,000 HUF, no bonus, exemption, absence or proportional-service issue.
Ordinary contribution-reduced amount 2,934,000 HUF (18.5% deduction), EKHO
pension gross 610,000 HUF. Current hypothesis deducts 33,550 HUF (5.5% of
610,000), yielding 576,450 HUF; alternative original-base deduction is
55,000 HUF, yielding 555,000 HUF. Combined annual contribution-reduced
amounts would be 3,510,450 and 3,489,000 HUF respectively. Under ordinary
15% notional PIT, the corresponding annual net amounts before valorisation
are 2,983,882 and 2,965,650 HUF using the engine's whole-forint tax rounding.
These are competing synthetic arithmetic hypotheses, not official results.
Request an authority worked example with the intermediate gross, contribution
deduction and notional tax, and its legal basis. Repeat with a pre-July-2020
year and a 2011/2012 tax-supplement example if possible. No private records
are necessary. Do not select a rule by fitting the ordinary MÁK oracle.
No formula, preparation, evidence status or release-gate change.

## Phase 249 — uncapped EKHO monetary composition (2013–2021, D)

Research date 2026-11-30; 2026 award preview only. The new interval is an
implementation boundary, not a change in statutory eligibility. For 2013-01-01
through 2021-12-31, reuse the existing conditional interpretation of qualifying
15% EKHO: Tny §22(1)(g), (6), (10) (2026-09-27 text linked above),
2005 CXX §§3–4, 9; see the phase 182 audit for the 2015 and July 2020
checkpoints and the unresolved deduction-base question. The 2026 consolidated
[Ekho Act §9(1)](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.32)
continues to identify a 5.5% actual social-insurance share, but does not
establish the pension-specific deduction base. No new rate is verified by
this migration. The existing provisional 61% conversion and 5.5% deduction
on converted gross are retained, followed by one ordinary annual notional
PIT calculation. Neither actual rate, ratio corroboration, nor passing tests
proves the pension deduction interpretation. Later income years require their
own effective-date and source-field review before expanding the engine.

`ekho-reference.ts` shares the legacy full-rate corroboration rule;
`ekho-composition.ts` accounts for each original-base cell once and marks the
reported contribution as corroboration, not another earning or deduction.
Aggregate original bases before whole-forint 61% conversion; the raw ledger
regular total is therefore not the pension row regular total. The annual
engine and official form export guard are unchanged. Require an explicit EKHO
category and label evidence, distinct base/date records, compatible positive
reported contribution, and no competing monetary or regime fields. Overlapping
EKHO payment envelopes are allowed under the distinct-payment assumption;
identical dates/base are rejected regardless of the reported contribution.

Reuse exact, disjoint matched ordinary wage/insurance relationships and
ordinary absence reconciliation; ordinary regular earnings must establish
full amount service, with the combined minimum screen where needed. Each EKHO
interval must be wholly covered by the union of ordinary wage periods and must
not overlap an absence envelope, even a count-only envelope. No extra service
or divisor days, no invented gaps or payment dates. Wage overlaps, separate
EKHO insurance, EKHO-only days, reduced ordinary service, mixed mandates/EFO,
2006–2012 capped treatment and post-2021 income remain outside this component.
The legacy adapters, including 2011–2014 special shapes, remain unchanged.

Require `composed-ekho-netting` scoped to the year's actual source refs and,
where the ordinary monthly floor is not independently screened, a separate
`composed-ekho-ordinary-floor` confirmation for the affected relationships.
Year-only legacy acceptance cannot unlock newly covered shapes. UI, blocked
probe and hypothetical coverage audit use the same component. Synthetic tests
compare known legacy rows, new years and payment combinations, partial and
leap years, rounding, scopes, absences, unsupported records and one annual
netting result. Authentic field semantics, actual eligibility and independent
netting/amount-service validation remain unresolved. No evidence promotion,
automatic acceptance, export relaxation or public release-gate change.

## Phase 250 — later uncapped EKHO income (2022–2026, D)

Research date 2026-11-30, supported 2026 awards only. Checked the
consolidated Ekho Act versions effective
[2022-01-01](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.28),
[2022-09-01](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.29),
[2023-01-01](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.30),
[2023-08-01](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.31) and
[2026-02-28](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.32).
The consecutive versions cover 2022-01-01 through the research date;
this is not verification of future legislative changes. Sections 4(2),
9(1), 11 and 12 retain the 15% individual full rate, 5.5% actual
social-insurance component and 26% pension-fund allocation of the 15%
payment (=3.9% of the original base). Section 4(2),(5) distinguishes
lower-rate pensioner and EEA-insured payments; those remain excluded.
Sections 3 and 3/A impose eligibility and ordinary-income conditions;
aggregate PDF rows do not establish the underlying election, payment date,
monthly threshold or annual eligibility limits. The existing conditional
full-rate, original-base and distinct-payment assumptions remain necessary.

The 2022-09-01 payer-side relief under
[297/2022 (VIII. 9.) Korm. rendelet §1(2)](https://njt.jog.gov.hu/jogszabaly/2022-297-20-22)
(with effective date in §3) concerns the payer's 13% EKHO, not the
individual deduction. The [NAV explanation](https://nav.gov.hu/ado/egyeb/Ekhokonnyitesek)
corroborates that distinction. The 2023 consolidated versions omit the
payer rate in §4(3); the complete emergency-decree continuation chain is
not needed to calculate this individual's full-rate component and is not
claimed audited here. No payer levy is included in pension netting. The
September 2022 boundary therefore requires no split of the *personal*
EKHO gross or deductions. Long-term mandates and other distinct regimes
remain outside this wage-only composition, including in 2026.

Tny §22(1)(g), (6), (10) (2026-09-27 text linked above and earlier award
checkpoints in phase 80) continues to support 61% pension-gross conversion.
It does not independently resolve the provisional deduction of 5.5% on
that converted gross. Reuse that same explicit phase 249 hypothesis and
one annual notional PIT, not actual EKHO PIT. No new reviewed deduction
rate or eligibility determination. Extend the preparation and annual
netting envelopes to 2026-12-31 (income strictly before a supported 2026
award; no 2027 award support), with unchanged monetary accounting, unique
ordinary paid days, absence/minimum/floor checks, source coverage and
record-scoped acceptance. The 2011–2021 legacy adapter remains unchanged;
new income years cannot be accepted by a legacy year-only action.

Extend the independent arithmetic ratio diagnostics in `probe-details.ts`
to 2022–2026 with unchanged strict tolerances and output privacy. Neither
ratio establishes PDF semantics, and aggregate rounding can cause a mismatch.
Tests exercise each new year, both corroboration ratios, September 2022,
2024 leap year and successive jobs, 2026 partial-year income, missing or
conflicting evidence, scope requirements, export restriction and UI/audit.
Independent authority worked example, actual PDF field semantics and
independent EKHO-only service remain unresolved. Evidence D, no release
or official-form export relaxation.

## Phase 251 — historical capped EKHO composition (2008–2012, D)

2026 award only. The 61% pension gross under Tny §22(1)(g) applies to
qualifying full-rate original EKHO bases from 2008-01-01. The [2007 CXXVI
amendment](https://njt.jog.gov.hu/jogszabaly/2007-126-00-00) §§55,57,58,419(2),471
and the [2010-01-01 Ekho Act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.7)
§§4(2),9(1),11 and footnotes establish the 2008 changes and the full-rate
individual split: 9.5% PIT, 1.6% health and 3.9% pension (before the
private-fund split). The reduced 11.1% rate is relevant to above-ceiling
payments; the 9.5% EEA rate is not the full-rate domestic regime. The
2008/2009 intermediate consolidated texts could not be reopened; the
2010 text identifies the 2008 effective amendment of §9 and the later
payer-side changes. This is not a complete historical eligibility audit.

For private fund members, before November 2010 the 3.9% pension-related
share was split into 0.1% state and 3.8% private fund. [2010 CI
§3](https://njt.jog.gov.hu/jogszabaly/2010-101-00-00) inserted §9(3),
redirecting the full 3.9% to state pension for amounts due 2010-11-01
through 2011-12-31. [2012 consolidated Act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.13)
§§4(2),9(1),(3) and amendment notes identify 2011 CXCIV §50(2)–(3),
which removed the private-fund references. The individual full-rate total
social-insurance-related share stays 5.5%. No inference of fund membership,
transfer status, lower-rate settlement, payment timing or authentic field
semantics from the reported ratio. Retain the provisional 5.5% deduction
on converted gross, NOT a new verified pension-specific deduction rule.

Daily limits reused from `historical.ts`: 2008 19,500 (2007 CLXIX §55(1)),
2009 20,400 (2008 CII §53(1)), 2010 20,420 (2009 CXXX §70(1)),
2011 21,000 (2010 CLXIX §58(1)), 2012 21,700 (2011 CLXXXVIII §55(1)).
See the [2010 Tbj §24 footnote](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.46)
and the phase 176–177 sources above. Tbj §24(2), (3) and Ekho §4(2)
underpin the existing conservative reduced paid-day cap hypothesis.
Ordinary income uses the existing historical netting tables; normal
payment-year treatment is assumed, including January transition cases.

Reuse `prepareOrdinaryRelationship` with deferred annual cap and all
phase 249 wage/absence/full-service/ledger safeguards. Require all EKHO
payment envelopes within ordinary coverage and outside absence envelopes.
Check ordinary salary plus bonus plus the **original** EKHO base against
the annual reduced cap; independently screen the original bases against
the union of EKHO envelopes and every interval-constrained group of
payments (one daily ceiling even if they belong to multiple legal
relationships). These are conservative screens, not proof of actual
cap allocation or payment dates; reject above-ceiling cases, never clip
or infer a lower-rate remainder. Reject exact rounded matches to the
alternative 0.1%, 3.8%, 9.5% or 11.1% amounts as ambiguous, in addition
to the existing full-rate ratio guard. Full 15% reporting alone does
not establish fund membership or the award's private-fund status.

Require both `composed-ekho-netting` and `composed-ekho-historical-ceiling`
scopes on the actual source refs. Mark the non-clipped annual row
`capAlreadyApplied` only after the combined original-base screen; the
netting engine repeats that check and applies the existing 61%/5.5%
hypothesis. No independent EKHO service or divisor days; no mixed
mandates/EFO, overlapping ordinary wage records, unreconciled absence,
private-fund-specific handling or new MÁK export support. The narrower
legacy 2011–2012 paths are retained for their different source shapes.
The local ratio probe now covers 2008–2026; it is descriptive only.

Synthetic regressions cover each new year, exact annual/period thresholds,
original versus converted base, overlapping payment groups, disjoint wages,
bonuses, leave, scoped confirmation, alternate ratios and the 2007 cutoff.
Independent official amount validation and complete payment-date/eligibility
amendment audit remain outstanding; evidence D and release gates unchanged.

## Phase 252 — original EKHO regime (2006–2007, D)

2026 award preview only; income acquired 2006-01-01–2007-12-31. The
[original 2005 CXX Act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0)
§§4(2),7,9(1),14(1),(3) establishes commencement on 2006-01-01, the
15% individual rate (11% PIT and 4% pension contribution), the reduced
11% rate and the **50%** original-base fraction for both the pension
calculation and the combined pension contribution ceiling test. The
private-fund split of the 4% pension contribution was 0.1% state and
3.9% fund; actual allocation and payment reporting are distinct from the
statutory contribution rate. [2006 CXXXI §§17–19,129](https://mkogy.jogtar.hu/jogszabaly?docid=a0600131.TV)
changes eligibility and payer-side allocations/reporting in 2007, not
§4(2) or §9(1). The monthly minimum-wage rule in §3(7) has a separate
effective-date clause and exceptions; this scenario does not adjudicate
monthly EKHO eligibility. The intermediate 2006–2007 NJT consolidated
versions .1–.6 could not be opened; the original and the amending text
are evidence checkpoints, not a complete amendment/eligibility audit.
The [2007 CXXVI amendment](https://njt.jog.gov.hu/jogszabaly/2007-126-00-00)
§§55,57,58,419(2),471 and [2026-09-27 Tny §22(1)(g), (6), (10)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
confirm the 2008-01-01 conversion boundary and annual deduction order.

The 2006 and 2007 daily pension limits are 17,330 and 18,490 HUF
respectively, from 2005 CLIII §58(1) and 2006 CXXVII §55(1), as
identified in the [old Tbj §24 footnote](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.46).
Reuse the established historical ceiling values and conditional reduced
paid-day ceiling model, but screen wages + bonus + **half** the original
EKHO base; from 2008 the screen remains wages + bonus + the entire
original EKHO base. No clipping or lower-rate allocation. Retain the
conservative envelope/union/interval-group screens at the same half-base
fraction for 2006–07: these extra screens are engineering restrictions,
not a claim that the later explicit per-relationship cap already applied.
Use exact aggregate half-base comparisons (round up for the integer cap
threshold) and independently repeat the annual check in net earnings.

`ekhoRegime` centralizes the income-year conversion, cap fraction and
conditional contribution deduction. For 2006–07, round 50% of aggregated
original bases and provisionally deduct 4% **on the converted gross**
(96% retained); this follows the phase 249 hypothesis structure, but is
not a verified pension-specific deduction base or rate. For example,
1,000,000 HUF original base yields 500,000 gross and 480,000 after the
hypothetical deduction, before shared annual notional PIT. Actual 4% on
the original base would be 40,000; do not confuse that with the hypothetical
20,000 pension deduction. From 2008, the existing 61%/5.5% path remains
unchanged. All ordinary components use existing historical netting tables.

Require explicit EKHO evidence and a distinct original base; corroboration
is 4% or 15% for 2006–07 rather than 3.9% or 15%. Reject ambiguous rounded
matches to 0.1%, 3.9%, 11% or 11.1% in this early regime. Do not infer
private-fund membership or settlement. The amount-free probe uses 4%
in the original years and 3.9% thereafter; full-payment ratio remains 15%.
Require the same two record-scoped netting and historical ceiling
confirmations. Preserve ordinary wage coverage/absence/minimum checks,
full recognised amount-service, all monetary cells, one annual PIT and
no new EKHO service or divisor days. Preserve legacy paths and export
restrictions. Synthetic tests only: year boundary, both ratios, full-rate
and alternate reporting, half-base annual and group cap, odd rounding,
multiple wages and payments, scoped acceptance, detailed/UI/probe/audit.
Independent EKHO service, mixed special regimes, authentic PDF semantics,
private-fund-specific handling, full legal amendment and official netting
validation remain open. Evidence D; no public release-gate change.

## Phase 253 — separately recognised EKHO periods (2006–2026, D)

2026 award preview only; income years 2006-01-01–2026-12-31, strictly
before commencement. EKHO is a method of paying public charges, not an
independent Tbj insurance category. [Original Ekho Act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0)
§§3,12,13(7) and the [2011/2012 checkpoint](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.13)
§§3,12,13(7), [later consolidated Act](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.30)
§§3,8–9,12,13(7) and [2026-02-28 text](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.32)
§§3,12,13(7) retain the underlying insurance rules with EKHO-specific
exceptions. Full-rate EKHO confers pension-insurance entitlement, but
neither payment of EKHO nor a reported earnings envelope establishes a
particular insured period. General-rule taxable income is also relevant to
EKHO eligibility for non-pensioners (§3); do not infer lawful eligibility
from a contribution ratio. These are checkpoints, not a complete audit of
every historical occupational or tax eligibility amendment.

[2026-09-27 Tny](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
§§22(1)(g),37,39,43 and [Vhr](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100)
§§16(1)–(3),56(1)–(2) distinguish insured/recognised days, earnings days,
and amount-service reduction. Full recognition is necessary here, but it
is not itself proof of daily earnings or full amount-service. The PDF EKHO
category does not identify the underlying work relationship. No inference
of full-time status, exemption, statutory proportional base, insurance
qualification or monthly payment dates.

Extend the phase 252 composition to *disjoint* separately recognised EKHO
insurance periods with explicit EKHO evidence and a unique, exactly
matching full-rate earnings row. Require the entire period recognised,
no absence hints, no competing payment envelopes intersecting it, and
no overlapping insurance or contradictory service totals. Keep at least
one prepared ordinary wage period in the year (no all-EKHO year). Other
EKHO payments may remain wholly concurrent with ordinary paid coverage.
The usual monetary-cell and historical ceiling screens remain in force.
No relaxed legacy path or new statutory engine.

Separate `composed-ekho-independent-service` assumption, scoped to the
matched insurance and earnings refs: the records belong together, every
recognised day is an eligible earning day, full amount-service applies.
As a conservative no-reduction screen, use the *unrounded* converted
pension gross rounded downward for comparison with the Vhr §56 period
minimum (full months at monthly minimum; partial months at 1/30 per day).
Reject below-threshold cases, even if the proportional calculation rounds
up to all insured days. Reuse the combined minimum upper-bound screen
when separate relationships share a month. This is a hypothesis/restriction,
not an audited statutory rule for proportional EKHO service. Do not
calculate a reduced service amount for unknown underlying categories.

Add only these separately matched earning days to the existing ordinary
paid-day divisor; keep the authority's recognised service total, with
no new service days or reduction. Do not count gaps, concurrent earnings
again, or amount-only records. Historical caps continue to use the existing
conditional reduced paid-day model and original/half-base comparison, now
with the additional established earning days. Aggregate original bases
before pension conversion; keep provisional 4%/5.5% pension deductions.
No private MÁK export or public release-gate change.

Synthetic tests cover 2006/07, 2008–12, 2013–26 boundaries, full and partial
months, gap and concurrent payments, exact converted minimum boundary,
missing/partial/overlapping insurance, ambiguous ownership, lower rates,
record-scoped acceptance, both estimates, UI and coverage audit. Authentic
EKHO insurance label/field semantics, partial-overlap reconciliation,
multiple payments within independent periods, low-base proportional
service, EKHO-only years and complete lawful eligibility and independent
netting validation remain unresolved. Evidence D unchanged.

## Phase 254 — overlapping recognised wage and EKHO periods (2006–2026, D)

2026 award preview only; income years 2006-01-01–2026-12-31, before
commencement. The phase 253 Ekho Act checkpoints (§§3,12,13(7)) and
Tny §§22(1)(g),37,39 / Vhr §56 evidence and limitations are unchanged.
The [applicable Tny §43(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
counts the same service interval only once. The
[applicable Vhr §16(3)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100)
requires, for periods after 1996, earnings in *each* simultaneous insured
relationship for days included in the divisor. Calendar geometry alone
is not proof of eligible earnings or lawful EKHO insurance.

Extend the phase 253 preparation only to distinct wage/EKHO insurance
pairs that overlap wholly or partly. Require the registry's unique-day
service proof to agree with the authority's recognised service total;
all insurance in the proof must be fully recognised. Keep wage/wage and
EKHO/EKHO insurance overlap unsupported, exact earnings/insurance matches,
no competing EKHO payment overlapping a separately recognised EKHO
interval, and no absence records in a year using this new overlap path.
Keep the ordinary preparation and each separately recognised EKHO
converted-gross minimum check; merge overlapping envelopes before the
combined minimum screen and check the whole unique union against the
period minimum, excluding gaps. These are conservative screens, not an
audited EKHO-specific proportional service formula. Other earnings-only
EKHO payments must still be fully covered by ordinary paid envelopes.

Require the additional `composed-ekho-overlap-paid` assumption scoped to
all annual source refs: all days of each matched relationship are paid,
including days of simultaneous insurance. Count only the uncovered
recognised EKHO days in addition to the ordinary divisor; separately trace
recognised, overlapping and additional days. Neither the entitlement nor
amount-service total is increased. Preserve the half/original-base capped
regimes using the unique divisor, the original-base ledger, aggregation
before conversion and provisional 4%/5.5% deduction. No new calculation
engine or change to the phase 253 disjoint assumption. Allow the 2020
service-geometry proof only when a distinct wage/EKHO overlap is present;
ordinary concurrent adapter still excludes the 2020 deduction transition.
The final preparation gate still requires every overlapping year to pass
its own supported rule with any required scoped confirmations.

Synthetic tests cover 2006–07, 2008–12, 2013–26 boundaries, full containment,
partial overlaps bridging wages, unfilled gaps, contradictory service,
partial recognition, competing payment/insurance, absences, low converted
base, unmatched dates, the historical unique-day ceiling, scoped acceptance,
both estimates, UI, coverage audit and private export refusal. Same-family
insurance overlap, absences in overlapping years, ambiguous multiple
payments in separately insured intervals, EKHO-only years and proportional
low-base service remain unsupported. Authentic PDF semantics and independent
statutory netting validation remain open; evidence D and release gates unchanged.

## Phase 274 — conditional special payment absence envelopes

Reuse `specialAbsenceEnvelopeScope` in standalone and mixed EKHO preparation
for the already supported 2006–2026 income years, 2026 award preview. An
original-base payment-only record spanning an exact, reconciled absence
can be included under the separately accepted scope if contained by one
ordinary relationship, with a nonempty paid part and no separately reported
special insurance in that year. This does not allocate actual earning dates.
`historicalEkhoCeiling` uses exact absence dates to reduce its original-base
union and grouped-window references when the new assumption applies. Keep
the 2006–07 half-base and 2008–12 full-base ceiling treatment, reduced
shared annual cap, full-rate corroboration and original gross-conversion
and provisional netting rules. No divisor or service restoration. Existing
Tny §22(1)(g), Vhr §16 and historical Ekho Act §4(2) source audit remain
applicable; the reduced window check is a conservative preparation screen,
not a newly verified statutory cap allocation. No new effective-date claim.
Tests compare equivalent-money/day histories, cap boundaries and missing
scopes, including 2006/07 versus 2008. Separate insurance overlaps with
absences and partial recognition conflicts remain unresolved. No independent
award validation; evidence D and public/official export restrictions unchanged.

### Phase 282 — special payment windows across successive employment

The already supported standalone adjacent-employment EKHO case now discloses
and requires a separate crossing scope, shared with mixed preparation.
Require independently reconciled ordinary intervals covering the entire
payment envelope, without any intersecting absence or competing special
insurance for the payment-only crossing hypothesis. Retain original base
accounting, historical window and union checks (half base in 2006–07, full
base in 2008–12), and the existing provisional pension deductions. No
inferred days or relationship-specific amount allocation. The original
2011–13 recognition conflicts are not resolved. D/U and all release gates
remain unchanged; see PREPARATION-ARCHITECTURE phase 282.

## Phase 293 — post-mandate migration compatibility audit

The four original 2011–14 synthetic cases are rechecked in
[LEGACY-RETIREMENT](LEGACY-RETIREMENT.md#phase-293--remaining-ekho-compatibility-reassessment).
2014 has full composed numerical parity and explicit separate scopes.
2012 and 2013 already have the required wage and EKHO payment components
when recognition reconciles with leave; the unchanged originals still
conflict with recognition. The counterfactual tests are diagnostic only,
not a recommendation to change reported service. 2011 additionally needs
cross-owner/absence composition and an audit of the legacy other-work
contribution bypass (compare Phase 289). The provisional EKHO deduction,
full-rate original-base interpretation and independent legal/authentic
validation limitations remain unchanged. No rate or eligibility change.

## Phase 294 — recognition-preserving leave evidence boundary

See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-294--fully-recognised-non-earning-periods-evidence-audit).
Tny §42(1) and historical Tbj §8 do not establish full service for ordinary
post-1997 unpaid leave. The ELTE textbook distinguishes the earlier
regime; MÁK's separate service and divisor guides support independent day
inputs but not the unresolved leave exception. Keep strict composition,
original recognised statements and Phase 293 frozen observations. No
inference of sickness, benefit entitlement or independent mandate/EKHO
insurance; no new legacy migration or evidence promotion. A provenance
review must precede any decision-reliance hypothesis. The mixed 2011
other-work contribution corroboration can proceed independently.

## Phase 295 — mixed other-work contribution corroboration

The 2011 legacy mixed adapter now reuses the Phase 280/289
`hasStandardOtherWorkContribution()` screen on every other-work payment,
requiring the reported positive pension contribution to equal the rounded
10% standard state component of the positive reported base. Preserve
existing structural and ceiling failure precedence. A positive mismatch
reports `mandate-contribution-unresolved` in the amount-free probe. No
new rate, payment-date rule, eligibility inference or tolerance; no
replacement of statutory notional deductions by the observed amounts.
Neither legacy acceptance route, the UI, coverage audit nor private
export can bypass the guard. All four original Phase 293 checkpoints
remain intact. The original 2011–13 recognition conflicts, cross-owner
absence composition, field semantics and independent validation remain
open. See CONTRACTUAL-ELIGIBILITY Phase 295; D/U and release gates unchanged.

## Phase 298 — recognition-preserving leave

Composed ordinary-plus-EKHO preparation now supports the narrow documented
recognition conflict in the 2012/13 originals under `recognition-preserving-leave`.
The reported entitlement is retained independently of the shorter divisor;
regular pay alone must meet the full employment envelope minimum. See
PARTIAL-INSURANCE Phase 298 for scope and legal limitations. The historical
original-base and reduced-cap checks and all monetary accounting remain
binding. The 2011 mixed adapter is not migrated by this change. No new EKHO
rate or legal exception is established; release and export restrictions
remain unchanged.

## Phase 299 — cross-owner wage envelopes with absences

The original 2011 mixed fixture's ordinary wage group now reconciles
unchanged: 3,600,000 Ft wages, 365 reported recognised days, five exact
leave days, 360 divisor days. The mixed preparation can preserve reported
recognition under the same scoped Phase 298 assumption; require the full
owner-period regular minimum and no independently insured special-income
owner. See PARTIAL-INSURANCE Phase 299. The original complete 2011 fixture
is still withheld by the composed special-payment cross-absence guard.
A synthetic counterfactual moving only the two mandate reporting starts
into the second owner gives 360 divisor days, 7,560,000 Ft shared ceiling
and the frozen 279,010/279,040 Ft simplified/detailed pensions. This is
software isolation, not evidence that the actual payment dates differ.
No change to the original records, statutory rates or release gates.

## Phase 300 — cross-owner special-payment envelopes with absences

Combine the Phase 274 exact absence envelope and Phase 282 contiguous
ordinary-owner payment envelope hypotheses. All affected ordinary owners,
payment rows and intersecting exact absence rows are referenced in the
absence scope; the crossing scope is separately required. No independent
special insurance, uninsured gap, cross-boundary absence, unknown dates,
empty paid window or unsupported special category is admitted to this
extension. All callers still establish wages, ordinary absence recognition,
minimum/floor and full monetary accounting independently. The 2006–2026 EKHO
income-year component and 2026 award limits remain, including the narrower
existing absence/wage/recognition boundaries (no new modern floor support).
For 2006–07, half the original EKHO base consumes the capped reference;
2008–12 use the full original base, with exact absences excluded once from
individual, grouped and union windows. The annual shared cap still applies.
These are existing conservative conditional screens, not a reconstruction
of legal payroll allocation or proof of insurance.

The original 2011 mixed fixture now composes unchanged: 3,600,000 Ft wages,
400,000 Ft other-work bases, 1,000,000 Ft original EKHO base, 610,000 Ft
converted gross, 365 reported service days, 360 divisor days, 7,560,000 Ft
shared ceiling. The frozen simplified/detailed net amounts and pensions
(3,231,966 / 3,236,747 Ft and 279,010 / 279,040 Ft) match. The mixed component
requires all scoped assumptions; its dispatch no longer permits the old
confirmation to authorize this fixture. The remaining six legacy families
are retained pending broader audit. No change to rates or evidence status.

## Phase 301 — expanded legacy compatibility audit

See LEGACY-RETIREMENT Phase 301 for the 1,347 labelled synthetic variations
(1,030 distinct review/year inputs) covering the 2011–21 legacy interval.
The 803 common cases agree on annual rows and simplified netting; 105
legacy-only and 57 composed-only observations remain. These are software
observations, not new evidence of the original-base mapping, distinct payment
identity, statutory pension-specific deduction or eligibility. The capped
ratio ambiguity screen distinguishes coincident rounded alternative-rate
matches; missing explicit EKHO evidence and duplicate source/payment
identity remain unresolved. Low ordinary wages and per-owner cap failures
require separate review, not a blanket full-service assumption or inferred
allocation across employers. Phase 286–288 mandate pooling is not an EKHO
service rule. The document-neutral policy remains. No runtime change or new
legal rule; all six legacy families retained, with existing release and
private export restrictions. The original four pension checkpoints remain
regressions; independent authority and authentic-document validation remain
outstanding.

## Phase 302 — legacy structural and ratio corroboration

Share the existing capped ambiguity screen (2006–12 income years, 2026
award) across standalone and mixed composition and the legacy scenario.
Keep the full-rate match/tolerance unchanged. A report that also rounds to
an alternative rate is unresolved, including small positive bases; this
is not an adjudication of an alternative regime. Require the explicit EKHO
marker and table-scoped unique source references in legacy preparation, and
reject equal-window/equal-base reports even when their reported contribution
amounts differ. See LEGACY-RETIREMENT Phase 302 for the immutable matrix
comparison and confirmation/export checks. No change to conversion, netting,
service, statutory rates, or release gates. Proportional-service and owner
ceiling evidence remain unresolved.

## Phase 303 — distinguish EKHO pension earnings from service bases

Audit only, for the existing 2026 award and 2006–2026 EKHO income-year
scope. Relevant sources (no new evidence promotion):

- [Tny, 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103),
  §§4(1)(c), 22(1)(g)–(h), 39(1), 43(1): the 50% (2006–07) / 61%
  (from 2008) pension earnings rule for the 15% individual EKHO is explicit
  in §22. The §39 test concerns the applicable contribution-bearing earnings
  and underlying insurance relationship, not explicitly the §22 conversion.
- [Vhr §56(1)–(2), 2026-01-01 text](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100):
  relationship/year minimum reference and upward rounding. No EKHO-specific
  service numerator is expressly identified in this provision.
- [EKHO Act, original text](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0),
  §§4, 8–9, 12–14; [2012 historical text](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.13),
  §§3(4), 3(7), 12, 13(7); [consolidated text](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00).
  Tax election limits, contribution assessment, historical contribution cap
  consumption and pension earnings conversion serve different purposes.
  The historical 50% capped treatment, and original-base cap consumption
  after 2007, do not establish the proportional-service numerator.
  Section 3(4) allows a proportionately reduced annual revenue limit when
  ordinarily taxed income falls below the annual minimum; §3(7) addresses
  monthly employment minimums separately, with exceptions. Low annual
  ordinary wages alone do not prove an invalid EKHO election. Do not infer
  monthly payroll allocation, declarations or eligibility from annual data.
- [Koncz–Pánczél, ELTE textbook (2021)](https://www.eltereader.hu/media/2021/01/Koncz_Panczel_Bevezetes-a-magyar-tarsadalombiztositasi-nyugellatasok-rendszerebe_WEB.pdf),
  printed pp. 90–91 (eligible concurrent proportional earnings pooled;
  ordinary regular and nonregular earnings; full nonproportional coverage
  independently protects service), p. 98 (EKHO earnings conversion). No
  explicit worked EKHO proportional-service example located in this audit.

Neither inclusion of the entire original EKHO base, inclusion of the
converted pension earnings nor categorical exclusion from the §39 numerator
has been uniquely established by these sources. The converted-base analogy
is a hypothesis, not a statutory formula. Do not confuse an EKHO tax regime
with an underlying insured relationship. For independently insured EKHO,
first establish the actual relationship category, recognised dates and
qualifying bases; for earnings-only records, do not create new insurance
or infer payment dates. Preserve the existing converted-earnings and ceiling
screens and separate entitlement, amount service and divisor. The Tbj.
(2019 CXXII) §27(2)–(3) employment floor and §104(7) 2020 transition, alongside
Tny §22(1)(h), require a separate historical monthly evidence audit; do not
extrapolate the pre-floor annual base to September 2020 onwards.

See PROPORTIONAL-SERVICE and LEGACY-RETIREMENT Phase 303 for arithmetic
sensitivity and audit partition. No new runtime service assumption, rates,
calculation path, document provenance requirement or release approval.

## Phase 304 — full service independent of EKHO numerator

Reuse the ordinary bonus-inclusive full-service component documented in
PROPORTIONAL-SERVICE Phase 304 for one exact, fully recognised ordinary
owner, one ordinary wage record and contained earnings-only EKHO payments
in 2013–2019. Example: 2015 regular 1,200,000 + bonus 100,000, reported
130,000 pension contribution, 1,260,000 annual minimum; full 365 service
and divisor days, converted EKHO earnings still 610,000 for an original
1,000,000 base. Separate bonus money and source-scoped confirmation
remain mandatory. The equivalent Phase 301 sensitivity variant retained
a 360,000 contribution and cannot establish the new hypothesis; do not
alter that immutable observation. No new EKHO service numerator, no
independent EKHO relationship extension, no historical cap, modern floor
or reduced-service composition. No new rate or independent validation.

## Phase 305 — additional proportional-service sources (research only)

For a 2026 award, retain the Phase 303 distinction. Additional source
checks on 2026-12-01:

- [EKHO Act, 2006-01-01](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0),
  §14(2) inserted Tbj §26(9) (fulfil pension-contribution obligations via
  EKHO); §14(3) separately inserted the 50% earnings rule in Tny §22(1)(g).
  The amendment did not prescribe a service numerator in Tny §39. See also
  §§8–9,12,13(7). The [2015-07-01 Tbj text](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.77),
  §§4(k),26(9), still distinguishes ordinary contribution-base definitions
  and the special manner of fulfilling the obligation. This is evidence
  against treating EKHO as inherently non-contributory, but does not
  establish the amount eligible under §39 or a separate insured period.
- [2007 CXXVI §55(1), §57](https://njt.jog.gov.hu/jogszabaly/2007-126-00-00),
  the original-base cap and pension contribution component amendments,
  illustrate the distinction already recorded for the 2008 transition.
  Neither the historical cap base nor contribution allocation establishes
  a service numerator. No new historical rate/transition inferred here.
- [2007 LXXXIV §1(c), 2010-01-01 text](https://njt.jog.gov.hu/jogszabaly/2007-84-00-00.6)
  expressly includes the full qualifying EKHO base in the definition of
  earnings for rehabilitation allowance purposes. This is a different
  benefit-specific definition, not an old-age pension service rule. Do
  not transplant it into Tny §39.
- [NAV 2026 information booklet 7, dated 2026-01-14](https://nav.gov.hu/pfile/file?path=%2Fugyfeliranytu%2Fnezzen-utana%2Finf_fuz%2F2026%2F07_Az_egyszerusitett_kozteherviselesi_hozzajarulas_ekho_2026.01.14),
  p. 12 (page image inspected; archived booklet), refers to Tny §22(1)(g)
  for the benefit earnings calculation and separately explains continuing
  insurance reporting duties. [MÁK pension calculation guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
  and [MÁK service guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugellatasra-jogosito-szolgalati-ido)
  do not provide a combined low-wage EKHO worked example.
- [NyugdíjGuru 2023 explanation](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/korbetoltott-oregsegi-nyugdij/netto-atlagkereset-szamitasa/hogyan-kell-figyelembe-venni-az-ekho-t-a-nyugdijszamitas-soran-2023-ban)
  discusses benefit earnings and netting. A [separate FAQ response](https://www.nyugdijguru.hu/gyik/gyakran-ismetelt-kerdesek/oregsegi-nyugdijjal-kapcsolatos-kerdes?oldal=50)
  describes converted earnings as pension contribution-base income in
  discussing a pension estimate, but does not apply the §39 minimum test.
  This is a supporting lead for converted pooling, not a worked service
  example or authority decision.

Searches for NAV/MÁK, expert and Kúria examples did not locate an explicit
old-age amount-service calculation selecting among the three Phase 303
numerators. The T/17548 proposal rationale could not be inspected in full
(Parliament CAPTCHA and secondary source access restriction); no conclusion
is drawn from it. The original-base and converted-base readings both have
supporting analogies, not controlling proof. The full-time exception in
Tny §39 remains separate; neither annual low wages nor an earnings-only
EKHO marker proves the actual working-time category or independent insurance.
No legal evidence promotion or runtime change. Retain the document-neutral
policy; do not ask applicants to reconstruct historical payroll.

A useful targeted authority question (not sent): for a 2026 pension award,
with an explicitly part-time, fully recognised 2017 employment relationship,
600,000 Ft ordinary eligible annual earnings and a separate qualifying
1,000,000 Ft full-rate EKHO payment in a contained period, which base is used
under Tny §39 and Vhr §56, assuming proportional treatment applies? How does
that change if the EKHO income is from the same relationship or a separately
insured relationship, and what field in the registry records establishes the
service numerator? This is a hypothetical question, not an assertion that
these amounts establish lawful EKHO election in every such relationship.

## Phase 306 — exact mixed ordinary wage anchors

The Phase 293/300 2011 counterfactual with its second wage report starting
on the exact second insurance start now composes with the same annual row
as the original cross-owner envelope. The original source records are not
changed. The new path uses the existing ordinary absence and mixed special
payment hypotheses; it does not imply a new EKHO service-base rule. It is
limited to exact disjoint ordinary insurance owners in 2006–2019, with
regular wages independently passing the minimum and historical paid-window
ceiling screens. Preserve the annual service statement and separate the
paid-day divisor and ceiling. Exact absences require the existing scoped
confirmation, with recognition-preserving and unidentified evidence scoped
separately when applicable. No document-heading requirement, no post-2019
floor extension, no inferred separate EKHO coverage. See PREPARATION-
ARCHITECTURE and Phase 306 tests. The Phase 301 compatibility matrix and
its original four pension checkpoints are unchanged.

## Phase 307 — annual versus ordinary owner ceiling (D/U unchanged)

For 2026 award development, the Phase 301 five remaining owner-ceiling
conflicts are in 2011–2012. In each, the first ordinary wage matches its
insurance owner's calendar interval exactly. The annual sum of ordinary
wages, mandates where present, and ORIGINAL EKHO bases fits the reduced
annual cap, but the first wage exceeds even its unreduced calendar reference.

| Matrix key | First wage | First owner calendar / earning days | Reduced owner reference | Combined original bases | Annual reference |
| --- | ---: | --- | ---: | ---: | ---: |
| 2011/wage/3600000/0 | 3600000 | 120 / 115 | 2415000 | 7400000 | 7560000 |
| 2011/cap/annual/-1 | 3759999 | 120 / 115 | 2415000 | 7559999 | 7560000 |
| 2011/cap/annual/0 | 3760000 | 120 / 115 | 2415000 | 7560000 | 7560000 |
| 2012/cap/annual/-1 | 4368599 | 182 / 177 | 3840900 | 7768599 | 7768600 |
| 2012/cap/annual/0 | 4368600 | 182 / 177 | 3840900 | 7768600 | 7768600 |

Unreduced first-owner references are 2520000 and 3949400 HUF. Thus this
is not merely an uncertainty about whether to exclude absence days. The
first wage retains 120000 / 180000 HUF reported pension contribution from
the original 1200000 / 1800000 HUF wage control: these mutated records
are not independently corroborated payroll examples. Five new regression
cases also try a hypothetical ordinary 10% of the increased wage or 10%
of the reduced owner cap. Neither synthetic contribution replacement
alone establishes a valid full-gross composed preparation. Do not alter
the frozen Phase 301 inputs or infer an eligible base by dividing the paid
contribution by a rate.

See CONCURRENT-CONTRIBUTIONS Phase 307 for the sampled Tbj §§24,31,
implementing decree §§4/A,7/A and the original-base relationship-specific
EKHO rate rule under EKHO Act §4(2). NAV contemporary instructions confirm
proportional payroll caps, not registry field mapping or arbitrary pooling
between successive owners. Preserve both the individual conservative
screens and shared annual screen. No new statutory formula or provenance
requirement. Owner-specific allocation, payment timing, refunds and
independent award validation remain open. Consider removing unsupported
legacy acceptance in a later separately tested change rather than
redistributing actual reported wages or retaining them solely for parity.

## Phase 308 — modern ordinary floor evidence

See [PROPORTIONAL-SERVICE Phase 308](PROPORTIONAL-SERVICE.md#phase-308--modern-contribution-floor-evidence-reassessment). Tbj §23(3) strengthens the ordinary employee adjusted-base interpretation, and 2008/2108 reporting instructions distinguish the employer-funded difference. Tbj §38(1) separately governs EKHO contribution fulfilment; no verified mixed §39 numerator or PDF field mapping follows. The twelve remaining 2020–2021 low-wage audit variations cannot reach ordinary full service even under the maximum hypothetical monthly floor adjustment. These are unchanged synthetic probes, not corroborated payroll histories. Do not use the annual aggregate as a monthly base, count an adjustment twice, or relax the full-service guard to reproduce legacy results. Next investigate month-resolved ordinary floor composition independently of EKHO service pooling. No runtime, rate or release change.

## Phase 310 — monthly ordinary floor in EKHO composition

Reuse the Phase 309 monthly ordinary partition for 2020–2026 EKHO and
other special-payment compositions where one fully recognised ordinary
owner's adjusted ordinary base alone reaches its full-period minimum.
No inference of EKHO proportional-service numerator, contribution-floor
exemption or actual monthly settlement. The special bases and pension
conversion are unchanged, the floor adjustment is separate from original
source cells, and the annual scope is required alongside the existing
family scopes. A below-minimum ordinary adjusted base remains outside this
extension, even if an EKHO amount would reach the minimum. Annual aggregate
low-wage legacy probes still require their own resolution. See
PROPORTIONAL-SERVICE Phase 310 and the synthetic mixed monthly tests.

## Phase 311 — withhold unsupported legacy-only estimates

For the 2026 award preview, the 2011–2021 legacy adapter now requires an
independently available composed annual proposal with matching monetary
and day fields. The existing capped mixed representation may explicitly
carry the identical ceiling-day union. This enforces the previously
established conservative preparation screens, not a new statutory
minimum, deduction or cap rule. See LEGACY-RETIREMENT Phase 311.
The 49 low-ordinary-wage and five owner-window excess observations from
Phase 301 no longer reach calculation through legacy confirmation. The
24 otherwise legacy-only corroborated Phase 305 sensitivity cases are
also withheld; the scoped ordinary-bonus full-service example remains
available. No change to source records, earnings conversion, rates,
recognition totals, document-neutral estimation policy or composed
proposals. Tny §39/Vhr §56 EKHO numerator, historical settlement and
registry field semantics remain unresolved. Do not equate withholding
with invalidity. The next phase should retire the redundant adapter and
its obsolete acceptance contract after final caller and regression audit.

## Phase 312 — composed preparation only

The legacy EKHO preparation adapter and its year-only/legacy confirmation
routes are retired. For the 2026 award preview, use `composedEkhoPreparation`
or `composedMixedRegimePreparation` with all issued record-scoped assumptions.
The Phase 311 observations and original four pension checkpoints are frozen
regression evidence; the remaining low-wage and ceiling-discrepant probes
are withheld, not adjudicated invalid. The composed `ekho-scenario` status
and pension engine deduction markers remain. No change to historical
conversion, netting, contribution floor, service rules or PDF field evidence.
The Tny §39/Vhr §56 EKHO numerator, authentic field semantics and independent
award validation remain unresolved. Private scoped comparison is available;
private MÁK form export and public release restrictions remain unchanged.
