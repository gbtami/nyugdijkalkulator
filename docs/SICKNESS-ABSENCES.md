# Paid sick leave and sickness benefit — phase 85

## Legal distinction (2026 award preview)

[2012 I (Mt.)](https://njt.jog.gov.hu/jogszabaly/2012-1-00-00) §§126,146(3): ordinary eligible employees have 15 working days of employer-paid sick leave per year, subject to exceptions and prorating; current remuneration is 70% of absence pay. [1997 LXXXIII (Ebtv.)](https://njt.jog.gov.hu/jogszabaly/1997-83-00-00.81) §§43,46,47: sickness benefit generally follows exhaustion of sick leave where applicable and is measured in calendar days subject to exceptions. These current payroll rules are context, not a reconstruction of historical sick leave pay. Earlier Mt. 1992 XXII §137 and historical amendments need separate effective-date review; do not assume today's duration or pay rate in older years.

[Tny, effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) §§22(1)(b),22(10),38(1)(e),39,42,43: contributory remuneration enters earnings; qualifying sickness benefit and sick leave count toward service, but the divisor counts days of qualifying earnings, including rest days. Special agreement-based sickness benefits are excepted from §38(1)(e). See SRV-05 and existing proportional-service evidence for the 2026 scenario. MÁK [divisor guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-az-osztonapok-kiszamitasahoz-es-rogzitesehez) (page image inspected) explicitly keeps paid sick leave in the divisor and subtracts sickness benefit. Its first example gives 87 sickness days and 279 divisor days in 2012. Its second example appears to count July 3–12 as nine days rather than ten inclusive; not adopted as a new convention. See also MÁK [sickness guidance](https://www.allamkincstar.gov.hu/egeszsegbiztositas/Betegseg/tappenz-betegszabadsag).

No new payroll rate is introduced. Ordinary reported contributory wages may already contain sick leave pay; do not recalculate it, subtract 15 days, or add an invented amount. The exact historical amendment chain and PDF field semantics have not been comprehensively audited.

## Preparation (2013–2019 combined scenario; 2026 awards)

Extend the phase 81 restricted scenario without changing its other guards. Accept disjoint, fully dated and counted, zero-money exact `Táppénz` and `Fizetés nélküli szabadság` rows within one matched ordinary wage and insurance interval. Each absence must have exactly one of the trusted hints. At least one unpaid-leave interval is required; the recognised-service deficit must equal only unpaid leave. The divisor subtracts both, and must remain positive. The full-period general minimum wage threshold remains a conservative sufficient condition to avoid proportional-service calculation here. Preserve the authority's total service and reported wages, including ordinary paid sick leave if already embedded. Show separate sickness and unpaid leave counts. Both automatic methods share this preparation. No ceiling, contribution-floor or low-wage extension.

Separate `Betegszabadság` wording in a source category is retained as a blocking `paidSickLeaveEvidence` hint, including uncertain ownership and continuation evidence. It is not treated as an unpaid row. Its money fields may be separate or already included in regular wages; do not decide without evidence. `paid-sick-leave-unresolved` blocks partial/manual omission, automatic estimate and ordinary/divisor drafts. Original source fields are retained; no private free text is stored. This diagnostic applies to any imported year, not a claim about historical sick-leave availability.

## Validation and limits

Synthetic 2016 career with 10 unpaid leave and 20 sickness days: 366 calendar days, 356 recognised and amount-service days, 336 divisor days; whole career 7295 entitlement and amount-service days and 7275 divisor days. Tests include 2013/2019 endpoints, 2012/2020/2021 exclusions, overlapping or duplicate absences, conflicting/missing classification, nonzero benefit money, low wages, contradictory service deficit, parser continuation and incomplete-mode guards. MÁK 2012 example independently checks divisor arithmetic only, using synthetic wage/insurance inputs. No authentic separately labelled sick-leave or mixed absence PDF, independently verified final pension, standalone/full-year sickness scenario, accident/passive/child sickness benefit extension, or public release approval is claimed.

## Phase 86 — complete calendar year of ordinary sickness benefit

For the 2026 award preview, Tny §§22(1),(4),(10),38(1)(e),39 (2026-09-27 text linked above) and [Vhr §56(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) (2026-07-01) distinguish qualifying service from earnings days and exclude noncontributory days from the minimum-wage comparison. MÁK's divisor guide p. 1 explicitly gives zero divisor days for a complete calendar year on sickness benefit (page image inspected). The already recognised service is retained; no proportional reduction is applied to an exclusively recognised noncontributory sickness period. This is not a determination of benefit eligibility or duration. Agreement-based sickness benefit is excluded from Tny §38(1)(e); the parser's exact ordinary label and recognised insurance are necessary evidence, not proof of all historical circumstances.

`full-year-sickness.ts` supports only 2013-01-01 through 2019-12-31 (implementation boundary, not a legal cutoff). Require exactly one fully recognised employee insurance row covering the entire calendar year inside the document and before award, reconciled statement and no layout/service issues. One or more exact `Táppénz` unpaid rows must cover every date once with matching day counts, no conflicting labels or nonzero monetary fields. No other earnings rows except an optional matching full-year explicit zero regular wage row with blank/zero other monetary fields. No inference from missing wages alone; the zero-earnings interpretation assumes the reported full absence covers the ordinary relationship and there are no unreported payments. No accident/passive/child benefit extension, overlapping records, partial years, capped years or floor-era cases. Existing manual review remains unchanged; automatic preparation resolves only its narrowly allowed missing-earnings/unmatched-absence diagnostics.

`full-year-sickness` trace records the reported service and independently established absence days, zero pension earnings/divisor, row count and whether a zero wage was explicit. Neither method sends a zero-day wage row to the engine. Recognised service remains in entitlement, amount service and half-coverage requirement; insufficient coverage still blocks automatic calculation. No change to calculation formulas or statutory rates. Synthetic tests include leap/non-leap years, date/count mismatch, positive and negative money, conflicting classifications, extra bonus, adjacent/gapped/overlapping rows, scope endpoints, other-year detailed mandate refinement and half-coverage. Official evidence is for the rule only; no authentic populated full-year sickness PDF or independent final amount yet. All release gates remain in force.

## Phase 87 — accident-related sickness benefit (2026 awards)

[Tny, effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) §§22(1)(b),(10),38(1)(e),39 and [Vhr §56(1)–(2), 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22): qualifying accident sickness benefit produces service time; only qualifying earning days enter the divisor, and noncontributory days are excluded from the minimum-wage reference. MÁK [pension amount guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa) explicitly lists accident sickness among non-remunerated periods excluded from the divisor. Historical [old Tbj §21(a), 2019-02-01](https://net.jogtar.hu/jogszabaly?docid=99700080.TV&timeshift=20190201) excludes employer-administered social insurance benefits from the contribution base; see §14(2)(c) for accident benefit classification. This is a historical checkpoint, not a complete amendment audit. No calculation of health insurance eligibility, benefit amount or historical benefit rate is introduced. Use only reported zero-money absence rows and already recognised ordinary insurance; special regimes, payments reported in benefit rows and service outside matched employment are not resolved here.

Preserve `accidentSicknessBenefit` separately from `sicknessBenefit` for exact closed ruled unambiguous earnings labels. Revoke both hints on page continuation. The source snapshot and inspection dialog retain the separate classification without raw text. `supportedSickness` permits accident evidence only in the 2013–2019 implementation window, with mutually exclusive ordinary/accident/unpaid hints and no conflicting benefit, EKHO or paid sick leave evidence. Reuse the existing proportional-service, combined unpaid leave, and full-year sickness preparations, retaining all their other guards. At phase 87 the pre-existing ordinary baseline divisor/assumptions outside this window were retained; phase 279 supersedes that fallback for generic wage candidates and partial proposals. Outside the supported window accident sickness is now unresolved in those paths; no new proportional or service-only resolution. Mixed ordinary and accident sickness intervals must satisfy existing date, count, disjointness and blank/zero money checks. Aggregate sickness trace counts both kinds; inspection identifies individual source rows. No standalone accident service, passive sickness, child-care sickness or accident annuity extension.

Synthetic regression: substituting accident sickness for the 57 ordinary sickness days in the fictional 2014 case yields 308 divisor days and 297 amount-service days for that year, with 365 recognised days. This is equivalence testing, not an official accident-specific example. Combined 2016 unpaid leave and accident sickness retains 356 recognised days and 336 divisor days. A fully recognised 2016 accident sickness year retains 366 service days with zero earnings/divisor. Tests also cover exact/ambiguous labels, continuation, endpoints, conflicts, nonzero benefit money, count mismatch and mixed complete-year coverage. Authentic field semantics, complete historical effective-date audit and independent final pension validation remain outstanding. Synthetic-only release gate unchanged.

Phase 88 treats passive sickness separately from within-employment sickness absence; see [PASSIVE-SICKNESS](PASSIVE-SICKNESS.md), SRV-09. No support for post-cutoff or accident-related passive sickness is inferred.

## Phase 89 — child-care sickness benefit (2026 awards)

[Ebtv §§43–46, historical consolidated checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-83-00-00.71) classifies care of a sick child as incapacity and the corresponding payment as táppénz. Section 46(2) limits the prior paid sick leave requirement to §44(a),(f), not child-care grounds. The original [Ebtv §§44–46](https://njt.jog.gov.hu/jogszabaly/1997-83-00-00.0) likewise provides child-care grounds; the detailed eligibility and duration rules have changed. [MÁK GYÁP guidance](https://www.allamkincstar.gov.hu/egeszsegbiztositas/Betegseg/gyermekapolasi-tappenz-gyap-) is supporting context. No historical child-age, household, medical, duration or benefit-rate reconstruction is needed or attempted. GYÁP is not GYES, GYED or paid sick leave.

For pension commencement in 2026 use [Tny §§22(1),(10),38(1)(e),39](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and Vhr §56(2), as in SRV-06–08. Historical [old Tbj §21(a) and §24(1)](https://net.jogtar.hu/jogszabaly?docid=99700080.TV&timeshift=20190201) exclude the social-insurance benefit itself from contributory remuneration (2019-02-01 checkpoint). The exact full amendment chain and statutory endpoints for this classification remain unaudited; evidence D. The 2013-01-01–2019-12-31 income window is a conservative implementation boundary, not a legal cutoff. Only already recognised ordinary employee insurance and explicit blank/zero-money absence evidence are used. No new rates or award-year rules.

`childCareSicknessBenefit` is a distinct source hint for the exact closed ruled unambiguous earnings label `Gyermekápolási táppénz`. The hint is revoked on continuation. Outside the income window the exact label remains visible but its category is `other`, not a newly trusted absence. Abbreviations (including GYÁP), unruled, qualified or uncertain labels retain existing unknown/ambiguous classification. Within the window reuse `supportedSickness`, the ordinary divisor, proportional service, combined unpaid leave and complete sickness-year paths. The review requires one matched employee insurance interval, disjoint dated and counted absences, no conflicting hints or monetary values, and any recognised-service deficit must equal the explicit unpaid leave. Reject a partial earnings proposal when an exact GYÁP hint remains unresolved. No new standalone service, concurrent relationship or low-pay mixed unpaid-leave path. Existing proportional-service assumptions and fallback outside its narrow matched regular-only case remain disclosed. Complete-year tests combine GYÁP with ordinary sickness; they test pension arithmetic given reported evidence, not a finding of entitlement to any duration of GYÁP.

Synthetic regressions check substitution into the 2014 57-day sickness example (308 divisor and 297 amount-service days), mixed unpaid leave (2016: 356 service / 336 divisor), complete sickness years containing GYÁP (zero divisor, service unchanged), lexical and continuation guards, conflicting evidence, unmatched periods, overlaps and scope boundaries. No authentic GYÁP PDF or independent GYÁP pension amount available; no release-gate change.

Phase 90 supersedes the earlier full-period minimum threshold for the restricted combined scenario, including accident and child-care sickness; see [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).

## Phase 228 — pre-ceiling ordinary absences (1988–1991 income; 2026 award preview)

Rechecked [Tny 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
§§22(6)–(10),37(4),38(1)(e),(g),39(1) on 2026-11-30. Section 22(10)
uses earning days in insurance, while §39(1) limits proportional amount-service
to periods after 1996-12-31. Pre-1998 recognition depends on historical rules;
we retain the authority's already recognised service instead of adjudicating it.
The existing standard pre-ceiling netting table and historical distinct gross
column assumptions (see [PROFIT-SHARING](PROFIT-SHARING.md),
[EXEMPT-BONUSES](EXEMPT-BONUSES.md), [NET-EARNINGS](NET-EARNINGS.md)) are reused,
not newly verified historical contribution rates or payment-year classifications.
The first ceiling starts March 1992; the whole 1992 income year is intentionally
outside this adapter until split monetary components are integrated. The 1991
exempt boundary is the existing source-preparation scope, not an assertion that
all statutory exemptions disappeared. Earlier 2026 award versions retain the
existing audit limitation.

For one ordinary insurance and one wage source, reconcile explicitly labelled
ordinary sickness or unpaid leave, with zero/empty monetary fields on absence
rows. A single count-only absence must cover the wage envelope and have a
positive valid count; exact absences must be disjoint. Recognised days must equal
calendar days minus leave only. For a fully recognised cross-year insurance row,
its intersection with the income year must exactly equal the wage period; no
allocation of a multi-year recognition deficit. Other relationship categories,
ambiguous ownership, missing amounts, malformed fields, separate bases and
conflicting evidence remain blocked. Paid sick leave is not sickness benefit.
The divisor is recognised days minus sickness days; no invented dates, ceiling
or minimum-wage test in 1988–1991, and no additional service reduction. Historical
bonus/profit share and exempt components retain individual cell provenance;
reported pension contributions corroborate, rather than add earnings or serve
as inferred deductions. All existing ordinary-main-occupation and standard
netting assumptions remain disclosed. No new explicit conditional fallback is
introduced; the existing ordinary source-column interpretation is reused.

Synthetic complete-career tests cover all four years, full and partial periods,
leap year, leave and sickness, exact/count-only parity through both modes,
monetary roles, both sides of the 1990/1991 exempt boundary, the 1992 boundary,
invalid or ambiguous inputs and fully/partially recognised cross-year insurance.
The cross-year geometry is also tested in 2016. Private anonymised-document
coverage check: two fewer unresolved years in sample 1 (11 to 9); sample 2
unchanged (five automatic blockers, zero with existing conditional scenarios).
No independent new MÁK final amount or public release approval; D-level
preparation evidence, not comprehensive historical netting verification.
