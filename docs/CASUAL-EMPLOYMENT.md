# Casual employment / simplified employment (phase 100)

Scope: historical income through 2026 for the 2026 award preview. Research references only; no automatic estimate. Evidence D, not independent final-amount validation. Do not equate paid remuneration, employer levy/stamp, pension benefit base, recognised days and earnings divisor days.

## Historical regimes

- [1997 LXXIV](https://njt.jog.gov.hu/jogszabaly/1997-74-00-00), §§3, 8(4)–(5), 10, 12(1) and annex: AM könyv stamps establish a daily benefit base and qualifying service. Effective **1997-09-01**, repealed 2010-04-01. The [MÁK earnings guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez), pp. 2–4 (page images inspected 2026-11-27), labels the first schedule January 1997: do not extend the act before its effective date. It lists changes in 1998, 1999, 2000, 2001, September 2002, September 2005 and April 2007. Historical wage-band and stamp mapping requires further effective-text audit; especially the distinct registered-unemployed schedule through December 2005 (2005 LXXI, transitional repeal). Do not calculate from annual aggregate remuneration. The final ordinary annex maps stamps 400/700/900/1100 to daily bases 2700/3600/4500/5400 HUF. Its amendment is identified as 2006 CXXI §33(4) in the consolidated act; April 2007 start corroborated by the guide, original amending effective-date text not fully recovered. The research helper is limited to this final schedule (2007-04-01 to 2010-03-31).
- [2009 CLII](https://njt.jog.gov.hu/jogszabaly/2009-152-00-00), §11(1)–(3): 2010-04-01 to 2010-07-31 special EFO income itself is the pension base; not a fixed daily base. Some employments under that act remained ordinarily insured. Neither daily helper supports this interval.
- [2010 LXXV](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.1), §§8,10,16: from 2010-08-01, qualifying domestic flat-levy EFO gives pension rights without ordinary Tbj insurance; foreign-insurance exceptions under §§8(5),10(3) acquire no Hungarian pension rights through that EFO. Original daily levies 500 and 1000 correspond to 1370 and 2740 HUF bases. [Later historical text](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.14) and MÁK guide corroborate fixed-base regime through 2022-06-30; later higher levies (e.g. film extras) may also correspond to 2740, but the helper accepts only exact 500/1000 for the confirmed legacy regime. Full amendment audit pending.
- [197/2022 Korm. rendelet](https://njt.jog.gov.hu/jogszabaly/2022-197-20-22.1), §§10–12,27: July 2022 introduction, linked to relationships arising from July, 1.4% of monthly minimum for seasonal, 2.8% for casual/film; nearest 100 HUF per day. Subsequently incorporated into Efo §10(2) ([historical text](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.26), [2023 LIX](https://njt.jog.gov.hu/jogszabaly/2023-59-00-00.0)). Cross-introduction relationships are refused by percentage helper. Existing `minimumWage` table reused. MÁK daily values corroborate July 2022 through December 2023.
- [2024 LXXIV](https://njt.jog.gov.hu/jogszabaly/2024-74-00-00.0), Efo §§10(2),21(1): for relationships arising **after 2025-02-01** (i.e. February 2 onward), seasonal 2.1%, casual 4.2%, film stays 2.8%. See NAV [January 2025](https://nav.gov.hu/print/ado/egyebkot/Az_egyszerusitett_foglalkoztatast_erinto_2025._januar_1-jei_valtozasok) and [February 2025](https://nav.gov.hu/ado/egyebkot/Valtozasok_februartol_az_egyszerusitett_foglalkoztatasban). Do not choose the tier from work date alone. July 2025 annual limits changed, but are not reconstructed here.
- [2025 X](https://njt.jog.gov.hu/jogszabaly/2025-10-00-00.0), Efo §§8(2),10(2),22: 2026 work dates; seasonal 2.1%, confirmed additional agricultural tier 3.15%, casual 4.2%, film 8.4%. [NAV 2026](https://nav.gov.hu/ado/egyebkot/Az_egyszerusitett_foglalkoztatas_2026-os_valtozasai) corroborates 6800/10200/13600/27100 HUF. Additional 90 agricultural days beyond 120 are not inferred from PDF counts; explicit classification is a precondition. Reject 2027 dates.

## Service, divisor and netting

Efo §10(1) distinguishes pension rights from Tbj insurance. Tny §39(1)–(2) (2026-09-27 text: https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) enumerates insured categories and specified special regimes; ordinary flat-levy EFO is not an enumerated category. This argues against applying ordinary low-pay proportional service mechanically. Do not yet infer amount-service days for AM/EFO, validate eligibility, or derive divisor days from an aggregate base. Tny §§22(10),43 require independently established qualifying earning days and no duplicate service; concurrent ordinary work and incomplete recognition require separate treatment. MÁK includes AM/EFO in its qualifying service guidance (https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/oregsegi-nyugdij/nok-kedvezmenyes-oregsegi-nyugdija). MÁK earnings guide uses the statutory daily bases as earnings, not the levy or actual pay, except the four-month 2010 regime. Actual EFO contribution exemption (Efo §8(3)) is not proof of pension-specific notional netting under Tny §22(6)/Vhr §15; research separately. Historical ceiling interaction also unresolved.

## Implementation and tests

`casual-employment-reference.ts` exposes three diagnostic lookups: `amStampBaseReference`, `fixedEfoBaseReference`, `efoDailyBaseReference`. They require confirmed qualifying regime and daily inputs; cannot establish entitlement, legal limits, source semantics, netting or service. Percentage helper uses work date and relationship inception, monthly minimum, integer basis points and rounds once to 100 HUF per day. No aggregation of annual PDF amounts, no new minimum-wage rates, no automatic inference of stamps/levies or additional days. Earlier AM schedules and 2010 transitional period remain unsupported. Synthetic tests cover both sides of known transitions, official published daily reference amounts, malformed and future dates. No final pension oracle observation.

`casual-employment` coarse category and `casualEmploymentEvidence` separate lexical signal in either table, including ambiguous page continuations; explicit AM/EFO/seasonal/film labels are review evidence, not proof of subtype or field meaning. The `casual-employment-unresolved` issue blocks both automatic modes, incomplete transfers and manual override within an active PDF review; original monetary cells and recognised service are preserved. No new raw text stored or user questionnaire. Authentic labels/fields, early AM original tables, all amendments and transitional exceptions, actual benefit base vs earnings, amount-service, divisor, historical ceilings, notional netting and independent final amounts remain unresolved. No release-gate change.

## Phase 223: restricted concurrent ordinary-wage scenario

The 2017, 2021 and January–June 2022 earnings shapes in private authentic PDF trials support a narrow conditional preparation path. The historical Efo §10(2) texts effective 2017-01-01 ([.15](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.15)), 2017-11-24 ([.16](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.16)), 2021-01-01 ([.21](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.21)), 2021-01-22 ([.22](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.22)) and 2022-01-01 ([.23](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.23)) establish daily pension bases of 1370 and 2740 HUF. The latter applies to levies of at least 1000 HUF. Stop at 2022-06-30; the July transition is excluded. Efo §§8(3),10(1),(3) distinguish this from ordinary employee contributions and insurance, and exclude qualifying foreign-insurance cases. MÁK's [individual account guide](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/tarsadalombiztositasi-egyeni-szamla) corroborates the 10% theoretical pension contribution, not an actual deduction. Matching PDF base and theoretical contribution is corroboration, not proof of source semantics, payment identity or eligibility.

For the 2026 award preview only, `concurrentEfoScenario` requires explicit acceptance, one full recognised ordinary employment year and one matching complete wage row, ordinary wage at least the annual minimum, and only separate nonoverlapping exact-category EFO rows wholly inside it, with no absences or other income regimes. Each base must match an inclusive interval times one of the statutory fixed daily bases, with a matching 10% contribution figure and no additional income cells. Add the reported EFO base to ordinary regular earnings, retain the ordinary bonus, and count the ordinary year's divisor days only once. No EFO-only days, service-time reduction or additions, levy/subtype inference, actual pay reconstruction or duplicate correction inference. Tny §43(1) forbids counting service intervals twice; the earning-day count is already covered by ordinary earnings (Tny §22(10), Vhr §16(1)). Tny §22(6) and Vhr §15 govern pension netting; Efo §8(3) does not by itself establish the specific notional deduction on the fixed pension base. The simplified estimate uses its existing annual standard taxable-income deduction as an **explicit approximation**, not a legally established EFO rate. The detailed estimate explicitly retains this fallback; no 10% or zero-rate special netting is asserted. No official form export. 2020 mixed benefits/ordinary/EFO, EFO-only periods, July 2022 onward and other years remain withheld. No release gate changes or independent final-pension validation. Synthetic tests cover matching bases, transition, ambiguity, duplicate, absence and low-wage guards. Local private trials reduce the unresolved count in the second new sample from four to one when all conditional scenarios are accepted; the first sample remains at eleven. No private amounts or dates stored in fixtures.

Phase 225 factors the fixed interval amount comparison through
`fixedEfoIntervalBaseCandidates`, using the existing daily reference. This
only supplies possible amounts, not legal eligibility or netting. The original
conditional preparation window remains unchanged pending the dated rule audit
and component migration in [PREPARATION-ARCHITECTURE](PREPARATION-ARCHITECTURE.md).

## Phase 236 — composed EFO, uncapped ordinary employment

For the 2026 award preview, the new `efoMonetaryComponent` recognises a
reported positive statutory EFO base and matching theoretical 10% contribution
in a separate, exact-category row with no other positive monetary fields.
The date-reference check reuses fixed daily bases (2010-08-01–2022-06-30)
and the existing percentage helper (2022-07-01–2026-12-31). Rechecked Efo
§10(2) in historical versions [.1](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.1),
[.11](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.11), [.15](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.15),
[.26](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.26), [.28](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.28),
and [.30](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.30); effective intervals and
amendments as above. Sum the individually rounded daily bases, including
minimum-wage changes. For rows starting after 2025-02-01 consider either
inception regime where possible; a matching total establishes neither
inception nor subtype. Rows crossing July 2022 and the additional 2026
agricultural tier without independent eligibility remain unsupported. The
percentage candidates assume a qualifying relationship in the new regime;
there is no inference of employer levy, statutory limits or actual wages.

The 2026-09-27 Tny §22(6)(a) requires a deduction calculated from historical
statutory contribution rates, not actual withholding, followed by notional
income tax in §22(6)(b). Vhr §15 (2026-07-01 consolidation
[.101](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)) governs this
netting. Efo §§8(3),9,10(1) establish actual flat-levy treatment, actual PIT
rules and pension eligibility without ordinary Tbj insurance, not an explicit
pension-specific deduction rate. MÁK individual-account guidance describes
the contribution as theoretical. Neither a zero deduction nor a 10% nor a
standard wage deduction is established as the exact EFO-specific legal rule.
Keep the existing standard annual netting fallback explicitly provisional in
both modes. Incomplete legal verification is a developer responsibility,
separate from missing PDF evidence; neither is cured by a user confirmation.
No legal evidence promotion or public approval.

`composedEfoPreparation` consumes independently prepared, disjoint ordinary
relationships in the uncapped 2013-01-01–2026-12-31 income regime. No individual
sample-year gate. Exact ordinary wage/insurance matches, full amount service,
shared-month minimum guard and sufficient relationship-local floor evidence
are required. EFO intervals must be disjoint and wholly inside a matched
ordinary period, away from all absence envelopes; count-only absence ownership
must not make an EFO date ambiguous. Each source monetary cell participates
once in a combined ledger: base as regular earnings, theoretical contribution
as corroboration, no additional divisor/service days. Annual notional tax is
applied once. No new ordinary floor or low-pay service inference. EFO fallback
and ordinary monthly no-uplift are separately scoped assumptions; all required
scopes must be accepted. Legacy year-based scenarios remain unchanged for
compatibility. UI and coverage audit prefer the migrated path. Historical
2010–2012 capped interaction, AM stamps, April–July 2010 transitional regime,
EFO outside ordinary earning days or EFO-only service, overlapping EFO records,
benefits and other income categories still require independent legal/day rules.
Synthetic complete careers across 2013–2026, boundary amounts, separate
confirmations, malformed/overlapping rows, reordered records and legacy amount
parity are tested. No independent official pension amount or release change.

## Phase 237 — independently recognised EFO days (conditional)

For the 2026 award preview, extend the uncapped 2013–2026 composition to
EFO-only years and EFO periods between ordinary jobs. The dated monetary
references and theoretical-contribution corroboration are unchanged.
[Efo §10(1)–(3)](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00)
confers pension rights without ordinary insured status; the original and
historical versions linked above establish this distinction. Tny §39(1)–(2)
(2026-09-27 text) does not enumerate qualifying flat-levy EFO; retain the
already recognised days for pension amount service, without applying the
ordinary minimum-wage ratio. Tny §43(1) permits the same service interval
only once. Vhr §12(1)(a) explicitly includes EFO for the women's preferential
eligibility period, which is not itself a divisor rule.

Tny §22(10) and [Vhr §16(1)–(3)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
use the wording of insured earning days; the Efo §10 entitlement supports
including the separately recognised earning days by interpretation, but
neither provision explicitly sets out that EFO-only divisor case. The MÁK
[earnings guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez)
pp. 3–4 treats the daily base as annual earnings; its separate
[divisor guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-az-osztonapok-kiszamitasahoz-es-rogzitesehez)
pp. 1–2 describes ordinary insured days and gives no EFO-only example.
Both guides inspected 2026-11-30. Do not claim that they establish the
standalone EFO denominator. Keep this as an explicit provisional
interpretation (U), not a newly verified statutory rule or applicant fact.

`composedEfoPreparation` accepts independent days only with an exact
same-date, fully recognised EFO relationship row in the first table, wholly
disjoint from ordinary employment and other relationship rows; all source
records must reconcile with the authoritative service statement. No new
service days are created from earnings, no second addition to the statement,
and no EFO minimum-wage proportional reduction. A nonoverlapping EFO earning
row may still be covered by ordinary paid days under Phase 236; it then adds
no divisor days. Multiple disjoint rows may coexist with both patterns.
Reject missing, partial, extra or overlapping recognition, ambiguous absence
ownership or EFO crossing an ordinary boundary. Generic EFO-only earnings
without separate recognised service evidence remain unavailable. No claim
that the paired source shape has been observed in a private PDF.

The new `composed-efo-independent-days` scope contains the matched first-
and second-table references; it is required in addition to the existing
EFO netting and any ordinary no-monthly-uplift scopes. The annual preparer,
local UI and coverage audit consume the same scope requirements. Both modes
retain the existing provisional EFO annual netting fallback. No new 2010–12
cap treatment, EFO subtype/eligibility inference, official form export,
independent pension result or release approval. Synthetic end-to-end tests
cover both new patterns in every year 2013–2026, mixed covered/independent
EFO, source accounting, missing confirmations and contradictory evidence.

## Phase 238: historical ceiling composition, August 2010–December 2012

For the 2026 award preview, extend the same composed EFO path to the fixed
flat-levy regime from 2010-08-01 through 2012-12-31. The original
[Efo text effective 2010-08-01](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.1),
[2011-12-31 text](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.5) and
[2012-03-01 text](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.7),
§§8(3),10(1)–(3), distinguish the qualifying flat levy, absence of ordinary
employee pension contribution liability, non-insured status and pension
entitlement based on the fixed daily amount. Exceptions for foreign
insurance and invalid use of the flat levy are not reconstructed. The
ordinary Tbj §24(2)–(3) annual ceiling and §31(2) shared limit refer to
ordinary contribution-liable earnings in insured relationships and specified
benefits. Historical snapshots inspected include
[2010-12-23](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.47),
[2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.48),
[2011-07-27](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.52),
[2012-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.58) and
[2012-11-30](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.64).
These provisions support separating qualifying EFO from ordinary contribution
ceiling capacity; the complete effective-text amendment audit and explicit
2026 pension-calculation ceiling treatment of mixed EFO earnings are not
established. Treat that pension interpretation and the ordinary shared cap
allocation as provisional, not verified legal deductions or missing facts
an applicant can supply. Tny §22(6),(10), Vhr §§15–16 and the separate
netting and independent-day uncertainties above remain applicable.

Reuse `prepareOrdinaryRelationship` with deferred annual cap and
`ordinaryDailyCeiling` for all disjoint ordinary components. Require positive
reported ordinary pension contribution as corroboration, as in the other
historical ordinary path. The ordinary pool contains regular wages and
bonuses, with non-contributory ordinary days excluded. Neither EFO money
nor independent EFO days consume/increase that pool. Refuse ordinary excess
rather than clip or invent allocation; allow equality. EFO-only rows have
zero ordinary ceiling days and zero ordinary ceiling capacity, not zero
pension earnings. The existing EFO reference rejects dates before August
2010 and crossing rows; the April–July 2010 regime remains unsupported.
Source ownership, ledger, minimum-wage service, exact independent EFO
recognition and overlap guards remain unchanged.

Require the additional `composed-efo-historical-ceiling` record-scoped
confirmation, distinct from netting and independent-day confirmation. The
prepared annual row keeps the entire combined gross, `capAlreadyApplied`,
ordinary `capDays` and `assumedEfoOutsideCap` (the EFO subset of regular
gross). `netEarnings` validates that marker only for 2010–2012, requires
explicit ordinary cap days, rejects other special income markers and checks
ordinary gross against its ceiling without clipping the EFO subset. Zero
cap days are admitted only for EFO-only rows. The annual standard deduction
and annual tax still apply to the entire gross as a provisional netting
fallback, not as evidence of actual EFO deductions. Both estimation modes
share this explicit research input; no official form transfer. Synthetic
end-to-end tests across 2010–2012 cover concurrent, independent and EFO-only
patterns, cap equality/excess, count-only/dated absence parity, missing
confirmations, the August transition, invalid engine inputs and local UI.
No independent official pension amount, evidence-status promotion or public
release approval. Both private anonymised PDF coverage audits unchanged.

## Phase 239 — April–July 2010 is a distinct, unresolved regime

The 2010-04-01 effective text of [2009 CLII](https://njt.jog.gov.hu/jogszabaly/2009-152-00-00)
was checked again, particularly §§1–2,7–11,14–15. Section 7(1) retains
ordinary Szja/Tbj treatment, including casual work and employment by
qualifying public-benefit organisations. Section 7(2) instead covers
specified seasonal work and qualifying household contracts (at most 31
contract days and at most ten worked days in the month). Under §§8(1)–(2),
10(1),11(1)–(2), the special levy is 30% of paid net wages, with no ordinary
employee contribution, and the pension benefit base is the paid net wage
itself. The foreign-insurance exception in §§8(3),11(3) does not confer
Hungarian pension rights. The employer levy and its distribution under §14
are not employee pension deductions. Section 9's optional agricultural
advance is not a benefit-base formula. Section 11 does not set out a daily
fixed amount for this period. Actual net pay is not interchangeable with
ordinary gross earnings or pension-specific net earnings.

[2010 LXXV §§16,23–24](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.1)
repeals the former regime from August 1 with transitional provisions;
the NJT repeal note also identifies 2010 XC §132(4), retaining the old
household-employment contribution treatment through August 14 for existing
contracts. This is a separate exception, not evidence that the old benefit
base applies to all August EFO. The [NAV 1053 instructions](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2010%2F1053%2F1053)
corroborate the ordinary wage-tax branch. No complete amendment audit or
modern registry mapping has been established.

For the 2026 award preview, the generic PDF casual-employment category
and date alone cannot establish which §7 branch applies. A positive wage
or contribution-base cell, even matching a later daily reference, cannot
prove that it represents the §11 benefit base, or whether the ordinary
ceiling/service rules apply. No verified source example establishes the
necessary distinction. Do not invent a 10% theoretical contribution for
this period, gross up net wages, or apply the August schedule retroactively.
No new calculation fallback is introduced; both estimates remain unavailable
for unresolved rows, even with other EFO confirmations. This is a missing
source-classification problem as well as an outstanding pension-specific
netting/legal interpretation problem, not an applicant confirmation task.

`efoReferenceRegime` names calendar reference windows (not legal status);
`efoIntervalBaseCandidates` consumes this distinction and the amount-free
blocked-year probe reports it for casual source rows. It is not proof of
qualifying EFO for August or later either. Tests cover March/April and
July/August transitions, malformed intervals, July 2022 and the preview
boundary, and complete synthetic careers with otherwise plausible fixed-base
amounts in the earlier regime. Existing supported numerical results and
release gates remain unchanged. Defer this short regime until usable source
classification is available; prioritise the common EFO netting uncertainty
across the existing August 2010–2026 composition instead.

## Phase 240 — pension-specific EFO deductions: evidence and sensitivity

Scope: 2026 award preview, qualifying flat-levy EFO from August 2010 onward.
Rechecked [Tny §§4(1)(c),22(6)–(7)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
and [Vhr §15(1)–(5)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101).
The first deduction stage uses statutory contribution rates in force at
payment; the second uses calculated annual PIT, including historical
supergross rules and prescribed credits, not the actual withholding. Tny
§4(1)(c) includes unified TB for TB-liable income from July 2020 and the
pension contribution for pension-contribution-liable income. This lends
support to distinguishing contribution regimes but does not expressly
assign a pension-specific deduction to the EFO statutory benefit base.

The original [Efo §§8(3),9,10](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.1)
and [current text](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00)
exempt qualifying flat-levy workers from actual ordinary contributions;
§9 separately governs actual personal taxation and §10 the benefit base.
An exemption from actual PIT/advance withholding is not an explicit
pension-specific notional tax exemption. MÁK's [individual account guide](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/tarsadalombiztositasi-egyeni-szamla)
explains the 10% theoretical pension contribution, from 2013 in its table;
this is a registry/account convention, not a rule to deduct that amount
from the EFO base in pension netting. The zero actual employee contribution
is likewise not decisive proof of the notional deduction. No EFO-specific
worked calculation or express pension-netting exception was located in
these provisions or supporting guidance. The full historical amendment
audit is still open. Retain U for this legal interpretation; do not make
users certify it. No change to either estimate or its scoped assumptions.

Extract the already implemented annual notional tax stage as
`annualNotionalTax`, with no new deduction selection in the engine.
`node scripts/efo-netting-research.mjs` (after `npm run build`) compares
three mathematical hypotheses on fixed invented careers only: existing
standard deductions, hypothetical 10%, hypothetical zero. All use the
same annual tax stage, calendar coverage and final pension calculation.
The script does not read PDFs or accept external inputs. It does not
establish any of these hypotheses as law or produce an uncertainty interval
for applicants. In a 21-year invented career with 20 casual EFO days
concurrent with ordinary earnings in one year, the final monthly amounts
are 240810/240835/240860 HUF (2012), 240735/240745/240765 HUF (2019),
240900/240930/240965 HUF (2025), respectively. These are local synthetic
results, not official observations. Impact may differ materially for other
careers, repeated EFO, and independent EFO earning/service days.

For authoritative clarification, ask the pension authority a specific
synthetic question rather than request personal payroll data:

> A 2026-ban megállapítandó öregségi nyugdíj esetén a 2010. évi LXXV.
> törvény 10. § (2) bekezdése szerinti, egyszerűsített foglalkoztatásból
> származó nyugellátási alapot a Tny. 22. § (6) bekezdés a) pontja szerint
> milyen járulékmértékkel kell csökkenteni? A járulékmentesség miatt 0%-kal,
> a nyilvántartásban szereplő elméleti nyugdíjjárulék mértékével (10%),
> vagy az adott év általános járulékmértékeivel? Az így kapott összeget a
> rendes munkaviszonyból származó jövedelemmel együtt kell-e figyelembe
> venni a Vhr. 15. § szerinti képzett személyi jövedelemadó számításánál?
> Kérem a vonatkozó jogszabályhelyek megjelölését, lehetőleg egy 2012-es és
> egy 2025-ös számpéldával.

The request is a proposed question only; no contact or answer has been
obtained. The generic MÁK online form lacks a separate EFO deduction field,
so matching its ordinary gross input cannot distinguish these interpretations.
Defer further speculative EFO netting changes pending better evidence and
prioritise other reusable applicant-relevant components. Release gates unchanged.

## Phase 263 — legacy adapter retirement

The old year-limited concurrent EFO scenario is retired in favour of the
existing general component. The scoped assumptions, dated base references,
ordinary-floor and historical ceiling screens, provisional independent-day
interpretation and simplified annual netting are unchanged. Old year-only
confirmations no longer authorise EFO. See [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md)
for the compatibility boundary and synthetic regression comparisons. No
new legal evidence or MÁK export permission; the open pension-specific
netting question remains unresolved.

## Phase 357 — EFO during benefit receipt (2020 residual research)

The existing composed EFO and mixed-regime paths do not accept conditional
benefit sources. The isolated benefit baseline does not handle 2020 or EFO.
Do not discard the benefit source to reuse those paths.

The [Efo text effective 1 July 2020](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.20)
§10(1) distinguishes qualifying EFO from Tbj insurance, while §10(2) establishes
fixed daily pension bases of 1370/2740 HUF. The
[1 January 2021 version](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.21)
retains these provisions. The earlier 2020 consolidated version could not be
reopened in this phase; this is a targeted check, not a complete historical
amendment audit. The original Efo reference is already documented above.

[Tny §22(2)(h)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00) refers to
income from insured relationships during specified benefit receipt. It is not
sufficient evidence to exclude a concurrent non-insured EFO pension base along
with a benefit. Conversely, inclusion of the EFO base alone does not establish
whether its dates enter the divisor when benefit income is excluded. See
[Vhr §16(1)–(3)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), which uses
insured earning days and specifies rules for concurrent insured relationships.
Retain the unresolved EFO deduction interpretation described in Phase 240.
Benefit eligibility, grouping and favourable inclusion remain separate.

The local opt-in `--residual-blockers` diagnostic now includes
`efoBenefitChecks` for a 2020 residual year with EFO earnings and conditional
benefit insurance. It checks full recognition, disjoint insurance geometry,
source references and monetary cell validity, then describes independently:

- Calendar containment of every earnings row and category-compatible owners
  for wages, absences and benefit payments (not EFO insurance ownership).
- Existing `distinctOverlappingWages` preparation on the ordinary subset,
  plus individual relationship checks. A failed group can also mean that the
  subset has no qualifying overlapping/partitioned payment shape; the
  per-owner screens help distinguish that from an unresolved wage pair.
- Dated EFO base candidates, the theoretical 10% contribution comparison,
  existing EFO monetary-cell accounting, location within ordinary employment
  or benefits, boundary crossing, and overlap with a reported absence envelope.
- Supported matching benefit labels, exact financial interval coverage,
  base-only fields, positive bases and the descriptive 10% contribution
  reference. This comparison does not certify the applicable benefit regime.

No new divisor or monetary inclusion policy is selected. In particular EFO
inside a benefit period neither creates extra recognised service nor implies
that the whole benefit interval counts toward the earnings divisor. A count-only
absence envelope cannot establish the exact EFO day classification either.
`benefitEfoDayRule` remains `not-established` even when all arithmetic and
ownership screens pass. Only fixed diagnostic statuses, booleans and normalized
labels are emitted; no raw dates, monetary amounts, source IDs or confirmation
tokens. The array lengths and labels still disclose source structure; keep the
reports local. Existing coverage summaries, active proposals, calculations and
release gates remain unchanged. Tests use independently invented records only.

### Phase 358 — Taxable unemployment reporting family and EFO accounting draft

The exact closed-cell label `adóköteles munkanélküli ellátásban részesülő személy`
is normalized to `taxableUnemploymentBenefit`, not `jobseekerAllowance`. The
label is corroborated by the 1908 NAV instructions (Appendix 1, code 25), and
by the 2008 instructions, Appendix 1 (printed page 201, code 25, now called
`álláskeresési támogatásban részesülő személy`). The latter guide's printed
pages 124–125 and 143–144 describe the benefit reporting period, payment amount
(row 602) and 10% pension contribution (row 603); row 604 specifically refers
to the taxable unemployment category using code 25. This is reporting-family
evidence, not proof of the particular statutory benefit or a verified mapping
of every modern registry field. The retrieved text was available, but online
page screenshots could not be retrieved.

Sources (public digital access):

- NAV 1908 instructions: https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Fnyomtatvanykitolto_programok_nav%2F1908%2F1908_kitoltesi_utmutato
- NAV 2008 instructions: https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Fnyomtatvanykitolto_programok_nav%2F2008_1578929852550%2F2008_kitoltesi_utmutato
- Tny. 22(2)(a),(h): https://njt.jog.gov.hu/jogszabaly/1997-81-00-00
- Vhr. 16(1),(3): https://net.jogtar.hu/jogszabaly?docid=99700168.kor
- Efo tv. 10(1),(2), 2020-07-01 version: https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.20

The benefit list in Tny. 22(2)(a) and the unemployment payment types in the
2020 NAV guide substantially corroborate one another. Tny. 22(2)(h) refers to
income from insured relationships during benefit receipt. Flat-levy EFO is
not such a relationship under Efo tv. 10; its statutory pension base must be
considered independently. Vhr. 16(1) refers to insurance days with included
income, and 16(3) addresses simultaneous insured relationships. Counting
benefit-contained EFO dates once, if the EFO base is retained and the benefit
excluded, is a plausible reading of 16(1), not independently established
administrative practice. Do not select either reference geometry or assume
included benefit netting solely from the reporting category.

`taxableUnemploymentEfoDraft` reuses the 2020 residual screen and the distinct
wage/absence group. It records every monetary cell, with reported pension
contributions corroborating rather than adding or deducting money, and keeps
all EFO bases in one hypothetical benefit-excluded ledger. It records the EFO
base/days within the benefit separately and computes two reference divisor
counts (ordinary paid days, ordinary paid days plus benefit-contained EFO
days). Neither changes recognised service. This is not a prepared pension row,
netting implementation or proposal. The standalone modern benefit baseline
explicitly rejects the new broad kind. No acceptance or export policy changes.

The local residual diagnostic adds `taxableUnemploymentDraftAvailable` only
when the new insurance label is detected. `matchingSupportedLabels` remains
false because the broad label does not authorize the existing specific-benefit
route. The diagnostic exposes no amounts, counts, dates or source references.
No authentic financial values or source shapes are stored in tests; the new
regressions use independently invented records. The remaining work is to
establish day handling, favourable comparison and benefit-specific netting,
then consider scoped integration with the existing monthly-floor assumptions.

### Phase 359 — Annual netting and divisor sensitivity references

Scope remains the 2020 income year and a 2026 award, within the complete
Phase 358 wage / absence / EFO / taxable-unemployment evidence screen.
The 2026 consolidated Tny. 22(2)(a),(h) and Vhr. 16(1),(3) and the Efo tv.
10(1),(2) (2020-07-01 snapshot, links above) were rechecked. They support
investigating retained EFO pension bases independently of benefit income.
The ordinary-plus-benefit-EFO divisor is a plausible reading of Vhr. 16(1):
the benefit insurance already covers those days and the retained EFO base
is income for those dates. This is not a verified authority interpretation.
No official worked example of this exact combination was found. The first
half of 2020 EFO effective text has not been independently recovered here;
retain the existing dated base checks and their provisional classification.

`taxableUnemploymentEfoNettingReferences` constructs three **research-only**
annual references from the complete ledger:

- Exclude the benefit base, retain all EFO bases, use ordinary paid days.
- Exclude the benefit base, retain all EFO bases, use ordinary paid days
  plus the distinct EFO dates already insured via the benefit relationship.
- Hypothetically include the complete reported benefit base as taxable
  gross with 10% pension deduction (old Tbj. 19(2), 26(1–2); new Tbj.
  25(2), 37(1–2), existing [BENEFIT-NETTING](BENEFIT-NETTING.md) evidence).
  Use ordinary paid days plus the benefit interval, without adding the
  benefit-contained EFO dates again. This is not a verified classification
  of every payment under the broad reporting label.

All references retain the existing MÁK-method ordinary/EFO 18.5% deduction
approximation and 2020 15% notional PIT. For the included reference combine
contribution-reduced regular amounts before the one annual tax stage;
retain the separate bonus annualisation convention, aggregate the reported
benefit bases before reference rounding, and preserve the original service
count. Build a complete separate monetary ledger for the included reference;
reported contributions are corroboration in both ledgers. No actual EFO
contribution or extra service is inferred. No included-benefit upper bound
is asserted, no annual-average comparison is substituted for a whole-career
favourable decision, and no maximum of the two divisor references is selected.

The draft now retains prospective source scopes for its overall research
assumption and each applicable wage-group, exact-absence, same-window,
partition, spanning-absence and ordinary-floor hypothesis. The monthly
floor scope covers its ordinary insurance owner, wage anchors and owned
absence rows, not benefit/EFO bases. No monthly uplift is inferred from
annual money. The draft does not issue confirmations, enter the inventory,
or authorize the engine even if a caller issues every prospective scope.

The opt-in residual diagnostic reports only a new boolean,
`taxableUnemploymentNettingReferencesAvailable`, alongside existing fields;
no annual net amounts, divisor counts or scope references are exported.
Synthetic regressions cover bonus tax, split benefit records, additional
benefit-contained EFO days, scope isolation and unsupported inputs. This is
not a legal evidence status promotion. A subsequent integration would need
an explicitly qualified research interpretation and a deferred whole-career
benefit comparison. Existing private/public release restrictions remain.

### Phase 360 — Scoped retained-EFO-day research alternative

The Phase 359 references now feed a separate `taxableUnemploymentEfo`
proposal (2020 income, 2026 commencement only). The active research
interpretation excludes the reported taxable-unemployment benefit base,
retains all verified EFO base cells, and uses ordinary paid days plus
benefit-contained EFO dates once. It preserves full recognised service and
assumed full amount-service, subject to all existing evidence guards. No
new contribution rate or statutory conclusion is introduced. The ordinary
and included-benefit references remain independent research calculations;
we do not select a maximum of their annual results.

The active overall scope is `taxable-unemployment-efo-retained-days`, not
the Phase 359 prospective scope. The additional existing wage, absence
and monthly-floor scopes are mandatory. Discovery does not issue consent.
Both modes use ordinary annual netting for this row and explicitly defer
favourable benefit inclusion. The `unverified-benefit-efo-divisor` result
qualification is displayed with both amounts, including supplemented
results. The whole-career benefit upper-bound diagnostic is withheld when
this unresolved divisor interpretation is present; otherwise an incomplete
set of benefit years could be mistaken for a comprehensive bound. The
ordinary comparison and official form private helpers reject this family.

Coverage reports count the selected research years in
`unverifiedBenefitEfoDivisorCount`, even when a different year prevents a
complete calculation. No amounts, dates or source references are added to
that aggregate. Synthetic integration tests exercise exact and missing
scopes, obsolete/foreign/copied consent, numeric parity with the reference,
service, UI confirmation/reset, supplement qualifications, private exports,
and residual blockers. The statutory divisor interpretation and precise
benefit subtype remain unverified; this is a developer research alternative,
not approval of a public estimate or promotion of legal evidence status.
