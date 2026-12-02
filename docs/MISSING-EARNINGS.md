# Missing service records and earnings evidence — phase 104

Scope: domestic 2026 old-age awards; record-based preview only. Research checked 2026-11-27 against the [Tny consolidated checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), §§22(4), (5), (10), 38(1)(d), 41, 43(1)–(3), 96/B, and [MÁK amount guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa). No new historical rates or amendment-chain finding. The complete effective-date audit remains open.

## Different kinds of missing information

- A missing service period in a reconciliation decision is not evidence that the period never existed. Military/civilian service is expressly recognised by Tny §38(1)(d); full-time higher education before 1998 is addressed by §41. Calendar dates already credited through another relationship cannot be counted twice (§43(1)). [MÁK reconciliation guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-adategyeztetesi-eljaras) and [service guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugellatasra-jogosito-szolgalati-ido) explain the evidence procedure. Preserve the authoritative service statement; do not infer missing military or study days from gaps.
- Recognised employment days without reported earnings establish neither zero wages nor the wage amount. Tny §43(3) permits contemporary payroll/accounting records and other contemporary documentary evidence for unregistered earnings. A dissolved employer does not establish that all documentary evidence is irrecoverable. Do not infer wrongdoing, reconstruct wages from unrelated averages, or equate recognised insurance with earnings days.
- Tny §22(4) uses actual eligible earnings if the half-coverage criterion is met. §22(5) provides earlier earnings and then minimum-wage supplementation for insufficient coverage, not an unconditional replacement for each missing earnings year. §22(10) links divisor to the relevant earning days. If earnings genuinely cannot be established, consider a separately disclosed known-earnings-only estimate conditional on the half-coverage test; an absent PDF row alone is not proof of exhausted evidence. No such new fallback is enabled by this phase.

## Diagnostic additions

`--blocked-years` now reports `preparedRowsMeetHalfCoverage` (boolean or null if service/structural information is not reconciled). It tests only the rows already prepared, not the completeness or accuracy of the entire history. No final amount is calculated when other blockers remain. `insuranceCalendarCoverage` reports whether the union of earnings row intervals covers none, part or all of each insurance row's calendar-year slice. This is purely calendar evidence; a covered day is not necessarily a qualifying earning day. `earningsIntervalRelations` gives pairwise calendar relations, row order as shown, with the subject in the outer array. `earningsDailyAggregateWithinLimit` is a descriptive per-row sum of reported gross/base fields versus the general daily ceiling (null when unavailable); mixed columns may not be additive and this does not prove legally capped amounts or applicable cap days. Phase 212 returns null for pre-1997 JENYI/JEL rows with positive base and remuneration/exempt fields together; `legacyReportingChecks` separately describes the two groups (see ORDINARY-INSURED-INCOME). Never use these diagnostics to override a preparation rule. No monetary values, exact dates, actual day counts, identifiers or raw labels added. The default probe remains unchanged. UI distinguishes missing employment wages from a statutory zero-income period and describes the evidence and supplementation rules.

Next research: exact insurance-table wording for unresolved cross-year benefit records, complete calendar coverage of sequential JENYI/JEL periods, and overlapping benefit/wage/contractual records. For truly unprovable wages investigate a disclosed optional known-earnings-only calculation, not automatic zero pay. Authentic outcomes and independent official validation pending. No calculation, parser classification, rate or release gate changes.

## Phase 105 — explicit known-earnings-only development scenario

Rechecked [Tny §§22(4)–(5), (10)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), consolidated 2026-09-27 text, and [MÁK amount guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa) on 2026-11-27. The half-coverage rule supports calculation without statutory earnings supplementation when sufficient qualifying earnings are available; it does not establish that missing actual wages may simply be omitted in a pension award. Evidence procedure remains applicable. No new statutory rule or independent verification of authority treatment of irrecoverable actual wages is claimed.

The default automatic PDF preparation is unchanged. For domestic 2026 award development only, explicitly confirmed whole missing-earnings years 1988–1996 can be tested using `prepareSimplifiedPdf(review, confirmedMissingEarningsYears)` / `estimateSimplifiedPdf(review, confirmedMissingEarningsYears)`. Require no earnings source rows whatsoever, fully recognised nonoverlapping ordinary employee insurance, a reconciled service statement without structural errors, no conditional benefit/special hints or other annual issues (apart from document boundary, missing earnings and no earnings row). Clip cross-year insurance intervals to each selected calendar year. Selection does not resolve partial earnings records or other regimes. The scenario retains recognised service and does not add either a synthetic zero-earnings row or divisor days for the missing data. The existing half-coverage and all other blockers still apply. The scenario is neither a lower bound nor a complete statutory estimate, and may give a higher or lower amount. No detailed comparison is offered. The UI offers per-year explicit confirmation and a return to the unmodified automatic test; no data is saved or sent. Probe output still describes the default automatic path, not the ephemeral UI scenario.

Tests use independently invented historical periods, checking cross-year clipping, unchanged service/earnings inputs, default rejection, per-year confirmation, no bypass for other unresolved rows, partial recognition, special regimes, structural failure, or insufficient coverage. No authentic final amount validation; no parser, engine, rate, or public release-gate change.

## Phase 126 — Missing conditional benefit amounts

Research checked 2026-11-27 for the domestic 2026 award preview. The
[Tny text effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
provides several distinct routes, not a single missing-value default:

- §43(3): unregistered earnings may be proved by contemporary documentary
  evidence, including certificates based on employer or successor records,
  payment/accounting vouchers and tax documents. Service-time proof under
  §43(2) is not automatically proof of the amount.
- §§96/B(4),(6),(8),100(2): reconciliation may involve evidence gathering,
  tax-authority proceedings and examination of contemporary records held by
  reporting bodies or record custodians; inspection is mandatory where the
  conditions in §100(2) are met. The closing decision records corrections or
  reasons for refusing requested corrections. §96/D allows reopening on its
  specified grounds. [MÁK reconciliation guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-adategyeztetesi-eljaras)
  identifies the relevant procedures. An award application during reconciliation
  moves the fact-finding to the award proceeding (§96/C(3)). No assurance that
  a historical benefit award or payment archive still exists.
- §22(4)–(5): only if overall qualifying earnings coverage is insufficient
  does the earlier-earnings, then minimum-wage supplementation rule apply.
  It is not a per-record replacement for lost unemployment or childcare
  benefits. The special favourable comparison under §22(2) remains distinct.
  [Vhr §16(1)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22)
  links the divisor to days of included earnings; do not turn an unknown
  amount into zero while adding its recognised days to the divisor.
- §80(1a)(b),(1c): later evidence can justify a favourable redetermination
  using the original award-date law; the arrears rule in (1c) is limited to
  six months before the new proceeding starts. This is a remedy, not a
  formula for the initial award or a guarantee of higher pension.

No specific statutory substitute or independently verified administrative
practice for permanently irrecoverable conditional benefit amounts was
identified. Do not equate missing PDF records with exhausted evidence or
legally established unfavourable inclusion. Retain the conditional estimate
and its warnings; no new numerical fallback or grouping is enabled. Earlier
2026 effective texts and authoritative benefit-specific practice remain open.

The local financial-coverage diagnostic now lists exact consecutive recognised
calendar intervals without positive reported bases, separated by absent row,
empty base and explicit zero base. Clip to the reviewed year, do not bridge
non-recognised gaps, and do not infer payment dates or amounts. These are
useful pointers for optional documentary clarification, not extra required
inputs. Only matched historical traces are included; mixed or blocked years
are not comprehensively listed. No network request, persistence, CLI export,
new personal data fixture, pension formula or release change. Synthetic tests
check the interval boundaries, coverage reconciliation, gaps and reason codes.

## Phase 213 — 8892 payment-only and absence evidence

Original ONYF `reporting/8892-felhasznaloi.pdf` (private verified archive,
PDF pp. 7–10, 13–16, especially §§2.3.1, 2.4.1, 2.5.1 and 3.1.6–12)
documents retrospective earnings reporting from 1988-01-01 through
1992-02-29. This is a reporting-format interval, not a universal statutory
contribution-ceiling boundary (company-member rules differ).

The manual explicitly permits application-quality code 99 for a fictitious
relationship recording wage-like payments after insurance terminated, e.g.
a payment in March 1988 relating to employment that ended in 1987. Only
income records are permitted for that code, not absence or sick-leave
records. It also permits absence records containing just a count and reason
rather than an exact date interval. The two forms are alternatives; do not
invent dates or assume that a missing date means no absence.

A payment record without matching calendar insurance is thus not necessarily
a corrupted record, nor evidence of additional recognised service or divisor
days. This does not establish modern registry mapping, eligibility of any
particular payment under Tny §22, or its proper allocation. See
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 213 for the
remaining reporting distinctions.

The amount-free blocked-year probe now reports
`earningsInsuranceCalendarCoverage`, the reverse of
`insuranceCalendarCoverage`: for each earnings row, the union of insurance
row intervals covers none, part or all of its calendar-year slice. This is
calendar coverage irrespective of relationship identity or recognised day
counts, not proof of insurance, paid days, payment eligibility, code 99 or
any specific cause of a gap. It never changes preparation or makes an
unmatched payment calculable. Synthetic tests cover adjacent intervals,
partial and absent coverage, cross-year clipping, partial recognition,
privacy and unchanged input. No independent authority result, calculation,
parser, default probe or release-gate change.

## Phase 214 — Payments after termination: contribution versus pension dates

Research checked 2026-11-29 for domestic 2026 awards. Primary-law checkpoints:

- Archived [1975. évi II. törvény / 89/1990 MT consolidation,
  1996-10-22–1996-12-31](https://njt.jog.gov.hu/jogszabaly/1975-2-00-00.45),
  T. §103/E(2)–(7), PDF p. 61, requires contributions on income distributed
  after termination of a company member's insurance. This is not a general
  employee rule for 1988–92; the after-tax profit exclusion in (4) matters.
  R. §97(2),(4), PDF p. 24, distinguishes annual bonus/distribution from
  regular earnings and uses earning days in the average.
- [Old Tbj §18(5)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00) and
  [195/1997 Korm. §4/A(2),(4)–(7)](https://njt.jog.gov.hu/jogszabaly/1997-195-20-22),
  final pre-repeal checkpoints, establish contribution liability and distinct
  attribution rules for arrears, payments after termination and during
  suspension. The §4/A amendment chain includes 259/2001 §1, 333/2008
  §8(2)(a), 334/2010 §2 and 378/2012 §8. Original 259/2001 §1 is not visible
  in the retrieved later consolidation. Exact intermediate intervals open;
  do not extend the final rule backwards to 1998 or 1988.
- [New Tbj, initial 2020-07-01 text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.1),
  §§24, 27(5), 29–31, distinguishes contributory post-termination payments,
  arrears and suspension. §30 attributes a qualifying payment to the last
  day of the original relationship for contribution purposes; §100(2)
  preserves old Tbj for income attributed to a pre-July 2020 period.
  §99 has a separate June/July transition. These are not blanket rules
  for the year of pension valorisation or notional PIT.

For the award calculation, [Tny §22(1),(4),(6),(9),(10), version effective
2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and
[Vhr §§15(2)–(3),(6),16(1), version effective
2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101) distinguish
eligible paid income, calendar-year netting/valorisation and insured earning
calendar days. Outside 2010–12, specified taxable bonus-like amounts
(including holiday redemption and qualifying severance not generating
insurance time) are added to the annualised regular tax base rather than
annualised themselves. In 2010–12 different annualisation and tax-base
supplement rules apply. Do not apply a contribution attribution fiction
as a pension-year rule without confirming the interaction with Tny §22.

A payment may therefore belong to the lifetime numerator without creating
new insured days. However, legal title/eligibility, original relationship,
actual payment date, contribution-attributed period, pension netting and
valorisation year, any applicable ceiling, and possible duplication are
independent questions. Code 99 reporting evidence does not settle them.
An unmatched row is not proof of code 99; modern mapping remains unverified.

An entire calendar year with positive eligible payments but no earning days
cannot simply be fed through Vhr §15(3)'s division by the annual earning-day
count. Do not use D=1, borrow another year's D, discard income, set notional
tax to zero, or move the payment to another year to avoid this issue.
Obtain an authoritative example or specific rule for the zero-day annual
case. Also verify historical employee treatment in 1988–92 and late payments
across award dates. Earlier 2026 award-version comparison remains open.

No new runtime calculation or mapping is enabled. Synthetic regressions
exercise unmatched regular/bonus earnings in the same year and a later year,
including explicit scenario selection, and zero-day annual netting rejection
(with and without a separate synthetic minimum-wage supplement). They
preserve existing fail-closed behaviour rather than adjudicating payments.
No independent authority calculation or public release approval.

## Phase 215 — Zero divisor days: historical exception and oracle probes

Checked 2026-11-29. The original [89/1990 MT R. §97(3)](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
excludes a bonus-only retirement-year fragment from the ordinary partial-year
calculation. [48/1992 Korm. §23](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
retains this exception and extends it to year-end profit distributions.
[39/1993 Korm. §18](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22) amends
§97 and its new (3) no longer contains that exception, as also confirmed in the
archived 1996-12-31 consolidation, p. 24. This is a historical award-rule
checkpoint, not a basis for calculating a 2026 award. Even the original
exception does not itself specify the alternative numerical tax treatment.

The [MÁK divisor-day guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-az-osztonapok-kiszamitasahoz-es-rogzitesehez)
explicitly permits zero divisor days when an entire calendar year has no
insurance, or certain full-year absences/benefits. The [calculator user guide,
p. 2](https://kalkulator.onyf.hu/resources/docs/nyugdijkalkulator-hasznalati-utmutato.pdf)
separates regular, irregular and exempt earnings from divisor days. Neither
provides a worked positive-earnings/zero-day annual tax example. The 2026
Vhr §15(3)(a)–(e) still has the division by earning days. No alternative
formula established. Do not infer a pension netting rule from the historical
exception or the official form accepting a zero day count alone.

Research-only synthetic probes use a long ordinary-earnings history with
7,305 divisor days and 40 completed service years; no real records. See
[ORACLE-TESTING](ORACLE-TESTING.md). The normal engine and oracle ledger
remain unchanged. A live result is supporting implementation evidence, not
an authoritative rule for these inputs or for historical award years.

## Phase 216 — Live zero-day form observations

The Phase 215 probes returned unchanged pension totals for a 1,200,000 HUF
bonus with zero days in either 2025 or 2026, while the 2026 regular-income
probe with zero days was rejected. See ORACLE-TESTING for the exact results
and screenshot-supported observation limits. These are 2026 award calculator
observations, not a primary-law interpretation of Vhr §15(3), and they do
not establish behaviour for older contribution or progressive-tax years.
The local controls match; the statutory engine continues to reject all
positive zero-day inputs. Do not silently drop an eligible payment to
match the external form, even in the simplified PDF preparation path.
The next useful restricted case is a verified post-termination payment in
an otherwise supported year with positive earning days; confirm its legal
income classification, payment-year attribution, ceiling allocation and
absence of duplication without adding days. A separate authoritative rule
or worked example is still needed for a genuinely zero-day year.

## Phase 217 — Same-year irregular payment with existing earning days

Checked 2026-11-29 for a domestic 2026 award: [Tny §22(1), (6), (9), (10),
2026-09-27 checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
and [Vhr §15(3)(a)–(f), 2026-07-01 checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101).
The existing engine already supports independently established eligible
irregular payments in annual rows with positive earning days. Outside
2010–12, the specified bonus-like components enter the annualised tax
base without annualising those components. The tax is prorated to the
actual earning days. Neither the payment nor the annual tax base creates
additional insured days. Not every late wage is an irregular payment.

The [released NAV 2508 instructions, p. 121](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Fnyomtatvanykitolto_programok_nav%2F2508%2F2508-kitoltesi-utmutato)
confirm the separate contribution treatment of arrears, retroactive pay
increases, post-termination payments and payments during suspension, citing
Tbj §§29–31. This is reporting guidance for 2025, not a pension-year rule.
It does not establish how the original contribution period or payment date
is projected into the pension PDF. The current [Tbj §27(5), §§29–32,
2026-10-01 checkpoint](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00)
likewise distinguishes liability, attribution and exclusions; do not
extrapolate that checkpoint to an unverified historical effective interval.

The local amount-free blocked-year probe now flags a narrow research shape:
`lateBonusSourceShape: isolated-later-bonus-shape-unverified`. Restrict it
to completed 2021–25 calendar years, after the 2020 contribution transition
and the historical ceiling period. Require one fully recognised employee
insurance interval, an exact ordinary wage row, and a second disjoint
employee bonus-only row later in that calendar year, all within the document
and award scope. Exclude other rows, special regimes, absences, invalid
fields and separate positive contribution bases. A paid contribution field
is not proof of distinctness. This is not a new calculation scenario:
calendar ordering is not proof of actual payment ordering, relationship
identity, eligible income, absence of duplicate/corrected reporting or
pension-year attribution. The historical zero-day and automatic preparation
guards remain unchanged. No new rates or effective-date assumptions.

Synthetic tests verify the diagnostic and exclusions, source immutability,
privacy and continued preparation refusal, plus the already supported
annual netting of a verified irregular payment with 181 earning days.
Independent amount or authentic source-mapping validation remains open.
Do not ask applicants to reconstruct payment dates or historical payroll.

## Phase 328 — final legacy compatibility inventory

Freeze 169 labelled, independently invented observations of the unchanged
`missingEarningsScenarioDays()` adapter. The fixture
`tests/fixtures/phase-328-missing-earnings-observations.json` records proposal
and source-scope validity, annual issues, automatic/year/scoped acceptance,
selected-year service days, career blockers, both modes and private helper
outcomes. SHA-256 digests freeze the exact prepared pension input and full
annual calculation arrays without repeating identical known-earnings rows.
These are local software observations, not authority award evidence. Do not
regenerate them from the migrated implementation.

Of 70 legacy annual proposals, retain 55: 51 complete careers calculate;
three are separately blocked by unresolved years (one unselected year, the
spill into 1997, another unresolved earnings year), and one by insufficient
coverage. Close 15 defective acceptances: eight nonpositive, fractional or
unsafe page/serial numbers, one duplicate insurance reference on disjoint
intervals, two contradictory cooperative subtypes, two negative workday
counts (one fractional), and two impossible calendar dates normalised by
`Date.parse`. These synthetic malformed records exercise the preparation
boundary, not evidence that the PDF parser emits them. Keep the 99
non-proposals out of this adapter. A positive regular wage row can still
independently qualify for ordinary automatic preparation. An absent row is
not a present null/zero monetary row, partial earnings, or excluded benefit.
Do not create a completed empty monetary ledger or a synthetic zero row.

The 1988–96 interval is an implementation boundary, not a legal restriction.
Retain full recognition, disjoint insurance, exact source record identity,
strict calendar dates and absence of conflicting regime evidence. One
cross-year insurance reference needs independent year-specific scopes even
with identical source references. The original 1994-04-15 to 1995-02-10
interval contributes 261 and 41 recognised days; service remains 7,607 days
and divisor 7,305 days. Both comparison modes yield 274,490 HUF.
`estimateSimplifiedPdf` alone offers no detailed calculation;
`estimatePdfComparison` returns an identical conditional calculation when
no other refinement applies. An interval from 1993-12-31 to 1995-01-01
has slices 1/365/1; all three approvals are required. The pension is
284,845 HUF with 7,672 service days and the same divisor. Pre-1988 days
stay in authority service but are not added to the 1988 slice. Reconciled
concurrency elsewhere is permitted, but own-year insurance overlap is not
resolved by this assumption.

The local half-coverage screen uses the ceiling of half the smaller of the
award-to-1988 calendar span and recognised service. With 2,922 known and
2,921/2,922/2,923 missing days, required days are 2,922/2,922/2,923: first
two calculate 308,495 HUF, the third remains blocked. The private MÁK
form helper separately requires at least half the entire award-to-1988
calendar span and refuses all three; no supplementation is invented. This
preserves software screening, not verified legal treatment of missing wages.

The old scoped `missing-earnings` confirmation works in preparation but
not in the private helpers. Year-only approval works for the missing-only
career; legacy years can accompany certain already migrated scopes.
Migration must require exact issued insurance-only scopes in preparation,
UI and both private helpers, reject partial/forged/other-review and unused
or duplicate private-helper approvals, retain independent approvals and
private export restrictions, and remove year-only compatibility without
implicitly minting consent. Keep unknown earnings explicitly unresolved
in the conditional research trace, not zero or legally excluded. No runtime,
legal-evidence, independent award validation or release-gate change.

## Phase 329 — scoped incomplete-evidence preparation

`composedMissingEarningsPreparation` replaces the final conditional legacy
adapter. The proposal and selected annual preparation carry explicit
`{status:'incomplete', earnings:'unknown', additionalDivisorDays:0}` evidence,
with a separate recognised-day count; there is no earnings row or monetary
ledger. Use the exact `composed-missing-earnings` scope for each year, with
all and only its insurance source references. Identical references spanning
multiple years require distinct year-specific confirmations. Retain the
1988–96 implementation window, independent recognition/day geometry and
career-wide disjoint-service screen. Require strictly valid calendar dates,
positive safe table-local source references without duplicates, no conflicting
cooperative subtype, and no nonzero ten-hour-workday metadata.

Replay the unchanged Phase 328 fixture: retain all 55 supported annual
proposals (51 complete careers), reject all 15 defective acceptances, and
retain the 99 non-proposals and the independent automatic ordinary wage route.
All supported prepared-input and annual-calculation digests, service measures,
both modes, blockers and conditional private export outcomes match. The local
half-coverage and stricter private form-coverage screens are unchanged.
Neither the legacy assumption ID, year arrays, old year properties nor forged,
partial or other-review scopes authorize the new component. Individual UI
consent, grouped feasibility and explicit grouped acceptance use the same
scopes; invalid proposals are not offered. Private comparison and MÁK export
require exact issued scopes and reject unused or duplicate tokens; they do
not create new confirmations from year lists. Existing representability and
other-family restrictions remain. The local CLI no longer accepts year-only
confirmation. No new legal evidence or independent award validation, no
invented wages, and no public release gate change.
