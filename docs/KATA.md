# KATA — phases 95–97 research and import guard

Scope: income periods 2013–2026, 2026 old-age award development preview. No automatic KATA earnings or service preparation yet. Treat a taxation regime separately from the legal/insurance relationship. An old-KATA member could be a company entrepreneur, not just a sole proprietor. The old non-main-occupation taxpayer (25,000 HUF/month) did not obtain insurance through that KATA relationship. New KATA is limited to eligible main-occupation sole proprietors. Do not infer regime, insurance status, paid months or selected tax from an amount or generic entrepreneur label. Use recognised service, not business revenue or the income-certificate formula (old Katv §10(3)).

## Monthly benefit-base reference

Amounts in HUF per month, conditional on the relevant insured status and applicable fixed tax. The following reference series is published by [MÁK, individual social insurance account, KATA table](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/tarsadalombiztositasi-egyeni-szamla), consulted 2026-11-27. Primary checkpoints and amendments below; the complete effective-text chain including exemptions is not audited. This is diagnostic data only, not an enabled statutory calculation rule.

| From (inclusive) | Standard 50,000 tax | Higher 75,000 tax | Primary evidence |
|---|---:|---:|---|
| 2013-01-01 | 81,300 | unavailable | [2012 CXLVII §10(1)–(2), 2013-04-21 text](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.7), commencement §30(3) |
| 2014-01-01 | 81,300 | 136,250 | [2012 CXLVII §§8(4a),10(1), 2016-06-16 text](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.13); higher tier introduction attributed to 2013 CC; original amendment commencement still to check |
| 2017-01-01 | 90,000 | 150,000 | [2016 CLXXXII](https://njt.jog.gov.hu/jogszabaly/2016-182-00-00.0); [2012 CXLVII §10(1) historical checkpoint](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.16) |
| 2018-01-01 | 94,400 | 158,400 | [2012 CXLVII §10(1), 2018-08-25 text](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.22); earlier scheduled 93,500/157,000 amounts in 2016 CLXXXII must not be used without checking intervening amendments; exact amendment chain open |
| 2019-07-01 | 98,100 | 164,000 | [2019 XLVIII §§3,5](https://njt.jog.gov.hu/jogszabaly/2019-48-00-00.0) |
| 2020-07-01 | 102,000 | 170,000 | [2020 XLVI §§9(a),11(2)](https://njt.jog.gov.hu/jogszabaly/2020-46-00-00.0) |
| 2022-01-01 | 108,000 | 179,000 | [2012 CXLVII §10(1) final historical checkpoint](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.36); effective amendment audit open |
| 2022-09-01 | 108,000 | unavailable | [2022 XIII §§7,9(1),14(2),15](https://njt.jog.gov.hu/jogszabaly/2022-13-00-00); original and current text inspected, 2026 only |

Old and new acts §10(1) and §9(1), respectively, require NAV to report insured duration and the benefits base to the pension and health insurance authorities. Tny §22(1)(j)–(k) explicitly provides for the old and new statutory benefit bases in pension earnings. Tny §39(2) and Vhr §56 establish proportional recognition; see SRV-01/12/14/15. The reported duration is not reconstructed. The MÁK individual-account page explains that its theoretical pension contribution equals 10% of the benefit base. This does **not** establish that the reconciliation-decision field has the same semantics, or that the pension-specific contribution deduction is exactly 10%. Tny §22(6)–(8) and Vhr §15 notional deductions still need a KATA-specific audit and independent earnings checkpoint. Do not treat the flat tax itself, turnover, or theoretical contribution as pension earnings or actual statutory pension netting. No automatic netting path; phase 96 below adds a diagnostic simplified reference.

## Independent day-count checkpoint and disagreements

[MÁK service-time guide, pp. 2–4](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-figyelembe-veheto-szolgalati-ido-kiszamitasahoz), page images inspected 2026-11-27. Example 3: 2015 full year normal tax; 12 × 81,300 = 975,600 HUF, minimum reference 1,260,000, 283 amount-service days. The shared exact arithmetic reproduces these. Its full-year normal-tax table gives the following independent checkpoints (published values unchanged):

| Year | MÁK days | Diagnostic arithmetic |
|---|---:|---:|
| 2013 | 303 | 303 |
| 2014 | 293 | 293 |
| 2015 | 283 | 283 |
| 2016 | 268 | 269 |
| 2017 | 258 | 258 |
| 2018 | 250 | 250 |
| 2019 | 236 | 236 |
| 2020 | 228 | 228 |
| 2021 | 222 | 224 |
| 2022 | 198 | 198 |

2016 exact 975,600 × 366 / 1,332,000 = 268.07…; rounding up yields 269. 2021 January minimum 161,000 and eleven months at 167,400 = 2,002,400, 1,224,000 × 365 / 2,002,400 = 223.1…; ceiling 224. MÁK table may reflect different rounding or reference assumptions; neither explanation verified. Do not fit these values or change general arithmetic. Investigate 2020–21 pandemic relief, month/tier changes, partial months, 2022 transition grouping and rounding. MÁK also gives 132/218 days for January–August 2022 standard/higher and 284 for eight higher months then four new-KATA months; not implemented. Reference helper requires an explicitly supplied tier and complete year, and refuses unavailable higher-tier periods. No call from automatic preparation.

## Guard

`kataEvidence` is a blocking lexical hint, not proof of actual KATA status. Recognise explicit KATA/katás/kisadózó labels in both role columns, retain on continuation and ambiguous ownership, and project only the boolean into source inspection. Preserve independent EKHO/benefit evidence. `kata-unresolved` blocks complete and partial ordinary proposals, draft preparation, automatic estimates and manual omission/reclassification within the active review. No positive inference from an amount matching the reference table. Generic sole-proprietor post-2012 guard from phase 94 remains. Generic company entrepreneur labels do not establish absence of old KATA; verify authentic regime semantics before extending support. No personal data, release change or independent final pension validation. Evidence D for reference table and selected arithmetic; see phase 96 for the separate simplified netting finding. U for PDF field and detailed KATA-specific netting. Tests synthetic except comparisons with published service-day checkpoints.

## Phase 96 — simplified netting evidence, not detailed regime validation

For the 2026 award preview, [Tny §22(1)(j)–(k), (6)–(8)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00) (2026-09-27 consolidated text) includes the old and new KATA statutory benefit bases and applies the annual notional deduction requirement to both. The new-KATA reference is point **k**, inserted by [2022 XIII §22](https://njt.jog.gov.hu/jogszabaly/2022-13-00-00.0); phase 95's citation to point j alone was incomplete. [Vhr §15(1)–(3)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) (2026-07-01 text) uses contribution-reduced gross for notional PIT, disregarding actual personal deductions. No explicit KATA exception found in these provisions. [Vhr §16(2),(4)(b)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) independently preserves the unscaled divisor and excludes days of absent/suspended KATA insurance even if the full month's fixed tax was paid. Do not equate paid months with recognised days.

[MÁK earnings-entry guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez), p. 2 (page image inspected 2026-11-27), explicitly tells old/new KATA taxpayers to derive annual **regular gross income** from the monthly benefit bases. This supports reuse of the ordinary simplified calculator netting, not a special deduction of fixed tax or of theoretical pension contributions. The general [MÁK pension calculation guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa) likewise includes statutory bases and describes sequential notional deductions. The exact KATA-specific contribution treatment in an actual award (especially old-law regime-specific rates) remains unverified. The individual-account 10% theoretical contribution is a different administrative measure, not a netting instruction. No new historical rate is being established here. Reuse existing baseline rates (18.5% contribution, 16% PIT in 2013–15, 15% PIT from 2016, existing rounding); general rate sources are already documented in NET-EARNINGS and the evidence register. Do not conflate this simplified assumption with a finding of detailed legal parity.

`kataFullYearBaselineNetting(year,tier)` is a diagnostic helper using `kataFullYearReference` and the existing `netEarnings` engine. It requires the caller to supply an explicit valid year/tier and assumes every month and day is recognised; refuses unsupported combinations. Uses full unscaled divisor, no employment floor, no new formula, no inferred actual tax or turnover. This is not a PDF preparation path, is not wired into the application, and does not resolve phase 95 service-count disagreements.

Synthetic arithmetic checkpoints (not official netting observations):

| Year/tier | Gross | After contributions | Notional PIT | Net |
|---|---:|---:|---:|---:|
| 2015 standard | 975600 | 795114 | 127218 | 667896 |
| 2016 standard | 975600 | 795114 | 119267 | 675847 |
| 2019 standard | 1155000 | 941325 | 141199 | 800126 |
| 2019 higher | 1934400 | 1576536 | 236480 | 1340056 |
| 2020 standard | 1200600 | 978489 | 146773 | 831716 |
| 2025 standard | 1296000 | 1056240 | 158436 | 897804 |

A [Grantis simplified commercial example](https://grantis.hu/kata-nyugdij-hasznald-ki-te-is-az-adokedvezmenyt/) (consulted 2026-11-27) reports monthly 71,820 from 108,000, consistent with subtracting 18.5% + 15% directly from gross. It does not show the deduction steps and is not an authoritative calculation. Our sequential method gives 74,817, while a hypothetical 10% then 15% would give 82,620. Do not calibrate to the commercial example. No independent official KATA net amount found. Added three pending synthetic official-calculator probes (`kata-baseline-2015`, `kata-baseline-2019-higher`, `kata-baseline-2025`) with fixed 25-year service and statutory gross replacing one ordinary year; they isolate the simplified earnings calculation, not actual service eligibility. Run `npm run oracle -- show kata-baseline-2015` or `npm run oracle -- fill kata-baseline-2015` for offline manual testing instructions. No official observations entered or modified. Keep explicit KATA/ambiguous generic sole-proprietor guards, all detailed/automatic/incomplete paths blocked as before. Authentic PDF base semantics, paid/suspended periods, regime-specific detailed deductions, full amendment audit and independent amount validation pending. D for simplified mapping, U for detailed/field semantics. No release change.


## Phase 97 — partial months, suspended insurance and relief

For the 2026 award preview, distinguish the fixed tax, insured duration, pension-eligible reported base, and earning/divisor days. [Old Katv §§8(4)–(4a),(9)–(11),10(1)–(1a), final historical text](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.36) and [new Kata §§7(2),(8)–(10),9(1)–(2), 2026 text](https://njt.jog.gov.hu/jogszabaly/2022-13-00-00) establish full tax for a commenced month, exceptions to payment and specified suspension rules. The historical details and exceptions changed; do not generalise the final old-law text to every old-KATA year. [Vhr §16(4)(b)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) excludes days of absent or suspended insurance even if the full tax was paid. Vhr §56 provides the proportional reference and upward rounding. Benefit-only service and other relationships must be reconciled separately. No conclusion that every partial month necessarily contributes the full monthly benefit base; actual reported base semantics remain unresolved.

Pandemic exceptions: [61/2020 (III.23.) Korm. rendelet §1(8)](https://njt.jog.gov.hu/jogszabaly/2020-61-20-22), subsequently continued in [2020 LVIII](https://njt.jog.gov.hu/jogszabaly/2020-58-00-00), expressly preserve entitlement and benefit amounts for qualifying KATA tax relief in March–June 2020. [485/2020 (XI.10.) Korm. rendelet §4/A](https://njt.jog.gov.hu/jogszabaly/2020-485-20-22), as amended including [105/2021 (III.5.)](https://njt.jog.gov.hu/jogszabaly/2021-105-20-22.1), provides analogous relief in March–April 2021 for specified activities and subject to its conditions. These are not universal exemptions, and are not an instruction to treat every tax-free month as fully recognised. Do not equate tax relief with suspension or zero pension earnings. The complete historical eligibility and amendment chain is not audited; no occupation or tax-payment inference is implemented.

`kataReportedYearReference(year, periods, months)` is a diagnostic-only helper for one KATA-only calendar year or part, with independently confirmed earning intervals and explicitly reported month/tier/base tuples. Accept only the matching full reference amount per active month, never infer that amount from dates or tax paid. Reject unsupported partial bases, missing or duplicate month evidence, invalid dates, overlapping intervals, and out-of-scope dates/tiers. No other relationships or service-only periods; gaps are excluded from service, divisor and minimum reference, using the existing period arithmetic (not classified as employee unpaid leave). Aggregate once for the annual minimum-wage comparison and round once; legal parity for interrupted periods and all mixed regimes is unverified. No automatic preparation call or change to netting, guard or statutory engine.

The published MÁK service guide checkpoints cited above for January–August 2022 now match: 243 earning days, standard gross 864,000 and higher gross 1,432,000 against 1,600,000 minimum, giving 132 and 218 amount-service days respectively. Eight higher months plus four new-KATA months give 1,864,000 gross, 2,400,000 minimum, 365 divisor days and 284 amount-service days. This verifies the specific published annual combination, not arbitrary grouping. Synthetic examples: June 20–July 10 2019 with separately confirmed full June/July bases (94,400 and 98,100) gives 192,500 gross, 21 divisor and amount-service days; January and March 2015 with explicit no-service/no-income February gives 162,600 gross, 62 divisor days and 49 amount-service days. Full-year confirmed base tests for 2020 and 2021 do not infer missing relief eligibility. The 2016 and 2021 disagreements remain unresolved, as do authentic PDF fields, actual award netting and independent pension amounts. D evidence; no release change.

Future research only: user flagged a parliamentary KATA reform for 2027. Revisit the final promulgated legislation, transition rules, effective dates, insurance and benefit-base distinctions during the post-2026 rule-pack work. No future rates or assumptions added to executable code; all reference helpers continue to reject 2027.
