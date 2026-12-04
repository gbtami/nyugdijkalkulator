# Legal evidence register and change-control policy

Baseline: 2026-11-25. This is an index of evidence for the current development preview, not a new legal opinion or a complete effective-date audit. Detailed source links and exact conditions live in the referenced documents. A supported prototype is not a production-approved rule.

## Two legislative timelines

For a calculation, establish the applicable pension commencement-date rule set first (including transition clauses). Then, where that set refers to historical law, resolve the actual income/payment dates and the applicable historical regime. Keep these axes independent. Tax annualisation and notional tax deductions are part of the award methodology; historical tax brackets and classification are historical inputs. Do not substitute actual withholding for notional tax or assume an income category has the same treatment in successive years.

For legislation cited from a consolidated website, record its effective version, not merely the date it was read. A mutable current-law URL alone is insufficient evidence of historical applicability. For a promulgated act, inspect commencement, amendments, repeal and transitional provisions. When the exact effective range is not established, explicitly mark it unknown rather than inventing an interval.

## Source hierarchy

Applicable promulgated law and its effective amended text are the final authority for statutory parameters and rules. KSH series are statistical cross-checks, not legal authority; MÁK/NAV guidance and independent worked examples validate methodology or specific outputs, not the law itself. Record discrepancies and an open primary-source audit if only supporting evidence is available. The phase-71 minimum-wage cross-check does not establish primary-source verification of each historical value.

## Evidence levels

| Level | Meaning |
|---|---|
| Verified (V) | Applicable primary rule established for the stated narrow scope and an independent official worked example or reference observation validates the relevant calculation. State exactly which outputs were checked; an end-to-end match does not prove all intermediate steps. |
| Documented (D) | Relevant primary provisions identified, but effective-date audit, interpretation, independent calculation evidence or some combination of these is incomplete. Experimental implementation may exist only with explicit boundaries and release gates. |
| Unresolved (U) | A material rule, effective interval, classification, interpretation or source is missing or conflicting. No automatic assumption or silent fallback. |

These levels describe evidence, not implementation status. Local regression tests verify software behaviour, not the correctness of the legal interpretation. An isolated contribution rule can have stronger evidence than complete annual benefit netting. A user-reported official result tied to synthetic inputs is useful reference evidence but is not an independently inspected form submission. Preserve that distinction.

## Phase 111 comparison checkpoint

A user-reported exact final-amount match for an authentic-document conditional simplified calculation is recorded separately in [ORACLE-TESTING](ORACLE-TESTING.md), without personal data. It is additional evidence for simplified output agreement, not a reproducible fixture or a verification of any particular historical rule. The original inputs and intermediate official results were not independently inspected. ORD-01 retains its tested-scenario scope; ORD-33/34, missing-earnings and historical benefit assumptions retain their existing evidence levels. No rule is promoted, no new statutory evidence ID is necessary, and no release gate changes.

## Initial evidence register

The following entries summarise existing research and tests, without upgrading unreviewed historical coverage. The exact supported ranges and conditions in the linked documents and code remain controlling.

| ID | Scope / evidence | Level | Implementation and limitations |
|---|---|---|---|
| SRV-01 | Proportional amount-specific service, Tny §39 and Vhr §56, 2026 awards | D; official 2017 and 2014 sickness examples validate day arithmetic only | [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), matched ordinary wages, partial months and exact sickness periods in 1997–2019, January–August 2020, 2021–26, explicit applicability assumption; post-August 2020 single-month floor assumption (SRV-03), other floor cases unresolved; no inferred working hours, independent final amount/field validation outstanding. |
| SRV-02 | Tny annex 2 reduced multiplier below 15 amount-years, 2026 awards | D; primary rule and official table agree, no independent low-service final-amount example | `core.ts`, `pension.ts`, `form-data.ts`, `pdf/simplified-estimate.ts`; positive amount-service days, separate entitlement and floor checks. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 70. |
| SRV-03 | Ordinary employee monthly contribution floor, earnings from 2020-09-01 through 2026, 2026 awards | D; primary floor rule and ordinary wage values checked, PDF semantics and proportional-service interpretation not independently confirmed | Tbj §4 point 14.1, §27(2)–(3), §77(1), §104(7); Tny §22(1)(h), §39; Vhr §56. [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 73, dated primary sources. One matched complete month, assumed non-exempt base; shared earnings/service preparation, explicit unresolved fallback for all other employee records. Local synthetic tests only. |
| SRV-04 | Concurrent proportional service grouping for 2026 awards, post-1996 insurance | U | Tny §§39,43(1) (2026-09-27), Vhr §56 (2026-07-01), 2003 CXVI §§97(3),108(1); no decisive overlap grouping provision or official worked example located. Kúria decision 179 (2025) supports separation of entitlement and amount service, not pooling. Explicit no-reduction fallback warning per supported concurrent year; no new formula. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 76. |
| SRV-05 | Partly recognised insurance and exact unpaid leave, 2013–2019 income, 2026 awards | D; synthetic only | Tny §§22(10),39,42(1),43; Vhr §§16,56,57; narrow reconciled ordinary scenario and separate day counts, no new rate or inferred missing dates; see [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md). Authentic PDF semantics and independent validation unresolved. |
| SRV-06 | Combined exact sickness benefit and unpaid leave, 2013–2019 income, 2026 awards; separate paid sick leave diagnostic all years | D; synthetic only, official divisor checkpoint | Tny §§22(1),(10),38(1)(e),39,42,43; SRV-05; Mt. §§126,146 and Ebtv. §§43,46,47 for current payroll context; MÁK divisor guide p. 1. No historical payroll rates reconstructed. Separate paid sick leave evidence blocks uncertain monetary mapping; no new general absence treatment. See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md). Authentic field semantics, historical exceptions and independent final pension validation outstanding. |
| SRV-07 | Full-calendar-year ordinary sickness benefit, 2013–2019 income, 2026 awards | D; official divisor rule, synthetic preparation | Tny §§22(1),(4),(10),38(1)(e),39 (2026-09-27), Vhr §56 (2026-07-01), MÁK divisor guide p. 1. Complete explicit absence coverage, recognised service unchanged, zero earnings/divisor, no new rate; see [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md), phase 86. Authentic PDF semantics and independent final pension validation outstanding. |
| SRV-08 | Exact accident sickness benefit in matched ordinary employment, 2013–2019 income, 2026 awards | D; synthetic equivalence, official divisor guidance | Tny §§22(1),(10),38(1)(e),39; Vhr §56; old Tbj §21(a), 2019 historical checkpoint. Separate lexical hint; reuse guarded sickness preparation only. See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md), phase 87. Authentic PDF, full amendment audit and independent amount validation pending. |
| SRV-09 | Separately recognised passive sickness, 1999–2011-06-30, 2026 awards | D; synthetic only | Tny §§22,38(1)(e),39,43; historical Ebtv §§43,46,82(6); old Tbj §21(a), 2010-11-03 checkpoint. [PASSIVE-SICKNESS](PASSIVE-SICKNESS.md): one exact service-only row or one disjoint ordinary wage pair, no new rate, transition and authentic field semantics unresolved. |
| SRV-10 | Child-care sickness within recognised ordinary employment, 2013–2019 income, 2026 awards | D; synthetic equivalence | Ebtv §§43–46; old Tbj §§21(a),24(1); Tny §§22,38(1)(e),39; Vhr §56. Separate exact GYÁP label; guarded ordinary divisor and sickness preparation, no new rate. [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md), phase 89. Authentic fields, full amendment chain and independent amount validation pending. |
| SRV-11 | Combined non-recognised unpaid leave and proportional service, 2013–2019 income, 2026 award preview | D; synthetic, official sickness-only day checkpoint | Tny §§39,42; Vhr §56(1)–(2), §16; SRV-01/05/06/08/10 and MW-01. Exclude both absence types from reference, add back only recognised sickness; subtract only paid-day reduction from authority total. Existing unknown working-time/base assumptions, historical audit and independent combined validation unresolved. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md), phase 90. |
| SRV-12 | Scope of reconciliation service statements; 2026 award preview | D; official guidance and published judgment, synthetic parser scope tests | Tny §§20,39,67,96/B(3),(8); 2003 CXVI §§97(3),108(1); official calculator manual p. 1; Kúria Kfv.VII.45.095/2024/4. Reconciliation reports entitlement, not proportional amount service. No new parser override or arithmetic. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 91. |
| SRV-13 | Single fully recognised ordinary mandate, 2013–2019 income, 2026 award preview | D; synthetic only | Tny §39(1); old Tbj §5(1)(g), new Tbj §6(1)(f); Vhr §56(1)–(2); MW-01. Reported contribution base, full-period minimum reference, no eligibility reconstruction. Guarded service reduction only; unresolved fallback disclosed. [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 92. Authentic base semantics and independent validation pending. |
| SRV-14 | Ordinary insured company entrepreneur, 2013–2019 income, 2026 award preview | D; synthetic only | Tny §§38(2),39(1)–(2); old Tbj §5(1)(f), §§27–28,31; new Tbj §6(1)(e); MÁK service-time guidance. Ordinary category outside proportional rule; conditional trace only, no KATA inference or recalculation. [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 93. Authentic classification and independent amount validation pending. |
| SRV-15 | Ordinary sole proprietor, 1997–2012 income, 2026 award preview | D; synthetic only | Tny §§38(2)(a),39(1)–(2); old Tbj §5(1)(e),29–29/A; new Tbj §6(1)(d); 2012 CXLVII §§10,30(3). Conditional no-reduction trace for existing ORD-21 scenario; explicit unresolved regime guard from 2013. No new base, rate or earnings scope. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) and [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 94. Authentic classification and independent amount validation pending. |
| SRV-16 | KATA statutory benefit-base reference, 2013–2026, 2026 awards | D; official 2015 day checkpoint and seven further annual matches; two discrepancies; U for netting/field semantics | Old Katv §§8,10,30; new Kata §§7,9,14,15; Tny §§22(1)(j),39(2); Vhr §56. [KATA](KATA.md): research-only monthly reference and explicit KATA review guard, no automatic earnings or service preparation. Full amendment audit and independent amount validation pending. |
| ORD-29 | KATA simplified netting reference, 2013–2026 income, 2026 award preview | D; official input guidance, synthetic arithmetic; U for detailed KATA deductions | Tny §22(1)(j)–(k),(6)–(8); Vhr §§15,16(2),(4)(b); MÁK earnings-entry guide p.2. [KATA](KATA.md), phase 96: regular gross mapping, existing sequential baseline netting, pending oracle probes; no independent KATA netting observation or automatic import. |
| SRV-17 | KATA reported monthly bases and earning intervals, 2013–2026 income, 2026 award preview | D; three further official 2022 day-count checkpoints, synthetic partial periods | Old Katv §§8,10; new Kata §§7,9; Vhr §§16(4)(b),56; 61/2020 §1(8), 2020 LVIII and 485/2020 §4/A. [KATA](KATA.md), phase 97: diagnostic-only confirmed full monthly bases and separate dated earnings; pandemic exemptions need not imply zero benefit. Authentic fields, partial bases, interrupted grouping and full amendment audit unresolved. |
| SRV-18 | Insured agricultural producer proportional service after 2007, diagnostic 2008–2019, 2026 awards | D; synthetic only; U for producer netting and PDF field meaning | Tny §§22,37(2),38(2)(d),39(2); Vhr §56; old Tbj §30/A, new Tbj §41 checkpoints. [AGRICULTURAL-PRODUCER](AGRICULTURAL-PRODUCER.md), phase 98: separate category and blocking evidence, confirmed-base research arithmetic only; historical amendment, authentic PDF and independent calculation validation pending. |
| ORD-30 | Producer reduced-base award-rule repeal effective 2025-01-01; diagnostic netting 2013–2019 income for 2026 awards | D; primary repeal texts and standard contribution components, synthetic comparison; U for detailed notional deductions/field semantics | 2024 LXXIV §61 point 1, §258(2); 464/2024 §8(b), §15; Tny §22(1)(b)–(c),(6); old Tbj §§19,30/A. [AGRICULTURAL-PRODUCER](AGRICULTURAL-PRODUCER.md), phase 99. General base not former 6% rule; compare baseline 18.5% and candidate 17%/14% without automatic selection. Independent amounts and authentic fields unresolved. |
| ORD-31 | AM könyv and EFO historical daily benefit-base research through 2026; 2026 award preview | D; official daily checkpoints, synthetic guards; U for full historical audit, netting and source semantics | 1997 LXXIV §§8,10,12 and annex; 2009 CLII §11; 2010 LXXV §§8,10,16,21,22; 197/2022 §§10–12; 2024 LXXIV and 2025 X. [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md): final AM schedule, exact legacy levies, percentage regime including 2025 inception transition; no automatic preparation, amount-service inference or independent final validation. Phase 223 adds explicitly conditional concurrent full-year wage/EFO preparation in 2017, 2021 and first-half 2022 using the existing simplified netting fallback; specific EFO netting remains unverified. |
| MW-01 | General statutory minimum-wage inputs for 2026 awards | D; several pre-1995 original sources U | [MINIMUM-WAGE-EVIDENCE](MINIMUM-WAGE-EVIDENCE.md), phase 74: primary text for 1997–2019 (1998 added in phase 143), general February 1995 date and 1996 change, documented sector exceptions; 2020–26 in PROPORTIONAL-SERVICE phase 73. Phase 75: direct 1990 December, 1992 and 1993 rate/start provisions; AB retroactivity findings without annulment, unresolved original texts and 1992–93 sector transitions recorded. Phase 145 recovers original September 1990 and February 1994 decrees, including sector delays; see [PRIMARY-SOURCE-AUDIT](PRIMARY-SOURCE-AUDIT.md). Phase 152 confirms April 1991 general rate and 1992 industrial cooperative transition dates; agriculture/forestry remains open. No new rates, no pension-specific sector applicability finding or official final-amount validation. |
| ORD-01 | 2026 ordinary calculation, three published MÁK examples 8A–C; 25 matching live synthetic cases | V, tested scenarios only | `pension.ts`, `net-earnings.ts`; `tests/pension.test.mjs`, `tests/oracle.test.mjs`; 8A final amount matches but intermediate total differs by 8 HUF. See [PENSION-ENGINE](PENSION-ENGINE.md), [ORACLE-TESTING](ORACLE-TESTING.md). Full date-version and table audit still open. |
| ORD-02 | 1992–93 historical monthly/daily ceiling transitions | D | `early-ceilings.ts`; published fixtures use confirmed eligible gross, and the live split-1992 probe is below cap. Phase 47 adds a documented MÁK-guide aggregate ceiling scenario to automatic simplified PDF preparation only; no verified monthly allocation or new independent match. Partial capped months and mixed above-cap allocations remain unresolved. See [ESTIMATION-MODES](ESTIMATION-MODES.md), [NET-EARNINGS](NET-EARNINGS.md), [PENSION-ENGINE](PENSION-ENGINE.md) and [UI-PREVIEW](UI-PREVIEW.md). |
| ORD-03 | 2026 minimum pension and low-average exception, Tny §20 and Vhr §11 | D | Local statutory tests; two live official form differences consistent with omission of these adjustments, not independent validation of the statutory amounts. See [LEGAL](LEGAL.md), [ORACLE-TESTING](ORACLE-TESTING.md). |
| ORD-04 | 2001 intermediate rounding, additional award-date versions, delayed increase rounding and incomplete supplementation/cap paths | U for open details | Preserve existing tests and explicitly block unsupported inputs. See [NET-EARNINGS](NET-EARNINGS.md), [PENSION-ENGINE](PENSION-ENGINE.md), [ROADMAP](ROADMAP.md). |
| BEN-01 | Selected historical contribution-only cases: confirmed 1990 pre-Flt categories (phase 122); 1992-03-01 onward in 1992; amended GYES regime 1996-04-15–1997; specified categories 1998–2000 | D | `historical-benefit-contributions.ts`; local tests, category/date confirmation required. This does not establish full netting. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md). |
| BEN-02 | Isolated GYES/GYET/jobseeker allowance 2013–2026 and GYED 2013–2024 | D | `benefit-netting.ts`; local synthetic tests, historical year-by-year audit and independent examples outstanding. See [BENEFIT-NETTING](BENEFIT-NETTING.md). |
| BEN-03 | 1991 unemployment contribution and January–February 1992 bridge | U for complete applicable interval | Primary 51/1991 §§9,19 recovered in phase 145; two intervening amendments checked without finding a rate change. Observed ratios and retrospective reporting investigated in phase 127. Phase 146 dated consolidated checkpoints confirm R. §302 before the April amendment and in December 1991 and February 1992; full effective-text chain, March 1991, due-date mapping and legacy field meaning not established. Phase 148 adds restricted explicitly confirmed 5% contribution-only windows; full automatic applicability remains U. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md). |
| BEN-04 | Historical GYES/GYET special tax reduction and 1991 unemployment tax classification; 2025+ GYED notional tax | U | Complete netting blocked in unresolved periods. Distinguish actual tax law from Vhr §15 treatment. See [BENEFIT-NETTING](BENEFIT-NETTING.md), [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md). |
| BEN-05 | GYES annual included-netting candidate, 1998–2000 income, 2026 award | D; candidate only | Tny §22(6), Vhr §§14(6),15(1–5); old Szja §34(b) and amendments, BEN-01. Use 7/8% ordinary pension deduction, general notional credits, omit special GYES tax reduction; full tax/credit/cap audit and independent validation unresolved. [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md), phase 115. No pension selection. |
| FAV-01 | Tny §22(2), including (h) concurrent earnings for categories (a)–(f) | D | `favourable.ts` compares one independently reviewed group with two complete annual alternatives. No official worked example yet. See [FAVOURABLE](FAVOURABLE.md). |
| FAV-02 | Legally permitted grouping of multiple benefit periods, mixed-year tax and divisor treatment, coverage/supplementation per alternative | U | Phase 57: 2026-09-27 Tny, 2026-07-01 Vhr, 1998 LXXVII §§3,20 and MÁK guidance rechecked; collective comparison is supported by professional commentary but exact legal grouping is unresolved. No automatic multi-year grouping or subset optimisation; synthetic discriminating test only. See [FAVOURABLE](FAVOURABLE.md). |
| FAV-03 | MÁK simplified earnings/divisor guides pp. 2/1; Tny §22(2)(b,h), §38(1)(c); 2026 award with isolated 2021–2025 GYES | D | Guide directly supports baseline exclusion. Detailed hypothetical full-year inclusion reuses BEN-02; precise category/base/day evidence required, no independent numeric or authentic-field validation. See [FAVOURABLE](FAVOURABLE.md). |
| FAV-04 | MÁK earnings/divisor guides pp. 2/1; Tny §22(2)(a,b,h); Flt §27(3); 2026 award, isolated GYET and ordinary jobseeker allowance 2021–25, GYED 2021–24 | D | Same BEN-02 rate/tax evidence; MÁK guide page images rechecked 2026-11-26. Exact category/base/date pair, full-year childcare or one 1–90-day ordinary jobseeker record; no mixed years, no independently reviewed flags. `benefit-baseline.ts`, `netAssumedBenefit`, synthetic PDF/unit tests. See [FAVOURABLE](FAVOURABLE.md), phase 55; no independent authority or authentic-field validation. |
| FAV-05 | MÁK earnings/divisor guides pp. 2/1; Vhr §§14(6), 15(1–3,6), 16(1); 2026 award with sequential wages and one 2021–25 benefit (GYED through 2024) | D | Same BEN-02/FAV-04 rates. Explicit hypothetical combined annual taxable netting and exempt-benefit addition, exact disjoint date pairs, full baseline coverage, no tax allocation or overlapping benefits. Guide images rechecked 2026-11-26; synthetic tests only, independent legal interpretation/authority and authentic-field validation outstanding. See FAVOURABLE phase 56. |
| FAV-06 | 2026 award preview, 1998–2000 exact disjoint GYES and ordinary wages | D; official exclusion guide, synthetic tests | Tny §22(2)(b,h),(10), §38(1)(c); MÁK earnings/divisor guides pp. 2/1; FAV-03/05. [FAVOURABLE](FAVOURABLE.md), phase 102: exclusion-only, below daily aggregate ceiling, recognised service retained, detailed historical included netting unresolved. No authentic or independent amount validation. |
| FAV-07 | 2026 award preview, benefit-only historical years 1990–1992 and 1997–2000 | D; legal exclusion and synthetic tests | Tny §22(2)(a,b,h),(10), §38(1)(c,e,f,g); MÁK divisor guide p. 1. Exact historical labels, fully reconciled service, no other reported income, exclusion-only; no historical duration inference or included netting. See [FAVOURABLE](FAVOURABLE.md), phase 103. Authentic preparation outcomes and independent amounts pending. |
| FAV-08 | 2026 award preview, broad historical unemployment service label 1990–1992 | D; synthetic only | Tny §22(2)(a,h),(10); MÁK divisor guide p. 1; original 1991 IV §§36,43(3) distinguishes umbrella benefits and allowance. Exact broad insurance label supports exclusion only, compatible with specific contained allowance payments. Historical subtype/rate, field semantics and independent amount validation pending. See [FAVOURABLE](FAVOURABLE.md), phase 106. |
| FAV-09 | Historical GYES annual alternatives in conditional comparison, 1998–2000 | D; research-only | BEN-05, FAV-02/06/07, ORD-34/36; old judgment Mfv.10.883/2006/6 as historical context only. Local complete annual candidates, no grouping or change to monthly result. [FAVOURABLE](FAVOURABLE.md), phase 115. |
| FAV-10 | Conservative upper bound for complete disjoint benefit alternatives, 1988–2025 inputs, 2026 award preview | D; research-only | Tny §22(2),(4),(6),(9),(10); Vhr §§14(6),15,16(1); [FAVOURABLE](FAVOURABLE.md), phase 116. Exact ratio test using complete assumed annual gross, unchanged service/coverage, no selection, missing or clipped amounts unknown. Synthetic validation only; historical netting and grouping remain unresolved. Phase 118 retains the gross bound and adds a conditional zero-PIT contribution-stage bound using reconciled BEN-01/BEN-05 research candidates; phase 120 adds a conditional inverse PIT threshold for an isolated full-year 1997 GYED trace, not a verified taxable classification or gross ceiling. Phase 121 adds conditional daily threshold conversions and documents the preserved GYED amendment chain, without a statutory cap. No evidence promotion. |
| ORD-05 | Ordinary insured nonemployee relationships; reviewed 1995/96, 1997–2004 standard entrepreneur/insured mandate, selected 2005–09, 2010–19 standard entrepreneur/insured mandate and 2020 H2–2026 standard regimes | D | `ordinary-insured-contributions.ts`, `net-earnings.ts`; dated sources and synthetic integration tests in [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md). Reviewed form, multiple distinct independently reviewed annual income components, unconfirmed PDF base draft and explicitly reviewed JENYI salary draft available; phase 50 adds a narrow standard-rate 2021–26 reported-base simplified scenario (ORD-09); full amendment audit and independent authority result still pending. |
| ORD-06 | Vhr §16(1)–(4), post-1996 concurrent ordinary insured earning days, 2026 award preview | D | Reviewed interval counting and conservative, unconfirmed day-only PDF drafts; no automatic relationship identity, benefit handling, ceiling allocation or contribution exemptions. See [DIVISOR-DAYS](DIVISOR-DAYS.md). |
| ORD-07 | Historical concurrent 36-hour contribution exemptions, separate entrepreneur levy and base rules | D payroll sources; U pension application | [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md); January–August 2006 gap and 2012 transition documented; no executable deduction change or independent pension example. |
| ORD-08 | 1994–2012 daily ceiling aggregate for ordinary employee PDF baseline, 2026 commencement | D | Existing daily values checked against MÁK earnings guide pp. 1–2; 1993 VIII §29, 1996 LXXXVII §12, 1997 LXXX §24 support annual daily-ceiling framework; narrow paid-days assumption, not general ceiling-day or mixed-income allocation. Local synthetic tests only; full amendment audit and independent above-cap checks pending. See [ESTIMATION-MODES](ESTIMATION-MODES.md). |
| ORD-09 | Automatic simplified reported nonemployee base, 2021–2026, 2026 commencement | D | Tny §22(1)(b–c), Tbj 2019 CXXII §§23,25, Vhr §16 and MÁK annex 2 (visually verified); standard common-rate assumption for unmixed insured company-member and mandate records, not verified taxable eligibility. `reported-base-baseline.ts`, synthetic tests, [ESTIMATION-MODES](ESTIMATION-MODES.md). No independent authority result. |
| ORD-10 | Automatic simplified reported nonemployee base, 2013–2019, 2026 commencement | D | ORD-05 historical standard regimes, MÁK earnings entry guide pp. 1–2 and annex 2 p. 1 (images rechecked); uncapped record-only assumption, simplified 18.5% with trace of distinct 17% standard mandate rate. `reported-base-baseline.ts`, synthetic tests, [ESTIMATION-MODES](ESTIMATION-MODES.md). No independent authority result or confirmed detailed regime. |
| ORD-11 | First assumed detailed mandate refinement, 2013–2019, 2026 commencement | D | Same ORD-05/ORD-10 sources; Tbj 25/A(a), 5(1)(g), 19; Tny 22(6)(a). No new rate. `assumedMandateBase` is a subset of annual regular gross, not reviewed income. Explicit standard-regime and payment-year assumption; no official detailed comparison. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 52. |
| ORD-12 | Uncapped concurrent ordinary PDF preparation, 2013–19 and 2021–26, 2026 commencement | D | ORD-06, ORD-09–11; Tny §43(1), 2026-07-01 version checked 2026-11-26, supports counting each service period once. Reconcile fully recognised calendar union to statement, verify all overlapping years; use conservative Vhr §16(3) divisor draft and sum regular wages and eligible assumed reported bases. No new rates or confirmed regime; explicit assumptions and exclusions in [ESTIMATION-MODES](ESTIMATION-MODES.md). Unit and synthetic PDF tests only; independent authority and field validation outstanding. |
| ORD-13 | 2020 sequential reported nonemployee bases and assumed H1 mandate refinement, 2026 commencement | D | 1997 LXXX §§18,19,25/A, 2019 CXXII §§24–25,97,99–100, MÁK annex 2, 61/2020 and 2020 LVIII relief caveat. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 58. Baseline 18.5%, explicit old-law subset assumption 17%; crossing records keep baseline, no inferred payment dates or verified regime. Unit and synthetic PDF tests only; independent pension validation outstanding. |
| ORD-14 | Simplified reported nonemployee bases, 1997–2012, 2026 commencement | D | ORD-05, MÁK earnings guide pp. 1–2 and annex 1 (page images rechecked), Tny §22, historical daily ceiling provisions; generic exported field not proven capped. Accept unchanged under explicit eligible-base/paid-day assumptions if aggregate within ceiling; no inferred detailed rates or actual contribution reconstruction. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 59. Unit and synthetic PDF tests only. |
| ORD-15 | Shared ceiling check for concurrent ordinary income, 1997–2012, 2026 commencement | D | 1996 LXXXVII §12, 1997 LXXX §§24,31 historical versions, ORD-06/08/12/14. Fully paid uniquely matched periods; combined reported amounts must fit single daily limit times unique insured days. No allocation, clipping or detailed historical exemptions. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 60; synthetic tests only, independent legal/field validation outstanding. |
| ORD-16 | Explicit 1996 JEL primary company-member base; 2026 commencement | D | Tny §22(1)(a), Vhr §14(2), 48/1992 Korm. §62 and 39/1993 annexes; ORD-05 standard 1996 rate and existing daily ceiling. Narrow matched nonoverlapping reported-base assumption only, no primary selection from competing occupations. See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md); original 1990 text not verified as 1996 consolidation, synthetic tests only. |
| ORD-17 | Matched JENYI salary-shaped records, 1994–1996; 2026 commencement | D | 39/1993 Korm. annex 4 points 3–8, Tny §22(1)(a), Vhr §14(2), ORD-08/16. JENYI is a reporting form, not a regime. Explicit simplified primary-wage assumption for complete disjoint employee insurance and salary periods within aggregate ceiling. No invented hours, actual deductions or independent confirmation. Synthetic tests only; see [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), phase 62. |
| ORD-18 | Matched salary-shaped JENYI, 1992-03-01–1993-12-31; 2026 commencement | D | ORD-02/17; ÁSZ 25025 annex III p. 19 confirms source interval; shared early aggregate ceiling helper, separate uncapped Jan–Feb 1992 employee wages, no clipping of JENYI or partial capped months. Synthetic tests only, independent validation pending; see [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), phase 63. |
| ORD-19 | Explicit matched JEL, 1992–1995; 2026 commencement | D | 1992 IX §49(3), T. §103/E(3)–(4); 1993 VIII §§30, 39(1); ORD-02/08/16. Separate 1992 company-member ceiling, not uncapped Jan–Feb wages; 1993 MÁK-style aggregate assumption; no allocation or clipping. Earlier 240,000 HUF regime lead not yet fully audited. Synthetic tests only; see [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), phase 64. |
| ORD-20 | Explicit matched JEL, 1989-07-01–1991-12-31; 2026 commencement | D | 116/1988 MT §§79,81,97; 147/1989 MT §§40,42,57; 89/1990 MT §§374,377,442,487 and amendment notes; 1992 IX §49(3); ORD-16/19. 20,000 HUF per complete paid month, one insurance interval per year, no allocation or clipping. Synthetic tests only; see [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), phase 65. Full exception and field audit outstanding. |
| ORD-21 | Matched sole-proprietor reported bases, 1997–2012; 2026 commencement | D | 1996 LXXXVII amendments to T. 103/D; 1997 LXXX §§29–30 and selected §29/A versions; 2012 CXLVII §30(3); ORD-14 and MÁK methodology. Pre-KATA, not proof of ordinary regime; preserve matched bases within aggregate ceiling, no detailed deduction. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 66. Synthetic tests only; independent validation and full exception audit outstanding. |
| ORD-22 | Matched isolated sole-proprietor bases, March 1992–1996; 2026 commencement | D | 1992 IX §49(4); 1992 XLVIII; 1993 VIII; 1995 XII §11; 73/1995 AB; 1995 CXVIII §§13,27. Distinct 1992 transitional monthly limit; ordinary 1993–96 monthly limit with general ceiling guard, primary status assumed, no clipping or detailed deduction. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 67. Synthetic tests only; full exception audit and independent validation outstanding. |
| ORD-23 | Public-employee category aliases; 2026 preview | D | 1992 IX §2 (T. §10(1)(a)), 1997 LXXX §5(1)(a), 2019 CXXII §6(1)(a). Exact parser hints only; all existing income and coverage checks retained. Broader contractual labels and EKHO remain unsupported. See ORDINARY-INSURED-INCOME and PDF-IMPORT, phase 78. |
| ORD-24 | Contractual insurance eligibility diagnostics; 2026 preview | D | Old Tbj. §§5(1)(g),9; new Tbj. §§6(1)(f),12; 2025 LXXXIII §§64–65,71; Tny §22(1)(b). See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md). Exact broad category hint and missing matched insurance coverage warning only; no automatic threshold, exclusion or special-regime decision. Synthetic tests only; full amendment and field audit outstanding. Phase 274 adds a conditional money-only mandate absence-envelope scope and conservative reduced historical window reference; actual eligibility and payment dates remain unresolved. See CONTRACTUAL-ELIGIBILITY phase 274. |
| ORD-25 | EKHO statutory gross pension base and explicit regime diagnostic; 2026 preview | D gross rule/diagnostic; U field mapping and automatic netting | 2005 CXX §§13–14; Tny §22(1)(g), (6)–(7), (10); 2007 CXXVI §419(2); NAV 0808-12 instructions pp. 107–109 (images checked). 50% in 2006–07, 61% from 2008 for qualifying 15%-EKHO base; no second reduction or inferred eligibility. Phase 164 adds an opt-in 2015–21 original-base/5.5% netting hypothesis; phase 169 extends it to 2014 with explicit separate-payment assumptions; phase 175 extends it to 2013 with an additional explicit unpaid-leave divisor assumption and unchanged recognised service, not verified legal support. See [EKHO](EKHO.md). Synthetic tests only; authoritative mapping and independent validation outstanding. Phase 274 extends the conditional original-base component to exact ordinary absence envelopes with reduced historical window/union screens, not verified legal allocation. See EKHO phase 274; no evidence promotion. |
| ORD-26 | Explicit pension-contributory exempt bonuses, 1988–90 ordinary wages, 2026 preview | D PDF mapping; published 1988 annual netting checkpoint matched | Tny §22(1)(a), (6)–(7); Vhr §15(1–3), (4)(a); MÁK earnings-entry guide p. 1, calculator glossary, 2026 examples p. 6. Combine exempt gross cells only in otherwise usable employee wage rows; preserve raw fields and days, no new rate. [EXEMPT-BONUSES](EXEMPT-BONUSES.md); authentic populated source columns and complete original historical law audit outstanding. |
| ORD-27 | Same-family overlapping earnings, 1988–commencement, 2026 preview | D guard and conditional preparation; U source identity | Tny §§22(1)(a–b),22(10),43(1); Vhr §16; MÁK reconciliation guidance; NAV 08E administrative identifier guidance is context only, not a substantive legal source. Preserve sources; no automatic aggregation, deduplication or omitted-year fallback. Phase 165 permits an explicit 2002–03 distinct-payment hypothesis within the aggregate cap; phase 169 adds a separate 2014 combined EKHO scenario. No independent validation. [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md); phase 218 original reporting manuals establish local replacement/export semantics, not authority PDF provenance; phase 224 extends the explicit distinct-payment hypothesis to the narrowly matched uncapped 2019 nested-wage shape (two full-month anchors, no extra days); authentic relationship and correction provenance unresolved. Phase 265 reuses scoped distinct-wage accounting in standalone, mandate and EKHO preparation for uniquely anchored post-1996 absence-free cases; D/U unchanged. Phase 270 permits a separately scoped money-only wage envelope spanning exact reconciled absences of one owner, subject to a nonempty paid part and reduced historical reference; payment dates and identity remain unresolved. See OVERLAPPING-EARNINGS phase 270. |
| ORD-28 | Separate contribution-liable profit sharing in ordinary wage rows, 1988–1991; 2026 preview | D assumed preparation | Tny §22(1)(a),(6)–(7); Vhr §15(3)(a–b),(f); MÁK earnings-entry guide. Combine with taxable nonregular earnings; no new rate or days. [PROFIT-SHARING](PROFIT-SHARING.md); historical PDF field semantics and independent validation outstanding. |
| ORD-32 | Isolated exact partial-month sole-proprietor bases, 1994–1996; 2026 commencement | D | ORD-22; 73/1995 AB reasoning II.3 and III.2 (monthly/annual and daily limit), MÁK ceiling table. Conservative combined aggregate guard, not monthly settlement or verification of actual eligibility. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 103. Synthetic tests only. |
| ORD-33 | Sequential JENYI/JEL income in 1996, 2026 award development | D for scenario; U for actual primary status and uncovered days | Tny §22(1)(a),(4)–(6),(10); Vhr §16(1); 39/1993 Korm. reporting rules; ORD-08/16/17. [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), phase 107. Explicit hypothetical selection only, disjoint insurance, both reported bases and paid spans, gap not zero, service unchanged; synthetic tests only, automatic and release gates unchanged. |
| ORD-34 | Conditional mixed wage/mandate/GYES scenario in 1998, 2026 award development | D for scenario; U for actual mandate eligibility and cap settlement | Original Tbj §§5,24,26,31,32; 1997 CXLVI §47; Tny §22, §39, §43; MÁK ceiling and earnings guides; [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md), phase 108. Explicit aggregate regular-only scenario, GYES excluded, unique wage days and combined cap, no actual allocation or detailed deductions. Synthetic only, automatic and release gates unchanged. |
| ORD-35 | Assumed historical entrepreneur deduction, 1995-04–12 sole proprietor and 1996 primary company member; 2026 development comparison | D | ORD-05/16/22/32/33; old T. 103/D and 103/E, 73/1995 AB II.3, 1995 CXVIII §§11,27, 1995 CXXIV §13, Tny §22(6). Reuse 10% rate only on separately identified eligible reported base; payment dates, same base, primary occupation and no special rules assumed. Existing 1995 tax credit convention, cap/divisor/service and baseline retained. Synthetic engine equivalence only; full audit and independent detailed result pending. [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 113. |
| ORD-36 | Standard assumed mandate deduction in the confirmed non-clipped mixed 1998 scenario; 2026 development comparison | D | ORD-07/34; original old Tbj §§19,24,31,32,57, 1997 CLIII §§40,57, 1998 LXVII §22, Flt §41 as amended by 1995 CXXIV §13, Tny §22(6). Reuse 10% standard rate; no 36-hour exemption assumed (7% alternative not enabled); unchanged combined gross, cap, days and benefit exclusion. Clipped allocation remains fallback. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md), phase 114. Actual eligibility, hours, payment, base and full amendment audit/independent validation unresolved. |
| FUT-01 | 2027 award rules and coefficients | U | Parliamentary adoption/draft recorded, final promulgation and implementing rules not verified in this baseline; no 2027 engine enabled. See [2027-CHANGES](2027-CHANGES.md). |

## Rule change record (required for new or changed rules)

Use this checklist in a detailed research document or register entry. Mark unknown items explicitly.

```text
Rule ID / scope:
Award-date applicability and transition provisions:
Historical income/payment date range (inclusive/exclusive stated):
Benefit or employment category; special regimes/exclusions:
Primary source, section/annex, effective version and retrieval date:
Amending/repealing acts and transition checks:
Formula, units, rounding, and treatment of missing data:
Implementation module and exact boundary conditions:
Independent evidence (source, inputs, date, outputs compared, differences):
Local regression tests (before/on/after transition, unsupported cases):
Evidence level and unresolved questions:
Release implications:
```

For annual data packs also record the source edition, table/row and file checksum where available. Retain synthetic input and observed result as separate records. Never commit a real person's pension records or a link to such records. External sources are development references only, never fetched by the application.

## Release review

Review all documented and unresolved rules that can affect a supported result; restrict unsupported inputs rather than relaxing the gates. An independent pension-law review, complete privacy/security verification and browser checks remain mandatory under ROADMAP. Neither a V label nor successful automated tests alone authorises a public release.

Phase 104 research entry **SRV-19 (D)**: missing service and unregistered earnings evidence, 2026 award scope. Tny §§22(4),(5),(10),38(1)(d),41,43(1)–(3),96/B; MÁK reconciliation and service guidance. See [MISSING-EARNINGS](MISSING-EARNINGS.md). No new automatic missing-wage fallback or service additions; complete effective-date audit and independent missing-earnings outcome remain open.

Phase 128 **ORD-37 (D)**: isolated standard historical reported-base detailed
assumption, 1997–2012 income (full-year supported windows only), 2026 award
preview. Inherits ORD-05/14, ORD-35/36, Tny §22(6), the existing old Tbj/Flt
source and transition records in [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md).
No new legal rate or historical window; see that document's phase 128 table
and exact exclusions, implementation, synthetic tests and unresolved audit.
No independently verified payment dates, common bases, exemptions or pension
amount; no evidence or release-gate promotion.

Phase 129 **ORD-38 (D)**: isolated partial historical standard-regime
reported-base assumption, 2009 H1 entrepreneur and 2010-01-11–2010-12-31
mandate, 2026 award preview. Reuses ORD-05/14/37; see
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 129 for exact
inclusive windows, 2009 XXXV §33, 2009 LXXVII §§113,116,223 and old Tbj
§§19,25/A, restrictions and regression checks. No new legal rate, verified
payment date, independent pension outcome or release-gate promotion.

Phase 130 **ORD-39 (D)**: sequential same-rate company-member/insured-mandate
reported-base assumption, each full calendar year 1997–2004, 2026 award
preview. Inherits ORD-05/14/37 and Tny §22(6), Vhr §15; see the existing
1997–2004 old Tbj/Flt source chain and phase 130 in
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md). No new statutory rate
or effective window. Complete disjoint matched source coverage and unchanged
aggregate capped gross; combined annual rounding is an existing scenario
convention, not independently verified. Synthetic tests only; payment dates,
common bases, exemptions, cap settlement, independent pension outcome and
release gates remain unresolved.

Phase 131 **ORD-40 (D)**: sequential different-rate company-member/insured-mandate
reported-base assumption, full calendar payment years 2011 and 2012, 2026
award preview. Inherits ORD-05/14/37/39, Tny §22(6), Vhr §15 and the historical
Tbj §§5(1)(g), 19, 24, 25/A(a), 27, 29, 31 source chain and transitions in
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 131. No new
statutory rate/window. Separate regime totals rounded once then combined
for annual tax; no allocation of capped/clipped or overlapping records.
Synthetic arithmetic only; common bases, payment dates, exemptions, cap
settlement, independent legal/numeric validation and release gates remain open.

Phase 132 **ORD-41 (D)**: standard concurrent wage/mandate assumption, full
calendar payment years 2011 and 2012, 2026 award preview. Inherits ORD-05/07/14/36/40,
Tny §22(6), Vhr §15; historical Tbj §§5,18,19,24,25/A,31,65 and 2011 CLVI
§§216,218(2) point 18, see [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md)
phase 132. No new rate, exemption, verified eligibility or cap allocation.
Reuse existing non-clipped matched concurrent bases and unique divisor days;
2011 no 36-hour exemption assumed, 2012 no old-law January bridge assumed.
Actual payment, working hours, common bases, cap settlement, pension-specific
exemption interpretation, intermediate rounding and independent validation
remain open. Simplified/export and public gates unchanged.

Phase 133 **ORD-42 (D)**: conditional concurrent wage/mandate standard
rates, 1997-01-01–2004-12-31 (each full calendar payment year), 2026 award
preview. Inherits ORD-05/07/14/36/39/41; Tny §22(6), Vhr §15, historical
rate sources in [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md),
1996 LXXXVII and Tbj §§24,31,32 / 1998 LXVII §11 in
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) phase 133. No new
rate or verified exemption; standard assumption only for unchanged matched
bases and unique days. 36-hour payroll exemption and 1997 transition disclosed;
pension application, actual payment, common bases, cap settlement,
intermediate rounding and independent validation unresolved. Simplified/export
and public gates unchanged.

Phase 134 **ORD-43 (D)**: standard isolated insured mandate, full calendar
payment years 2005–2009, 2026 award preview. Tny §22(6)–(7), historical Tbj
§§5,19,24, Flt §§41,46/B and amendment sources in
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 134. 2006 health
4.6% is the pension-specific statutory override, not a historical payroll
rate. No employee or entrepreneur levy under the standard mandate assumption.
New shared windows, existing non-clipped isolated preparation, explicit
manual category where ambiguous. Concurrent and sequential distinct-rate
cases not broadened. Independent category-specific legal/award validation,
payment dates, exemptions, common bases and rounding unresolved. Simplified
input/export and release gates unchanged.

Phase 135 **ORD-44 (D)**: conditional concurrent wage/mandate standard rates,
2005-01-01–2009-12-31 (each full calendar payment year), 2026 award preview.
Inherits ORD-07/41/42/43; Tny §22(6)–(7), Vhr §15, historical rate sources
in [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 134 and
2005 CXIX §202 / 2006 LXI §§137,148,251 in
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) phase 135. No new
rates or inferred exemptions. Standard 2006 pension-specific override and
historical exemption changes disclosed; unknown hours, payment dates, common
bases, cap settlement, rounding and independent validation unresolved.
Unchanged simplified input/export, benefit exclusions and public gates.


Phase 136 **ORD-45 (D)**: standard isolated entrepreneur, 2006-01-01 through
2006-12-31, 2026 award preview. Tny §22(6)–(7), Flt §46/B(1) as amended
by 2005 XXVI §47, 2005 CV §15 and 2005 CXIX payment/base amendments,
2006 LXI §137, MÁK annex 2. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md)
phase 136 for sources, corroboration and exclusions. 17.1% pension-specific
standard common-base deduction; not the historical payroll rate. Existing
reviewed and conditional isolated paths reuse the full-year window. No
exemption inference, mixed entrepreneur extension or 2009 H2 allocation.
Independent legal/award validation, common bases, actual payment dates and
rounding unresolved. Simplified inputs/export and public gates unchanged.

Phase 137 **ORD-46 (D)**: sequential different-rate company-member/insured
mandate, full calendar payment years 2005–2008, 2026 award preview. Inherits
ORD-05/14/37/40/43/45; Tny §22(6)–(7), Vhr §15, historical Tbj §§5,19,24,27,29
and Flt §46/B, 2005 XXVI §47 and 2006 LXI §137 source chains in
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phases 134,136,137.
No new statutory rate/window or eligibility confirmation. Existing disjoint
non-clipped component matching and separate regime rounding, one annual
notional PIT; 2006 health override in both components. Actual payment dates,
common bases, exemptions, cap settlement, rounding and independent legal/
award validation remain unresolved. Simplified/export and gates unchanged.

Phase 138 **ORD-47 (D)**: conditional disjoint wage/insured mandate preparation
and standard separate deductions, full payment years 1997–2009 and 2011–2012
(2026 award preview). Inherits ORD-41/42/43/44, Tny §22(6)–(7), Vhr §§15–16,
historical Tbj source chains in [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md)
phases 132,133,135,138. Newly supports previously blocked mixed source years,
not a new statutory rate. Complete disjoint records and unchanged aggregate
ceiling only; 2010, partial document years, unpaid and ambiguous records
excluded. Simplified employee-rate input/export, detailed category rates,
annual PIT and unchanged recognised-day fallback for amount service. Actual
payment dates, exemptions, common bases, cap settlement, rounding, mixed
proportional service and independent legal/award validation unresolved.
Existing prepared cases and release gates unchanged.

Phase 139 **SRV-20 (D)**: conditional separate proportional-service calculations for one exactly matched disjoint wage and insured mandate period, 1999–2009 and 2011–2012 income, 2026 awards. Tny §39(1) (2026-09-27), Vhr §56(1)–(2) (2026-07-01), SRV-01/13, ORD-47 and MW-01; see [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 139. Separate rounding and general minimum/base/applicability assumptions; old Tbj §5(1)(g) plausibility guard does not adjudicate monthly eligibility. Synthetic regression only. Entitlement, divisor and earnings unchanged; both estimates/export share the reduced amount-service multiplier. 1997/98, multi-record, low mandate and concurrent service fallback; authentic fields, exceptions and independent grouping/amount validation unresolved.

Phase 140 **SRV-21 (D)**: extend SRV-13 isolated mandate proportional service to 1999–2012 income (2026 awards), including already prepared 2010 bases independently of the netting transition. Tny §39(1) (2026-09-27), Vhr §56(1)–(2) (2026-07-01), old Tbj §5(1)(g), MW-01, SRV-20; see [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 140. Exactly matched ordinary single interval, complete base, general minimum and 30% aggregate plausibility assumption; no re-adjudication of insurance. Synthetic regression only. Amount-service multiplier/export may change; entitlement, divisor, coverage, netting and benefit exclusions unchanged. 1997/98, 2020+, multi-record and special cases retain fallback; authentic fields, exceptions and independent validation unresolved.

Phase 141 **SRV-22 (D)**: extend the isolated ordinary mandate amount-service scenario to 2020–2025 income for 2026 awards. Old Tbj §5(1)(g), new Tbj §6(1)(f), §27(2), §104(7) (original and 2025-07-01 versions); Tny §39(1) (2026-01-01 and 2026-09-27), Vhr §56(1)–(2) (2026-07-01), MW-01; see [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 141 for exact sources and assumptions. No ordinary mandate employment-floor adjustment or income allocation. Synthetic tests only; 2026 long-term mandate under new Tbj §6(1)(l) and the absence of that point from Tny §39(1) documented, implementation unresolved (U). Existing release gates unchanged.

Phase 142 **SRV-23 (D)**: exactly matched isolated ordinary mandate service for 1997 income, 2026 award preview. 1996 LXXXVII §§1(2), 8, 27(1),(3); 203/1996 §§3,18–19 (old R. §§8,126,126/B); 239/1996 §§2(1),3(1)–(2); current award Tny §39(1), Vhr §56. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 142. 30% guard is not a historical insurance rule; general wage, ordinary classification, complete reported base and no special rules assumed. 1998 original minimum-wage text still U (MW-01); mixed and split records unchanged. Synthetic tests only; independent validation and public release gates unchanged.

Phase 143 **SRV-24 (D)**: exactly matched isolated ordinary mandate service for 1998 income, 2026 award preview. Original Tbj §5(1)(g), 223/1997 §§2(1),3(1)–(2), current Tny §39 and Vhr §56; [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 143. General MW-01 reference confirmed; sector exception, actual eligibility, base semantics and independent validation unresolved. No new rates or mixed/2026 paths.

Phase 144 **SRV-25 (D for ordinary scenario; U for long-term preparation)**: extend SRV-13/21–24 to exactly matched ordinary 2026 mandate income before the supported award date. Tbj §§6(1)(f),(l),27(2)–(3) (2026-01-01 and 2026-10-01), 2025 LXXXIII §§64–65,71,119(3), Tny §§22(1)(b),(c),(h),37–39 (January/September 2026), Vhr §56, 426/2025 §2(1); see [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 144. Conditional label, base and general minimum assumptions; no inferred registration or long-term floor. Synthetic tests only; independent validation and public release gates unchanged.

Phase 145 **source audit (MW-01, BEN-03, SRV-20/23/24)**: recovered original 1/1990 MüM, 14/1994 Korm. and 51/1991 Korm. in NJT through legislative links; checked selected related amendments and documented outstanding GYED/mandate evidence and retrieval failures in [PRIMARY-SOURCE-AUDIT](PRIMARY-SOURCE-AUDIT.md). These are targeted primary-source upgrades, not independent calculation validation or a complete amendment audit. BEN-03 remains U for a complete executable interval; no engine, release-gate or V-level changes.

Phase 146 **local historical source archive (BEN-03 and preserved GYED)**: [catalogue and integrity manifest](legal-sources/README.md) identify seven primary-source PDFs and three date screenshots, retained outside Git. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md) for the dated checkpoints and unresolved conditions. No executable changes, evidence-level promotion or release-gate change.

Phase 147 **FAV-10 / BEN-04 (research only)**: local NJT-06 pp. 15,17–18,57,64–65 and NJT-07 pp. 3,11–12,38 support a branch-specific preserved GYED base audit and ordinary taxable classification hypothesis. Add a partial-gross inverse tax threshold to the existing isolated full-year 1997 GYED family research scenario; compute one annual tax bound before subtracting known gross. No inferred ceiling, rate, payment, group selection, pension change or evidence promotion. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md), phase 147.

Phase 148 **BEN-03 (D for narrow contribution-only cases; U for full schedule/automatic netting) / BEN-04 (U)**: NJT-02/03/04/05, R. §302(1),(4), 51/1991 §§9,19(3), 1992 IX §§22,49; explicit liability confirmation and conservative same-year payment windows. NJT-08/09, T. §§103,103/A(2) point 1,103/B(1),(7)–(8), R. §131(1)(c), current Tny §§22(2)(b),38(1)(e) support the preserved-GYED contribution-base audit, not a verified GYED rate or registry interpretation. See HISTORICAL-BENEFITS phase 148. No change to pension selection or V status.

Phase 149 **BEN-04 / FAV-10 (conditional research only)**: NJT-10/11, 1989 XLV §§37,39/A,67 point 37 confirm the historical 1991 bands and specific old-category monthly credit. New Flt classification and intervening effective snapshot remain open. Vhr §§14(6),15(2)–(5) gives the annual notional credit independently; add a conservative conditional wholly taxable 1991 sensitivity to the existing partial unemployment family threshold (no contribution deductions, other years gross-only). NJT-12 corroborates the 1997 GYED PIT audit. See HISTORICAL-BENEFITS phase 149 and the local source catalogue. No evidence promotion, automatic inclusion or pension result change.

Phase 150 **BEN-04 / FAV-10 (conditional research only)**: NJT-13 confirms the remaining 1991 PIT snapshot; NJT-14/15, 1991 XC §§29(1)–(2)(a),37(1),60(1) support ordinary 1992 unemployment taxation and the existing bands. Vhr §§14(6),15(2)–(5) supports conditional 366-day annualisation and no specific 1992 notional credit. The new isolated ordinary-allowance sensitivity omits contributions, preserves existing diagnostics, and uses the existing unresolved unemployment budget. See HISTORICAL-BENEFITS phase 150 for monotonicity, exact conditions and tests. Payment-year mapping, full amendment chain, rounding validation, benefit grouping and actual amounts remain unresolved; no evidence promotion or release change.

Phase 153 **FAV-10 (conditional research only)**: mathematical sufficient test for unions of whole annual alternatives and independent 1990–1992 remaining gross/day thresholds using the same phase 149–150 conditional tax functions and guards. See FAVOURABLE phase 153. No new legislative interpretation, evidence promotion or release change.

### Phase 156: recent ordinary employment scenario

D, synthetic-only preparation; no new statutory parameter or promoted evidence
level. For 2025-01-01–2026-12-31 ordinary employee income before a supported
2026 award, reuse ORD-01/06, SRV-01/03 and MW-01: Tny §§22,39, Vhr §§15,16,56,
Tbj §27(2)–(3), with dated source versions and outstanding award-date audit in
[PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md). Restrict to complete paid
months in one uninterrupted relationship, gross assumed to be the entire
ordinary pension base and above the scenario's minimum/base guards; no floor
synthesis or exceptions. The new input path aggregates once per year and
reuses existing netting and proportional-service arithmetic. See
[ESTIMATION-MODES](ESTIMATION-MODES.md), phase 156, for exclusions and tests.
No independent authority result, authentic-input certification or release
approval.

Phase 168 **SRV (D, conditional)**: 2009 full-year ordinary wage plus exact
unpaid leave, 2026 award preview. 2008 CII §53(1), 2007 CXXVI §227(2)
(old Tbj §24(3)), archived 0908 instructions p. 91, SRV-01/05, ORD-08,
MW-01. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md), phase 168. No new rates;
conditional paid-day cap check, no above-cap allocation or low-pay service
inference, explicit opt-in, synthetic tests only. Full historical version
chain and independent official validation outstanding.

Phase 170 **SRV (D, conditional)**: 2007 single full-year ordinary wage,
explicit unpaid leave and one unidentified non-earning interval. 2006 CXXVII
§55(1) establishes the daily cap; original old Tbj §24(3) supports the
non-contributory-day exclusion hypothesis, but exact 2007 effective text
and exceptions remain outstanding. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).
No classification or eligibility claim from matching counts alone; explicit
opt-in, guarded preparation and synthetic tests only.

Phase 171 **ORD-42 / SRV (D, conditional)**: 2004 full-year ordinary wage,
concurrent mandate and exactly reconciled unidentified non-earning absence,
2026 award preview. 2003 CXVI §51(1) establishes the daily cap; original
old Tbj §24(3) supports the conditional non-contributory-day exclusion,
with exact 2004 effective text/amendments and exceptions outstanding.
Reuse phase 133/167 standard deductions and phase 170's explicit absence
hypothesis without parser reclassification. See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md),
phase 171. Synthetic tests only; independent official validation pending.

Phase 172 **ORD-38 / ORD-42 / SRV (D, conditional)**: 2010 ordinary wages
and bonus, concurrent other-work base, exact unpaid-leave reconciliation,
2026 award preview. 2009 CXXX §70(1) sets daily ceiling; 2009 LXXVII
§§113,116,223 and old Tbj §§19,25/A delimit the assumed mandate payment
window, 2010-01-11–2010-12-31. See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md),
phase 172, for the distinct-payment, no additional earning days during leave,
reduced cap and eligibility hypotheses. Explicit marker and synthetic tests
only; no new rate, verified payment date, independent official validation or
public release approval. Effective cap-reduction rules and day ownership
remain unresolved for overlapping contractual reporting periods.

Phase 174 **ORD-38 / ORD-42 / SRV (D, conditional)**: extend phase 172's
2010 income / 2026 award preview to positive recognised-day counts below the
calendar span less explicit leave. Assume residual days are non-earning and
cap-excluded, use recognised days as conditional divisor and annual cap days,
check the mandate ceiling under worst-case residual overlap and retain the
stricter documented-leave wage minimum. Tny §22 / Vhr §16 are context for
separate service and divisor concepts, not proof of the residual-day treatment.
See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md), phase 174. No new
verified legal rule or effective interval, no evidence promotion; dates,
classification, effective historical cap settlement and independent official
validation unresolved. Synthetic tests only; release gates unchanged.

Phase 176 extends ORD-25 (D for conditional preparation, U for authoritative
netting and source semantics) to a restricted 2012 capped EKHO/wage/absence
shape. See [EKHO](EKHO.md): 2005 CXX §§4(2),9(1), 2011 CLXXXVIII §55(1),
Tny §22(1)(g), (6), (10), Vhr §16, existing ORD-08 and MW-01. The original
base ceiling screens, separate divisor/service, standard payment-year
assumption and hypothetical netting are not independent legal validation.
No evidence promotion or public release approval.

Phase 177: conditional 2011 combined EKHO/mandate/employee/leave preparation
only, 2026 awards. See [EKHO](EKHO.md), 2010 CLXIX §58(1), 2005 CXX §§4(2),
9(1),(3) historical text and existing ORD-41. Full effective-date/exception
and cap-settlement audit, independent eligibility and netting validation
remain open. No evidence promotion or release gate change; synthetic tests.

Phase 179 extends ORD-18 only as an explicit conditional scenario (D), not a
verified statutory preparation. See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md),
phase 179, for the 1993 sickness-day and reduced aggregate ceiling assumptions,
1993 VIII §29/§39, tests, exclusions and independent validation gaps.

Phase 180 (ORD-18, D): restricted conditional 1993 partial-month ceiling
screen, based on 1992 IX §21 (T. §103/B(3)–(5)), 48/1992 §43 and the existing
1993 VIII transition. See PRIMARY-OCCUPATION phase 180 for assumptions,
synthetic boundary tests and unresolved actual monthly allocation. No statutory
engine or release-gate change.

Phase 200: historical agricultural cooperative membership (D for source
recognition and guarding; U for earnings preparation). Vhr §§17,40,43,
2026-07-01 consolidated text; historical transition leads and limitations in
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md). Keep recognised service,
ten-hour workdays and earnings divisor separate. Both modes remain blocked
for unresolved membership/positive workday evidence. Synthetic tests only;
no new statutory formula, evidence promotion or release-gate change.

Phase 201: original 89/1990 MT §§99,305, 48/1992 §§24,29,30,40,71 and
Annex IV I.9–10; Vhr §§17,40(9),43 (2026-07-01). Confirmed separate March
1992 and January 1993 boundaries and historical reporting semantics. D for
source-period diagnostic, U for modern PDF mapping, earnings selection,
netting and divisor. See [AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md)
for exact sources, scope and remaining audit. No calculation or release-gate
change; independent validation pending.

Phase 202: R. §99 amendment reconstruction from 106/1992 §§4,17 and
39/1993 §§19,26,50; old paid-sick-leave rule differs from modern Vhr
§§17,40(6). Modern cap provenance: 248/2003 §§6,25. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md). Exact 1996-12-31
consolidation, deemed-income mapping and modern calculation remain open.
Documentation only; no calculation, evidence-status or release-gate change.

Phase 203: NJT-21 confirms authoritative .45 text (1996-10-22–1996-12-31),
T. §44, R. §§93–99,151, T. §103/B. End-of-1996 snapshot gap closed;
D for rule text, U for cooperative PDF mapping and modern preparation.
See AGRICULTURAL-COOPERATIVE and PRIMARY-OCCUPATION. No executable rule,
independent validation or release-gate change.

Phase 204: post-1992 cooperative source-shape diagnostic (D), not an
executable earnings-selection rule. 1996 snapshot T. §10(1)(b), §103/B,
R. §99(7), original 1997 LXXX §5(1)(b), and 2019 CXXII .42 §6(1)(b)
identify different underlying work relationships. See AGRICULTURAL-COOPERATIVE
for scope, provenance, cap-screen limitations and remaining U items.
Independent validation and release gates unchanged.

Phase 205: restricted conditional 1994–1996 cooperative regular-income
scenario (D for the opt-in assumption, U for precise payroll regime).
See [AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md). Matched positive
regular/base columns and 6% rounded paid-contribution corroboration,
full matched recognised intervals and aggregate cap screening; no clipping
or double counting. Keep 11.5% simplified netting explicitly in both modes,
not an assertion of employee levy. No automatic import or release change;
private official-form export refused. Independent validation pending.

Phase 206: Flt employment definition amendment evidence (D), including
1991 LXXXIX §§27–28 and 1996 CVII §§36–37 (effective 1997-01-01), and
1993 CXI §62(2)/1995 CXXIV §13 employee levy distinction. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md). Earlier broad
membership wording is not a basis for treating every cooperative member as
an employee. Exact 1994–96 consolidated versions and subtype mapping remain
open (U). No new executable rule or change to the conditional fallback,
independent validation, export guard or release gates.


Phase 208: the three requested Flt consolidated checkpoints are now verified
(D; NJT-22–24). §41 and §58(5)(a)–(b), including amendment footnotes,
confirm the phase 206 legal distinction. See AGRICULTURAL-COOPERATIVE.
Intervening versions are not all independently inspected; subtype mapping,
actual deduction and independent validation remain U. The phase 205
conditional fallback, export guard and public release gates are unchanged.

Phase 209: distinguish the pre-1997 TENYI/JENYI/JEL records from the new
annual register (203/1996 Korm. §72(4), (8)); inspect 39/1993 annexes 2 and 4
for occupation/hours and grouped remuneration/contribution fields. These
instructions do not resolve the cooperative subtype or Flt levy. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md) for the official
legacy software research lead. No new executable rule or validation status.

Phase 210: static extraction of the official NYENYI framework supplied
original ONYF reporting manuals. 8892 distinguishes agricultural membership
from working family members; TBJAR96 groups employment and other insured
relationships in its JENYI code 2 and has no dedicated employee-levy field.
Later NYENYI record tables distinguish cooperative employment (15) and
enterprise-like work (16). D for the inspected format definitions, U for
pre-1997 subtype recovery and modern registry mapping. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md) and the private
reporting source catalogue. No executable rule or validation change.

Phase 211: original ONYF 1997 paper and 1998/99/05 record specifications
support conservative lexical cooperative subtype hints (D for wording,
U for modern mapping). See AGRICULTURAL-COOPERATIVE phase 211 for the
parser boundaries and synthetic tests. Generic cooperative evidence is
not agricultural membership; neither subtype establishes an applicable
payroll regime. No new calculation rule, independent validation or release
change.

Phase 212: TBJAR96 records 25–30 and user manual §2.4 confirm distinct
income/minimum/maximum bases, combined payable health/pension contributions,
and separate absence, exempt payment and sick-pay records. D for original
format, U for modern extract column migration and actual deductions. See
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 212. The local
blocked-year probe now separates legacy remuneration and base comparisons;
no calculation or independent validation changes.

Phase 213: 8892 original manual §§2.3.1, 2.4.1, 2.5.1 and 3.1.6–12
confirms distinct annual wages/bonus/distribution fields, separate annual
mandate amount and intervals, payment-only code 99 and dated/count-only
absence reporting. D for the inspected format, U for modern mapping and
individual pension eligibility. See ORDINARY-INSURED-INCOME and
MISSING-EARNINGS phase 213; reverse calendar coverage is diagnostic only.
No executable statutory rule or independent validation change.

Phase 214: T. §103/E(7) at the verified 1996 year-end checkpoint, old Tbj
§18(5) and §4/A of its implementing regulation, and new Tbj §§24,27(5),29–31,
99–100 establish distinct contribution treatment/attribution of late income.
Tny §22 and Vhr §§15–16 separately govern pension earnings and earning days.
D for these primary-law checkpoints; U for intermediate historical versions,
modern mapping, pension-year allocation and zero-day annual tax calculation.
See MISSING-EARNINGS phase 214. Regression tests preserve existing rejection;
no new numerical rule or release change.

Phase 215: R. §97(3) original and 1992/1993 checkpoints document the
historical bonus-only retirement-year exception and its removal; MÁK
zero-day and annual-input guidance does not establish the corresponding
2026 tax formula. D for the inspected provisions, U for modern zero-day
positive-income netting. Separate synthetic oracle probes pending; see
MISSING-EARNINGS and ORACLE-TESTING. No numerical rule or release change.

Phase 216: screenshot-supported user-reported MÁK synthetic observations
for 2025/2026 zero-day bonus rows and a 2026 zero-day regular row (2026 award).
Both bonus cases match their no-bonus controls; the regular case is rejected.
See ORACLE-TESTING and MISSING-EARNINGS. This is separate implementation
comparison evidence, not a new legal rule. U remains for positive zero-day
statutory netting; no numerical or release-gate change.

Phase 217: Tny §22 and Vhr §15(3), same 2026 award checkpoints, establish
annual netting of independently verified irregular payments with positive
earning days. NAV 2508 instructions p. 121 distinguish contribution-period
attribution from payment timing. D for the inspected provisions/reporting
instructions; U for modern extract payment identity and year mapping.
See MISSING-EARNINGS phase 217. Narrow 2021–25 amount-free source-shape
screen and synthetic regressions only; no new preparation, rate or release rule.

Phase 222 **SRV (D, conditional)**: 2000 full-year single ordinary wage and
separately reported bonus with exact unpaid leave, 2026 award preview.
1999 CXXV §48(1) establishes the daily cap; original 1997 LXXX §24(3)
supports the reduced-cap hypothesis; exact 2000 effective consolidation
unavailable. Existing ORD-08/MW-01/SRV-05 apply. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).
Explicit opt-in and combined cap check; no new rate, no unverified general
allocation, no release approval or independent award validation.

Phase 227 **SRV-05/06/11, MW-01 (D)**: reusable absence reconciliation and
whole-cell ordinary earnings aggregation, existing 2013–2019 ordinary income
regime, 2026 award preview. Tny §§22(10),38(1)(e),39,42,43 (2026-09-27),
Vhr §§16,56 (2026-07-01); old Tbj §24(2)–(3) repeal, 2012 CLXXVIII §305
point 2 and §303 (Tbj §65/C transition). No new rates, no complete exception
or historical field audit. Count-only within a unique employment envelope
requires sufficient regular pay against the full-period minimum upper bound;
exact bonus-bearing case also requires sufficient regular pay. Calendar
component is not a historical income selector. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md)
phase 227 for exclusions, tests and remaining gaps. Synthetic end-to-end
validation only, no evidence-level or release-gate upgrade.

Phase 228 **SRV-05/06, ORD-26/28 (D)**: Tny 2026-09-27 §§22(6)–(10),
37(4),38(1)(e),(g),39(1); apply existing pre-ceiling ordinary source mapping
and netting assumptions for 1988–1991 to reconciled exact/count-only absences.
No post-1996 proportional service calculation; preserve recognised service.
Fully recognised cross-year insurance may be clipped to the matched annual
wage interval; deficits cannot be allocated. See SICKNESS-ABSENCES phase 228.
No new rate, historical amendment-chain completion or independent award amount.

Phase 229 **ORD-08 / SRV-05/06/08/10/11 (D, conditional)**: ordinary absence
preparation for 1994-01-01–2012-12-31 income and 2026 award. Old T. 103/B(2),
(4)–(5) as set by 1993 VIII §29 and archived 1996 year-end text; 1996 LXXXVII
§§12,27(5); old Tbj §24(2)–(3), original, 2011-04-01 and 2012-07-26 versions;
2013 repeal and payment bridge as in phase 227. Use existing ORD-08 daily
reference values, not newly verified rates. Reconciled non-contributory
absence counts, below/equal cap gross, exact scoped acceptance, no above-cap
allocation or new low-pay inference. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md)
for source links, exact known boundaries, incomplete amendment audit,
assumptions, UI and synthetic end-to-end tests across the full interval.
No independent new MÁK result or public release approval.

Phase 230 **ORD-02 / ORD-08 (D, conditional only)**: rechecked 1992 IX §§21,49(1),(3) and 1993 VIII §§29,39(1); ordinary 1992–93 transition absence preparation under the existing full-month/daily ceiling reference, narrower allocation-independent sufficient screen, no partial capped-month inference, no new netting or amendment-chain verification. See PARTIAL-INSURANCE phase 230; synthetic end-to-end cases only, independent amounts and historical exceptions remain open.

Phase 233 **ORD-08 / SRV-05/06/08/10/11 (D, conditional)**: extend the Phase
229 ordinary daily ceiling reference to disjoint, matched ordinary periods
(1994–2012 income, 2026 award). Reuse old T. 103/B as amended by 1993 VIII §29,
1996 LXXXVII §12, and old Tbj §§24,31 (original and 2012-07-26 text).
Shared annual cap under explicit source/payment/non-contributory-day
assumptions; no independent employer allocation, refund reconstruction or
above-cap clipping. See PARTIAL-INSURANCE phase 233 for exclusions and tests.
No new rates, completed amendment audit, independent amount or release approval.

Phase 234 **ORD-08 / SRV-05/06/08/10/11, MW-01 (D, conditional)**: extend
Phase 231's 2020–2026 ordinary absence/floor assumptions to disjoint matched
ordinary periods for 2026 awards. Reuse new Tbj §§27(2)–(3), 77(1), 104(7),
old Tbj §19(2)–(3), Tny §§22(1)(h),39 and Vhr §56 references in
PARTIAL-INSURANCE phase 231; original Tbj §27(2) rechecked. Local floor screens
precede annual aggregation; any assumed multi-month no-uplift stays flagged.
Full-service, scope and source-accounting restrictions retained; no floor
uplift, allocation, exemption or evidence-status expansion. See
PARTIAL-INSURANCE phase 234. Synthetic end-to-end tests, no new independent
award observations or public release approval.

Phase 236 **ORD-31 (D)**: Efo §10(2) effective-date base candidates and
uncapped ordinary/EFO composition 2013–2026 for 2026 awards. Existing fixed
and percentage references, including 2022/2025/2026 transitions, are reused;
see [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md) for precise scope and sources.
Tny §22(6) / Vhr §15 EFO-specific deduction remains unverified (U). Reported
theoretical contribution corroborates the pension base; it is not a deduction.
No new service or ceiling interpretation, official validation or release gate.

Phase 237 **ORD-31 (D/U)**: independently recognised EFO earning intervals in
2013–2026, 2026 award preview. Efo §10(1)–(3), Tny §§39,43 and Vhr §12(1)(a)
support distinguishing EFO pension rights from ordinary insurance and
preserving separately recognised service. Tny §22(10)/Vhr §16 do not
explicitly resolve EFO-only divisor days; the new scoped interpretation is
provisional (U), not verified by MÁK's ordinary divisor guide. See
[CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md) phase 237 for exact source pairing,
legal and data boundaries. No new statutory rates or independent award
observations. Public release gate unchanged.

Phase 238 **ORD-31 (D/U)**: fixed flat-levy EFO composition 2010-08-01 to
2012-12-31, 2026 award preview. Efo §§8(3),10(1)–(3) and historical Tbj
§§24(2)–(3),31(2) support separating qualifying EFO from the ordinary
contribution ceiling. Application to mixed pension earnings remains a
separate scoped provisional interpretation; no complete amendment audit,
EFO netting resolution or independent pension observation. See
[CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md) phase 238 for dated sources,
engine contract, source guards and synthetic tests. Release gate unchanged.

Phase 239 **ORD-31 (D/U)**: 2009 CLII §§7–11 distinguish ordinary insured
EFO from the special-levy paid-net-wage benefit base in April–July 2010.
Calendar windows are now explicit in the base reference and local diagnostic;
no generic row can establish the applicable branch or its modern field
mapping. Retain the unsupported preparation boundary, including the separate
household transition noted in [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md).
No new deduction, source classification, independent observation or release
approval.

Phase 240 **ORD-31 (U netting)**: Tny §§4(1)(c),22(6)–(7), Vhr §15 and
Efo §§8–10 distinguish actual contribution liability, the EFO benefit base
and pension-specific calculated deductions. MÁK theoretical contribution
figures do not establish an EFO deduction rate. No express EFO-specific
netting rule located; retain the provisional fallback and independent-day/cap
assumptions. Synthetic sensitivity is not legal or independent numerical
validation. See [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md).

Phase 242 **ORD-14 / SRV-25 (D)**: modern composed mandate preparation for
2020–2026 income, 2026 award preview. Old Tbj §§19,25/A; new Tbj §§6,25,27,
99–100,104(7); 2026 distinction between ordinary and separately registered
long-term mandates. Reuse existing assumed H1 and unified rate references,
no floor on ordinary mandates; keep source-period attribution and ordinary
floor assumptions separately scoped. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md)
for exact boundaries, sources, tests and unresolved exceptions. No new rate,
independent official amount or release approval.

Phase 243 **ORD-41/42/44 (D)**: extend composed mandate preparation to
1997–2012 (2010 mandate envelopes from January 11), 2026 award preview.
Reuse existing historical standard rates and shared cap assumptions; no
inferred 36-hour exemption or above-cap allocation. Separate scoped
confirmations. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md)
for effective boundaries, sources, tests and unresolved questions. No new
independent observation or release approval.

Phase 245 (D, conditional only): independent primary-occupation mandate
preparation from 1992-03-01 through 1996-12-31 for the 2026 award prototype;
1992 IX §§19–21,49; 1993 VIII §§29,39; 1995 CXVIII §§11,27; Flt §41;
Tny §§22(1)(a),39(1). See CONCURRENT-CONTRIBUTIONS phase 245 for the
standard-rate checkpoints, exact source assumptions, historical cap screens,
remaining early/concurrent boundaries and synthetic tests. No V promotion,
full historical amendment audit, independent authority award or release change.

Phase 246 (D, conditional only): extend independent primary-occupation
mandates to 1988-01-01–1992-02-29, 2026 award preview. 56/1987 MT §§26,28;
116/1988 MT §§52,54; 147/1989 MT §26; 89/1990 MT §§126,295,307;
1991 XCIII §3(2); 1992 IX §49; Flt §41. See CONCURRENT-CONTRIBUTIONS
phase 246 for effective dates, source limitations, the uncapped/capped
boundary, separate standard-rate acceptance and synthetic tests. No new
reviewed regime, V promotion, independent award validation or release change.

Phase 247 (D, conditional only): 1988-01-01–1996-12-31 secondary mandate
exclusion hypothesis, 2026 award preview. Tny §22(1)(a), Vhr §14(2),
end-of-1996 R. §§93–95 (NJT-21, phase 203). See PRIMARY-OCCUPATION phase
247 for exact record and service reconciliation requirements, source
limitations, exclusions, confirmation scope and synthetic validation.
No actual working-time or contribution-exemption inference, no automatic
eligibility selection, independent award validation or release change.

Phase 248 **long-term mandate composition (D)**: 2026-01-01 through
2026 income before a supported 2026 award; Tbj §§4(23), 6(1)(f),(l),
23(3), 25(1), 27(1)–(5), 77(1); Tny §§22(1),(6),(10), 37–39, 43(1);
426/2025 §2(1). See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md#phase-248--separately-registered-long-term-mandates-2026-conditional-d)
for effective versions, assumptions and unresolved boundaries. Exact label,
reported statutory base with per-period aggregate floor screen, scoped
acceptance, full recognised amount service, absence-free unique-day wage
composition; synthetic boundary, mixed-regime, negative, netting and UI
tests. No monthly allocation, no inference of registration or floor uplift,
no independent authority validation. Release gates unchanged.

Phase 249 **ORD-25 (D, unchanged)**: general conditional uncapped EKHO
composition for 2013–2021 income, 2026 awards. Tny §22(1)(g), (6), (10),
2005 CXX §§3–4, 9; see [EKHO](EKHO.md#phase-249--uncapped-ekho-monetary-composition-20132021-d)
for the exact source checkpoints, original-base conversion, provisional netting,
ordinary coverage, floor and scope boundaries. Synthetic regression evidence
only; source semantics and independent statutory netting remain unresolved.
No automatic treatment, export or public release-gate change.

Phase 250 **ORD-25 (D, unchanged)**: extend conditional uncapped EKHO
composition to 2022–2026 income strictly before a supported 2026 award.
2005 CXX §§3,3/A,4(2),(5),9(1),11,12 (five consecutive consolidated
versions from 2022-01-01 to 2026-02-28); 297/2022 §1(2), §3; Tny
§22(1)(g),(6),(10). See [EKHO](EKHO.md#phase-250--later-uncapped-ekho-income-20222026-d)
for exact checkpoints, the payer-side distinction, unchanged provisional
netting and source assumptions. Synthetic tests only; no independent award
validation, eligibility determination, export relaxation or release change.

Phase 251 **ORD-25 (D, unchanged)**: conditional capped EKHO composition,
2008–2012 income for 2026 awards. Tny §22(1)(g),(6),(10), Ekho §§4(2),9,
2007 CXXVI §§55,57,58,419(2),471, 2010 CI §3, 2011 CXCIV §50(2)–(3),
Tbj §24 and annual budget ceiling provisions. See
[EKHO](EKHO.md#phase-251--historical-capped-ekho-composition-20082012-d)
for effective-date evidence, unavailable intermediate consolidations,
private-fund distinctions, separate scoped original-base cap screen,
provisional netting, and synthetic-only validation. No release change.

Phase 252 **ORD-25 (D, unchanged)**: conditional original EKHO regime,
2006–2007 income for 2026 awards. 2005 CXX §§4(2),7,9(1),14; 2006 CXXXI
§§17–19,129; 2007 CXXVI §§55,57,58,419(2),471; Tny §22(1)(g),(6),(10);
2005 CLIII §58(1), 2006 CXXVII §55(1). See [EKHO](EKHO.md#phase-252--original-ekho-regime-20062007-d)
for unavailable intermediate consolidations, half-base cap, 50% gross,
provisional 4% deduction on converted gross, ratio and scope restrictions.
Synthetic validation only; source semantics and independent statutory
netting unresolved. No export or release change.

Phase 253 **ORD-25 (D, unchanged)**: separately recognised disjoint EKHO
periods, 2006–2026 income for 2026 awards. Ekho Act §§3,12,13(7), Tny
§§22(1)(g),37,39,43; Vhr §§16,56. Separate scoped paid/full amount-service
hypothesis with conservative converted-minimum screen, no statutory
proportional-base adjudication. See [EKHO](EKHO.md#phase-253--separately-recognised-ekho-periods-20062026-d).
Synthetic tests only; authentic label/field and independent validation outstanding.

Phase 254 **ORD-25 (D, unchanged)**: conditionally reconcile distinct
fully recognised wage/EKHO overlaps, 2006–2026 income for 2026 awards.
Tny §43(1), Vhr §16(3), with phase 253 Ekho Act and minimum-service evidence
unchanged. Separate all-relationships-paid assumption, unique divisor and
unchanged authority service. See [EKHO](EKHO.md#phase-254--overlapping-recognised-wage-and-ekho-periods-20062026-d).
Synthetic validation only; source semantics and independent netting remain open.
No release or export change.

Phase 255 **ORD-14 / ORD-25 / ORD-31 (D/U, unchanged)**: first uncapped
cross-family composition for 2013-01-01–2026-12-31 income before supported
2026 award dates, with ordinary mandates excluded throughout 2020 and
long-term mandates excluded. No new statutory rate, date or eligibility
rule established. Reuse the effective-date evidence in
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) (2013–2019 standard
mandate 17%; 2021–2026 unified 18.5%; phase 242),
[CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md) (dated Efo §10(2) candidates;
phase 240 unresolved pension-specific netting) and [EKHO](EKHO.md) (phases
249–250, Ekho §§3–4,9, Tny §22(1)(g), 61% conversion and provisional 5.5%
deduction on converted gross). Tny §22(6)–(7), Vhr §15: retain the existing
annual aggregate notional tax; Tny §43 and Vhr §16(3): no additional days
inferred from payment-only envelopes. These references carry the earlier
source checkpoints and unresolved historical exceptions, not fresh legal
verification or an official finding that the payments are eligible.
Separate annual distinct-payment scope, family-record scopes, and wage
monthly-floor no-uplift scope where needed. Explicit assumptions: separate
insured ordinary mandate base and payment year, EFO reference base and
ordinary netting fallback, full-rate original EKHO base and provisional
netting, all ordinary days paid and full amount-service. Identical
cross-label envelopes/bases, missing/ambiguous ownership, extra insurance,
low-pay wage periods, absences, caps, independent special days, 2020
mandate split and long-term mandates remain outside this path. Synthetic
regressions cover all pair/triple combinations, aggregate rounding,
multiple relationships, scope binding and rejection, annual subset guard,
UI and audit. No independent authority or authentic field validation;
public and official-form export gates remain unchanged.

Phase 256 **ORD-13 / ORD-14 / ORD-25 / ORD-31 (D/U, unchanged)**: extend
phase 255 to 2020 ordinary mandates for 2026 awards. Reuse phase 242
([CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md)) and
[ESTIMATION-MODES](ESTIMATION-MODES.md): old Tbj §§19(2)–(3),25/A(a)
(2020-01-01–2020-06-30, 17% standard mandate); new Tbj §§25(1),99–100
(2020-07-01–2020-12-31, 18.5% standard unified, with transitional
exceptions). The January 2020 old Tbj and July 2020 new Tbj consolidations
were reopened; no fresh amendment-chain or exception validation. Record
periods are not actual payment dates; require a separate exact mandate
record timing scope, assume no special transition/relief (including
pandemic relief), and reject any crossing record. Aggregate H1 separately
for detailed netting only; H2 and ordinary/EFO gross retain standard
18.5%, EKHO retains provisional 5.5% on converted gross. No new days,
no independent periods, absences or caps; wage floor requirements and
annual tax aggregation unchanged. Synthetic H1/H2/split tests for all
three mandate-containing combinations, June 30/July 1 rejection, scope,
bonus, annual subset guard, UI and export checks. No independent official
amount or authentic PDF validation. Release/export gates unchanged.

Phase 257 **ORD-13 / ORD-14 / ORD-25 / ORD-31 (D/U, unchanged)**: compose
historical capped wages, standard mandates and original full-rate EKHO
from 2006-01-01 through 2012-12-31, and fixed-levy EFO from 2010-08-01.
2026 award preview only. Reuse the exact historical windows, deductions
and exceptions in CONCURRENT-CONTRIBUTIONS (historical composed mandates),
ORDINARY-INSURED-INCOME, EKHO phases 251–252, and CASUAL-EMPLOYMENT phase
238. The original [2005 CXX §4(2)](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0)
and [2010 LXXV §§7,10](https://njt.jog.gov.hu/jogszabaly/2010-75-00-00.1)
were reopened; no fresh complete amendment/exception audit. In 2006–07
half the original EKHO base counts against the ceiling; in 2008–12 the
whole original base does. EFO's flat-levy pension base is not ordinary
insured contribution base. Use one annual ceiling of unique paid ordinary
days, checking wages + bonus + mandate + ceil(original EKHO / year-specific
cap divisor), excluding EFO. Keep the existing conservative EKHO interval
screens; no clipping or reallocation, no reduced-rate or private-fund
inference. Ordinary mandate detailed rates 13.1% (2006), 15.5% (2007–10,
2010 only from Jan 11), 16% (2011), 17% (2012); exclude special regimes
and the 36-hour exemption under the inherited standard-rate hypothesis.
Baseline applies existing employee rates to ordinary, mandate and EFO;
EKHO uses the inherited provisional 4%/5.5% converted-gross deduction in
both modes. New exact record-scoped ceiling confirmation; retain family
and distinct-payment scopes. `assumedCappedMixedRegime` only permits the
explicit historical combination with a positive ordinary remainder and
cap days equal to actual days; engine repeats original-base cap check.
No independent special periods, absences, mixed-rate allocation or new
service days. Synthetic year, transition, exact-cap, above-cap, interval,
scope, UI, annual subset guard and export tests; no new authentic PDF or
independent official amount validation. Release/export gates unchanged.

Phase 258 **ORD-14 / ORD-25 / ORD-31 / SRV-13 (D/U, unchanged)**: disjoint
mixed periods for the 2026 award preview, 2006-01-01–2026-12-31 ordinary
mandate/EKHO combinations and EFO from 2010-08-01 only; preserve phase 257
historical and phase 256 transition windows. No new statutory rate or
eligibility rule. Reuse [CONCURRENT-CONTRIBUTIONS phase 244](CONCURRENT-CONTRIBUTIONS.md#phase-244--independently-recognised-ordinary-mandate-periods-19972026)
(Tny §39 and Vhr §56, period-specific minimum, standard insured mandate
base hypothesis), [EKHO phase 253](EKHO.md#phase-253--separately-recognised-ekho-periods-20062026-d)
(Ekho Act §§3,12,13(7), Tny §§22(1)(g),37,39,43, Vhr §§16,56), and
[CASUAL-EMPLOYMENT phases 237–238](CASUAL-EMPLOYMENT.md) (Efo Act §§8,10,
historical Tbj §§24,31, Tny §22(6),(10), Vhr §§15–16). See the dated
statutory checkpoints there; no new complete amendment or exception audit.
Each independent period needs fully recognised days and an exact exclusive
matching earning record with its family's corroboration, plus separately
scoped paid-days/amount-service acceptance. A low independent ordinary
mandate may reduce amount-service, not the divisor or entitlement total;
require the existing 30% plausibility screen, no shared-month allocation,
no multiple independently rounded low mandates. EKHO requires at least the
period minimum on downward-rounded converted gross, and shared-month
minimum screen with ordinary wages (not a verified EKHO-specific formula).
EFO is non-insured under the qualifying flat levy; its independent earning
and full amount-service days remain a provisional hypothesis based on the
reported recognised record. EFO days and base do not increase ordinary
historical ceiling capacity. `assumedMixedIndependentEfoDays` is an explicit
conditional annual input, never a new service inference. No overlapping
insurance, ambiguous payment ownership, partial recognition, absences,
long-term mandates or all-special years. Existing netting and contribution
exemptions remain provisional; historical EKHO ambiguous reduced/private
fund amounts rejected as in standalone preparation. Synthetic regression
validation only; no new authentic document or official amount comparison.
Release/export gates unchanged.

Phase 259 **long-term mixed composition (D; other family D/U unchanged)**:
reuse the phase 248 effective 2026-01-01–2026-12-31 evidence for the 2026
award preview, Tbj §§6(1)(l), 23(3), 25(1), 27(1)–(5), Tny §§22(1)(h),
22(10), 39(1), 43(1), 426/2025 Korm. rendelet §2(1), and the phase 258
mixed preparation restrictions. See [CONTRACTUAL-ELIGIBILITY phase 259](CONTRACTUAL-ELIGIBILITY.md#phase-259--long-term-mandates-in-mixed-regime-composition-conditional-d).
Exact, exclusive, fully recognised disjoint registered-label records;
reported complete base including any applicable floor uplift assumed;
aggregate floor check per relationship, full amount-service, standard
18.5% netting. No new legal rule, authentic registry field mapping,
independent official comparison, or monthly exception audit. Reuse the
existing provisional EFO/EKHO netting; retain scoped acceptance and
reject overlaps/missing evidence. Synthetic tests only; release/export
gates unchanged.

Phase 260 **overlapping mixed composition (D/U unchanged)**: for the
2026 award preview and 2006-01-01–2026-12-31 income years (each category's
existing effective dates and exclusions still apply), reuse the phase 254
[Tny §43(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and
[Vhr §16(3)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100)
audit: count service once, and include post-1996 simultaneous insured
calendar days in the divisor only if earnings exist in every relationship.
Do not infer paid days from insurance geometry alone. Exact category/date
matches and fully recognised, absence-free records support an explicitly
conditional full-paid-envelope hypothesis, scoped to all annual source
references (`mixed-regime-overlap-paid`). The authority's unique-day
statement must reconcile and every overlap year must pass a preparer.
EFO is non-insured under the qualifying flat levy; its recognised earning
and amount-service day treatment remains the separate D/U hypothesis from
phase 258, not an extension of Vhr §16(3) to EFO by statutory finding.
Use the union of non-EFO paid periods for historical cap capacity; only
EFO-exclusive days are excluded, not dates also covered by liable income.
The phase 257 original EKHO base and payment-window ceiling screens remain.
Tny §39 and Vhr §56 do not resolve overlapping reduced-service allocation
(see PROPORTIONAL-SERVICE, phase 76 research); require each overlapping
ordinary wage/mandate to independently reach its period minimum, preserve
EKHO's downward-rounded converted-gross screen and registered long-term
mandate floor/full-service hypothesis. One separately reduced mandate is
still allowed only with no actual overlap and no disjoint shared-month
allocation. No pooling of sub-minimum bases, reconstruction of pay dates,
new rates, or change to entitlement service. Same-category overlaps,
ambiguous payment ownership, partial recognition, absences and unmatched
special periods outside ordinary paid envelopes remain unsupported. The
2020 geometry opt-in is limited to mixed categories; the July transition
and scoped timing hypothesis are unchanged. Implementation:
`pdf/mixed-regime-composition.ts`, `divisor-days.ts`, global reconciliation
and UI; synthetic regression tests in `pdf-estimate-mixed-income-composition.test.mjs`.
No independent official amount comparison or authentic PDF validation;
legal evidence and release/export gates unchanged.

Phase 266 **SRV / ORD-42 / ORD-25 (D/U unchanged)**: generalise the Phase
170/171 exact unidentified non-earning absence hypothesis within the existing
1997–2012 daily-cap ordinary income interval (EKHO from 2006), for 2026 awards.
See [PARTIAL-INSURANCE phase 266](PARTIAL-INSURANCE.md#phase-266--scoped-unidentified-non-earning-interval-composition)
for source links, exact acceptance and ownership conditions, effective-interval
limitations, exclusions and tests. Reuse the historical cap and award-date
service/divisor provisions; no new verified legal rule, rate, actual absence
classification or historical withholding settlement. Independent authentic
and official comparison outstanding, release/export restrictions unchanged.

Phase 275 **SRV / ORD-42 / ORD-24 / ORD-25 (D/U unchanged)**: extend the
existing conditional ordinary wage preparation evidence to exact month-aligned
partitions of a fully recognised ordinary insurance relationship (1997–2026
income, 2026 award; special-family effective intervals unchanged). Reuse
Tny §22, §39 and §43, Vhr §16 and §56 and previously audited wage/minimum,
cap, modern floor and source-field hypotheses. No statutory requirement for
month-aligned reporting is asserted: this is a conservative preparation
restriction. Dates alone do not prove payment ownership or eligible earning
days. See PREPARATION-ARCHITECTURE phase 275 for exclusions, acceptance and
implementation (`pdf/overlapping-wage-composition.ts` and all consumers).
Synthetic tests include segment and combined ceiling/minimum boundaries,
missing/stale confirmation, both pension branches, source immutability and
legacy reference equivalence. No independent authentic PDF or award
validation, legal promotion or release/export change.

Phase 281 **SRV / ORD (D/U unchanged)**: apply existing phase 278–279
absence/recognition evidence to the standalone reviewed divisor draft and
ordinary concurrent baseline. Reuse Tny §22, §39, §§42–43, Vhr §16 and
historical Tbj §8; no new legal interpretation or extension of supported
income/award dates. The source classification and exact relationship evidence
remain preparation screens, not a determination of actual benefit eligibility.
See [PARTIAL-INSURANCE phase 281](PARTIAL-INSURANCE.md#phase-281--concurrent-baseline-and-divisor-draft-absence-consistency)
for effective windows, source checks, exclusions and regression controls.
Independent authentic and award validation and all public release/export
restrictions remain unchanged.

Phase 282 **ORD-24 / ORD-25 / ORD-27 / SRV (D/U unchanged)**: reuse the
existing conditional mandate and EKHO preparation hypotheses, Tny §22(1),
(6–10), §43, Vhr §16, the old Tbj ceiling and contractual rules documented in
CONTRACTUAL-ELIGIBILITY (phases 264, 273, 274, 280), and the original-base
conversion/window rules in EKHO. No new statutory rate, effective boundary
or formula is asserted. For 2026 awards, ordinary mandates 1997–2026 and
EKHO 2006–2026 retain their existing narrower transition/exemption screens;
the broader label remains restricted to 2010–12 (2010 from January 11).
Consecutive ordinary coverage is only a conservative preparation screen;
actual payment ownership, dates, eligibility and historical settlement are
unverified. See PREPARATION-ARCHITECTURE phase 282 for scope, exclusions and
implementation. Synthetic regression comparisons include exact cap and
2007–08 conversion and July 2020 timing boundaries. No independent authentic
or official award validation, no evidence promotion or release/export change.

Phase 284 **ORD-24 / ORD-25 / ORD-42 / SRV (D/U unchanged)**: include
reported taxable ordinary bonuses in existing conditional distinct wage
composition for 1997–2026 earnings and 2026 awards (special-family effective
intervals unchanged). Reuse Tny §22(1), (6–10), §39 and §43, Vhr §§15–16
and §56, the historical daily-cap evidence and ordinary gross-cell/minimum
screens documented for phases 265–277 and in CONTRACTUAL-ELIGIBILITY and
PROPORTIONAL-SERVICE. Regular pay alone must meet the existing conservative
minimum/floor screen. Bonuses are included in each applicable historical
gross ceiling and remain distinct for the existing annual netting rules.
No new statutory interpretation, actual payment identity, contribution
settlement or service determination is claimed. See PREPARATION-ARCHITECTURE
phase 284 for implementation and exclusions. Synthetic comparisons preserve
the Phase 283 original 2010 exact-leave checkpoints; independent authentic
or official award validation remains outstanding. No release/export change.

Phase 285 **ORD-38 / ORD-42 / SRV (D, conditional; U for authoritative
attribution and cap settlement, unchanged)**: reuse Phase 174's residual-day
hypothesis in the composed daily-cap mandate preparation (income 1997–2012,
2026 award, existing rate-specific windows unchanged). The recognition
deficit is inferred as a count from the reported insurance span, recognised
days and exactly dated unpaid leave, not as evidence of its cause or actual
non-earning dates. Tny §22(10) / Vhr §§16–17 supply divisor context; Tny §39
and Vhr §56 supply the separate amount-service/minimum context. Phase 174
and the existing historical ceiling evidence remain the basis; no new
verified effective interval, deduction or statutory rule is claimed.
Restrict this initial composition to one ordinary owner, an exact anchor,
extra wage payments and money-only mandates with conservative reduced
window and combined ceiling checks; regular anchor wages must meet the
known-leave minimum upper bound. The residual does not reduce reported
service again. No opt-in for other regimes, unidentified or count-only
leave, sickness, multiple owners or independent insured mandates. See
PREPARATION-ARCHITECTURE Phase 285. A distinct annual source-scoped
confirmation and UI disclosure are required; all existing guards remain.
The original 2010 additional-deficit synthetic fixture reproduces both legacy
results. Actual historical dates, attribution, cap settlement, independent
legal review and authentic-document validation remain unresolved. No release
approval or evidence promotion follows from local synthetic tests.

Phase 286 **SRV-04 (D for the documented pooling interpretation; U for
independent authority validation and general automatic overlap preparation)**:
Tny §§39(1),43(1) (2026-09-27), Vhr §56(1)–(2) (2026-07-01),
316/2005 §§2(1)(a),6(1) (2006 general minimum); see [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md)
Phase 286 for precise links, eligibility and timing boundaries, and the 2021
ELTE law textbook pp. 90–91 supporting pooled eligible proportional income
and separate treatment of partial non-proportional overlap. This is new
supporting commentary, not independent official validation or new law. The
2006 mandate earnings-only fixture still requires scoped eligibility/base
assumptions; no proof of insurance, working time or historical exception
status. No executable change, no altered checkpoints, no promotion of the
existing automatic SRV-04 fallback, no new rate or release approval.

Phase 287 **SRV-04 (D conditional implementation; U for authoritative
validation and general automatic overlap preparation)**: apply the documented
Phase 286 pooling interpretation of Tny §§39(1),43(1) and Vhr §56(1)–(2)
for the supported 2026 award, historical standard mandate windows 1997–2012
and existing minimum-wage evidence (MW-01). No new effective-date claim.
See PROPORTIONAL-SERVICE Phase 287 for exact source and applicability
boundaries. Require a fully recognised annual matched wage, contained
ordinary mandate earnings-only rows, no absences/bonus/exempt money,
separate annual record-scoped pooling confirmation and all existing
eligibility, distinctness and ceiling checks. Compare combined eligible
bases with the actual annual monetary minimum, not rounded days. No
newly inferred insurance or service, no below-minimum pooled reduction,
other-work relabelling, reporting-window exception, independent mandate
insurance or modern-floor extension. Original 2006 legacy checkpoint and
synthetic threshold tests are software evidence only; full historical
eligibility and authority comparison remain unresolved. No release approval.

Phase 288 **SRV-04 (D conditional implementation; U for authoritative
validation and general automatic overlap preparation)**: extend the same
Phase 286–287 interpretation of Tny §§39(1),43(1) and Vhr §56(1)–(2) for the
supported 2026 award and 1997–2012 capped standard mandate windows to
below-minimum combined eligible bases. See PROPORTIONAL-SERVICE Phase 288.
Keep the existing exact annual record-scoped pooling confirmation and
eligibility, complete-base, no-exception, distinctness and ceiling
hypotheses; use the existing exact upward-rounding helper once across the
full year. Reduce amount-service days only, not entitlement, divisor or
cap days. A rounded full day count need not mean the reference was met.
No new effective-date, classification or rate claims. The six old matrix
cases with reduced pooled days intentionally diverge in amount service;
all original full-service checkpoints remain unchanged. The retained legacy
API does not implement this reduction; the UI no longer offers the old
fallback when the scoped pooled calculation reduces service. Historical
insurance and exception evidence, official comparison and authentic
PDF validation remain unresolved. No public release approval.

Phase 289 **ORD-38 / ORD-42 (D conservative corroboration; U for actual
alternative regime and source semantics)**: old Tbj §§19,24,25/A,31,33
and 2010 CI §§1–2,6 provide historical contribution context for the 2010
income / 2026 award preview. See CONTRACTUAL-ELIGIBILITY Phase 289 for
exact historical texts and liability-due-date boundary. Share the existing
Phase 280 rounded standard state-component screen with the legacy 2010
mandate adapter. A mismatch does not establish private-fund membership,
exemption, settlement, actual eligibility or PDF field meaning. The
observed contribution is not a deduction input under Tny §22(6). No
new rate, broad classification or tolerance; no source-scoped or year-only
bypass of this check. Nine contradictory synthetic samples now fail both
paths; existing original checkpoints unchanged. Other valid but unresolved
regimes, the separate mixed EKHO adapter, full amendment chain, authentic
field semantics and independent validation remain open. No release approval.

Phase 290 **SRV-04 / ORD-38 / ORD-42 (existing D/U)**: retain the
Phase 286–288 pooled-service legal basis (2026 award, Tny §§39,43 and
Vhr §56, ELTE supporting commentary) and Phase 285 conservative
unknown-day payment-window screen. The full-year 1997/1998/2006 legacy
adapter no longer offers full amount service when the optimistic combined
base implies fewer rounded days under the documented hypothesis. The
2010 legacy adapter now checks extra wage envelopes against the same
residual-day lower bound as composition, including bonuses. These are
fail-closed preparation guards, not new statutory rates or legal rules.
Same-window mandate payment identity remains unresolved; 144 sampled
legacy-only cases remain after the corrections. No new eligibility,
source-field, independent authority or authentic-document evidence, and
no public release approval. See PROPORTIONAL-SERVICE,
CONTRACTUAL-ELIGIBILITY and LEGACY-RETIREMENT Phase 290.

Phase 291 **ORD-38 / ORD-42 / SRV-04 (existing D/U)**: same-window
ordinary mandate payment identity remains conditional for income years
1997–2026 under the existing 2026 award preparation domain. No new
primary source establishes different amounts as independent payments.
Introduce a separate source-scoped assumption, reject equal bases and
independent overlapping mandate insurance, preserve complete monetary
accounting and the previously documented Tny §§39,43 / Vhr §56 conditional
pooling interpretation. For 1997–2012 use one conservative combined
payment-window reference with exact absences and any residual deficit;
this is an evidence screen, not an asserted separate statutory ceiling.
Existing annual-cap rules, contribution rates and timing hypotheses are
unchanged. For uncapped years no new monetary cap is introduced. Legacy
confirmation cannot bypass the new assumption. No authentic-document or
independent legal validation, evidence promotion or public release
approval. See CONTRACTUAL-ELIGIBILITY and LEGACY-RETIREMENT Phase 291.

Phase 292 **ORD-38 / ORD-42 / SRV-04 (existing D/U)**: retirement of the
concurrent mandate compatibility adapter is a software consolidation only.
All prepared mandate alternatives still require the composed eligibility,
identity, timing, shared-ceiling, absence and service scopes as applicable.
The pre-removal synthetic matrix observations and numerical checkpoints
are frozen regression data, not authority evidence or authentic PDF
validation. No rate, statutory interpretation, evidence classification or
release gate changes. See LEGACY-RETIREMENT Phase 292.

Phase 293 **EKHO / ORD / SRV (existing classifications unchanged)**:
synthetic compatibility and numerical checkpoint audit only; no new
primary-law evidence. Retain the Phase 278 distinction between recognised
service and non-earning dates and the Phase 289 contribution corroboration
requirements. Legacy full-recognition leave assumptions and 2011
other-work acceptance are not independently validated by the numerical
observations. See LEGACY-RETIREMENT Phase 293 and EKHO Phase 293.

Phase 294 **SRV / ORD / EKHO (D/U unchanged)**: rechecked Tny §§22(10),
37–38, 42–43, Vhr §16 and historical Tbj §8–9 checkpoints for 2011–2013.
ELTE pp. 85–86, 102 and the separate MÁK divisor/service guides support
distinct service and divisor evidence, but do not validate the conflicting
ordinary leave in the original EKHO fixtures. Distinguish a decision from
an interim registry extract and entitlement from amount service. No new
legal rule, assumption or rate; independent authority and field validation
remain open. Source URLs, dates and restrictions: [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-294--fully-recognised-non-earning-periods-evidence-audit).

Phase 295 **ORD-38 / ORD-42 / EKHO (existing D/U)**: apply the existing
Phase 280/289 standard other-work contribution corroboration to the
legacy 2011 mixed EKHO hypothesis (2011 income / 2026 award). Old Tbj
§§5,19,24,25/A,31 and Tny §22(6), with the historical checkpoint and
limitations in CONTRACTUAL-ELIGIBILITY Phase 295. No new rate, date,
classification or deduction rule. A positive mismatch is unresolved;
no confirmation bypass or inferred alternative regime. Four original
EKHO numerical observations unchanged; recognition/absence provenance,
authentic field semantics and independent legal/award validation remain
open. No public release approval.

Phase 296 **SRV / ORD / EKHO (D/U unchanged)**: rechecked Tny §§67,96/B,
96/D (2026-09-27 text), Ákr §§80–82,85 (2026-10-01 text), Kúria
Kfv.VII.45.095/2024/4 and MÁK document guidance. See PDF-IMPORT Phase 296
for citations, procedural/award scope, parser and anonymizer audit and
future decision-reliance contract. Final entitlement protection is not a
new leave exception or guarantee of amount-service parity. Historical
procedural versions, authentic document provenance and independent
calculation validation remain unresolved. Eight synthetic characterization
tests, no runtime, rates, evidence-status or release gate changes.

Phase 297 **SRV / ORD / EKHO (D/U unchanged)**: product policy clarification,
not new statutory evidence. The proposed Phase 296 finality prerequisite is
superseded: the estimator uses reported numerical entitlement irrespective of
administrative heading, with the same structural and reconciliation checks.
Tny §67's legal scope is unchanged. No promotion of disputed unpaid-leave
recognition, amount-service, divisor or ceiling treatment. See PDF-IMPORT
and ESTIMATION-MODES Phase 297. No runtime or release change.

Phase 298 **SRV / ORD / EKHO (D/U unchanged)**: conditional recognition-
preserving leave in composed EKHO, 2026 award, 2006–2019 income years only
(implementation boundary). Tny §§22(10),39,42,67 and Vhr §56 context and
limitations remain as in Phases 294–297; no new statutory leave exception,
rate or verified legal classification. Preserve reported recognition under
the document-neutral estimation policy; independently require the full
employment minimum and reduce earning/ceiling days for exact leave. See
PARTIAL-INSURANCE Phase 298 for conditions and exclusions. Synthetic
regressions cover original 2012/13 checkpoints, eight income years, monetary
boundaries and scoped confirmation; independent and authentic validation
remain outstanding. Public release and export restrictions unchanged.

Phase 299 **SRV / ORD / EKHO / CONTRACT / EFO (D/U unchanged)**: extend
existing cross-owner wage ownership and exact absence hypotheses to their
joint composition (1997–2019 income, 2026 award); extend Phase 298
recognition preservation to mixed EKHO with only ordinary insurance owners
(2006–2019). See PARTIAL-INSURANCE Phase 299 for evidence/implementation
boundaries. Retain Tny §§22(10),39,42,67 and Vhr §56 context and the existing
historical cap screens; no new statutory rate or classification. Synthetic
regressions exercise five preparation families, exact source scopes,
actual-owner ceilings, absence exclusions and the 2011 wage checkpoint.
Special-income envelopes crossing both owners and absences remain unresolved.
Independent legal and authentic-document validation remain outstanding.

Phase 300 **ORD / SRV / CONTRACT / EKHO (D/U unchanged)**: joint composition
of the existing Phase 274 and 282 payment-envelope hypotheses, within their
previously supported income-year intervals (1997–2026 ordinary mandates,
2006–2026 EKHO, 2026 award; narrower absence/wage/floor and timing restrictions
remain). See CONTRACTUAL-ELIGIBILITY and EKHO Phase 300. Tny §§22(10),39,42,
Vhr §56, historical Tbj. contribution and EKHO original-base references remain
unchanged; no new statutory cutoff or per-window ceiling is established.
Conditional source-scoped estimation only. Synthetic tests cover multiple
owners, exact leave and sickness, shared capped references and original
2011 pension parity. Independent authority and authentic-document validation
remain outstanding; public release and official-form export gates unchanged.

Phase 301 **EKHO / ORD / SRV (D/U unchanged)**: audit-only comparison of
1,347 labelled synthetic variants within the 2011–21 legacy income-year
interval (2026 award). See LEGACY-RETIREMENT and EKHO Phase 301. Existing
Tny §§22,39,42, Vhr §56, historical Tbj. and EKHO Act sources/intervals are
unchanged. Capped ratio ambiguity, missing/duplicate source evidence, low
ordinary wage and owner-level ceiling discrepancies remain unresolved;
synthetic compatibility is not evidence that these legacy assumptions are
legally valid. No change to rates, classifications, calculation, independent
validation status or release gates.

Phase 302 **EKHO (D/U unchanged)**: align legacy source identity and
corroboration with the composed safeguards (legacy 2011–21; existing capped
ambiguity screen 2006–12 income years, 2026 award). No new legal provision,
rate, effective date, eligibility classification or formula established;
existing EKHO Act evidence in EKHO.md remains controlling. Missing markers,
duplicate source/payment identity and coincident rounding are unresolved
rather than evidence of a particular historical regime. The Phase 301 matrix
shows 51 deliberately withheld legacy-only labelled observations with every
other observation unchanged. Independent authority and authentic-document
validation, proportional-service evidence and release gates remain open.

Phase 303 **EKHO / SRV / ORD (D/U unchanged)**: for a 2026 award, distinguish
EKHO Act §3 tax eligibility, Tny §22(1)(g) pension earnings conversion, and
Tny §39 / Vhr §56 amount-service ratio. See EKHO and PROPORTIONAL-SERVICE
Phase 303 for versioned NJT references and ELTE pp. 90–91,98. Neither the
historical cap consumption nor the 50%/61% earnings conversion uniquely
establishes the service numerator for concurrent or separately insured
EKHO. The ordinary taxable/contributory bonus threshold is a narrower
candidate supported by the textbook's discussion of eligible regular and
nonregular income; verify source/base semantics before implementation.
Post-August 2020 contribution floor and historical eligibility remain
separate. Synthetic numerator sensitivity is not legal validation or
an actual pension estimate. No new rule, runtime, release or export gate.

Phase 304 **SRV / ORD / EKHO (D conditional, U independent validation)**:
Tny §39, Vhr §56 (2026 award), historical Tbj §§4(k),18(5),19(2),21,24(1)
(2013–2019 ordinary standard regime; sampled dated texts), and ELTE pp.
90–91. See PROPORTIONAL-SERVICE Phase 304 for citations, exact supported
record shape, 10% corroboration and exclusions. Ordinary regular + bonus
reaching the minimum can establish a conditional full-service estimate
without an EKHO service numerator. No automatic statutory proof from a
reported contribution, no lower threshold for rounded service, no
pre-2013 cap or post-2019 floor inference. Scope-confirmed, no release
or export approval. The Phase 301 observation with mismatched contribution
remains unchanged; historical payroll completeness, transitional payments,
exceptions and official calculation remain unverified.

Phase 305 **EKHO / SRV (D/U unchanged)**: additional evidence recorded in
EKHO Phase 305, including original EKHO Act §§13(7),14(2)–(3) (2006-01-01),
Tbj §§4(k),26(9) (2015-07-01 sampled text), the benefit-specific definition
in 2007 LXXXIV §1(c) (2010-01-01), and NAV booklet 7 (2026-01-14, p. 12).
These distinguish contribution obligations, insurance registration and
benefit earnings; no explicit old-age §39 numerator established for a
2026 award. Do not import the rehabilitation definition, historical cap
basis or the §22 conversion as a verified service rule. A separate
expert description of converted pension earnings is not an authoritative
proportional-service worked example. Independent validation remains
outstanding; synthetic corroboration and multiplier sensitivity do not
promote evidence status. No rates, calculation rules, document-neutral
policy or release/export changes.

Phase 306 **DIV / ORD / EKHO / CAP (D conditional, U unchanged)**:
composition only, reusing Tny §§22(10),39,42, Vhr §§16,56 and the
historical cap and special-payment evidence already recorded in Phases
294–300 and the earlier regime-specific documents (2026 award). The
2006–2019 exact mixed-anchor boundary is an implementation restriction,
not a new statutory absence or floor cutoff. No change to rates, EKHO
service numerator, or source-field legal status. Require independent
ordinary regular-pay minimum and conservative owner/annual cap checks,
exact absence ownership and separate scoped recognition-preservation
when applicable. The existing document-neutral policy remains. Synthetic
parity does not establish historical payroll plausibility, individual
cap allocation or independent official validation. No public release or
private export changes.

Phase 307 **CAP / EKHO (D/U unchanged)**: sampled 2011-01-01,
2011-12-01 and 2012-09-01 Tbj §§24(2)–(4),31(1)–(2); 2010-12-23
Tbj implementing decree §§4/A,7/A; 2011/2012 EKHO Act §4(2) historical
versions. NAV 1108 p. 96 and 1208 p. 95 support payroll duration and
non-earning exclusions. See CONCURRENT-CONTRIBUTIONS Phase 307 for links
and limitations. Distinguish shared annual cap, relationship-specific
payroll cap and the conservative registry earnings-window screen. No
verified unrestricted successive-employer pooling, no verified final
settlement mapping, no independent 2026 award validation. Five synthetic
legacy-only cases fail both reduced and unreduced first-owner references;
no new deduction, cap allocation, service formula, acceptance or release
policy. Exact historical amendment/transition audit remains outstanding.

Phase 308 **SRV / ORD / EKHO (D/U unchanged)**: rechecked Tbj §§23(3),25,27,38,77,104(7) (2020-08-13 and sampled 2021 text), Tny §22(1)(h), §39 (2026 award). Employer-funded difference treated as insured payment for benefits; floor still monthly, exceptions separate, no automatic EKHO service numerator. NAV September 2020 and February 2021 guidance plus 2008/2108 instructions (634,640–643 and exemption flag) corroborate payroll mechanics, not registry export mapping. See PROPORTIONAL-SERVICE Phase 308 for sources, transition, bounds and tests. No evidence promotion, new runtime assumption or independent award validation. No public release or private export changes.

Phase 309 **SRV / ORD (D/U unchanged)**: reuse Phase 308 Tbj §§23(3),27(2–3),104(7), Tny §§22(1)(h),39 and Vhr §56 evidence for 2026 awards. Extract `monthlyFloorComponent()` from isolated complete-month assumption; explicit partial-month floor under Tbj §27(2), no uplift before September 2020, effective-date minimum table. `monthlyFloorPreparation()` conditionally combines independently reported monthly regular wage cells partitioning one fully recognised ordinary same-year employment interval (2020–2026); separate monetary ledger and floor adjustment trace; one proportional-service calculation for the entire relationship. Exact scoped acceptance, disclosed no-exemption/pre-floor-base/ordinary proportional-service hypotheses, no annual allocation or new rate. See PROPORTIONAL-SERVICE Phase 309 and synthetic `pdf-monthly-floor.test.mjs`. No independent validation or public/private export approval.

Phase 310 **SRV / ORD / EKHO (D/U unchanged)**: reuse Phase 308–309 Tbj §§23(3),27(2–3),104(7), Tny §§22(1)(h),39, Vhr §56 (2026 award). The shared monthly ordinary component also supports single-owner, absence-free 2020–2026 special-payment histories when the adjusted ordinary base independently reaches the complete relationship minimum. Scope the pre-floor base, reporting-month and exemption assumptions separately from special-payment evidence. Retain the source ledger, service and divisor counts, special bases and their existing netting/timing. No EKHO proportional-service numerator, new rate, annual allocation, authentic field mapping or independent validation. See PROPORTIONAL-SERVICE Phase 310 and `pdf-mixed-monthly-floor.test.mjs`. No release or private MÁK export approval.

Phase 311 **SRV / CAP / EKHO (D/U unchanged)**: no new statutory evidence or effective-date rule. Enforce the existing conservative composed eligibility, amount-service and owner-window screens on the legacy EKHO adapter (2011–2021 income, 2026 award). See EKHO Phases 303, 305, 307–310 and PROPORTIONAL-SERVICE for Tny §39, Vhr §56, historic Tbj §§24,31, EKHO Act §4(2) and modern Tbj §§23,27,104 evidence and unresolved boundaries. Equivalent composed annual row required before legacy acceptance; do not infer an EKHO service numerator, unused employer ceiling transfer, exemption or monthly earnings distribution. Withholding 54 synthetic legacy-only observations and 24 separately corroborated sensitivity cases does not adjudicate authentic earnings. Preserve the immutable observations and original four pension checkpoints. Independent legal and authentic field/award validation remain outstanding. No public release or private MÁK export approval.


Phase 312 **EKHO / SRV / CAP (D/U unchanged)**: remove the redundant legacy
adapter and its assumption ID, not any statutory rule. For the 2026 award,
all accepted EKHO preparations now use the scoped composed components. Freeze
Phase 311 synthetic proposals and keep the original Phase 301 audit and four
pension checkpoints. Existing evidence and unresolved boundaries in Phases
303, 305, 307–311 remain unchanged; no EKHO proportional-service numerator,
new rate, independent authentic-document or legal validation, public release
or private MÁK export approval.

Phase 313 **SRV / ORD / EKHO (D/U unchanged)**: integration correction
only, using existing concurrent unique-day reconciliation and Phase
309–310 monthly evidence. A valid monthly proposal in another year does
not itself resolve an overlap, change recognised entitlement or establish
any new proportional-service numerator. The final career gate and all
issued source scopes remain binding. No evidence promotion, new threshold,
statutory rate, independent award validation or public/private export change.

Phase 314 **SRV / ORD / EKHO (D/U unchanged)**: align the conservative
ordinary monetary minimum screen across EKHO, mandate, EFO and mixed
special-income preparation in the existing 1997–2026 domains (individual
regime boundaries unchanged), for 2026 awards. Reuse Tny §39, Vhr §56 and
the Phase 304/310 evidence; no new statutory formula or rate. Rounded full
service alone is no longer sufficient for an ordinary component used as
independent full-service evidence. Existing corroborated bonus, capped
mandate pooling and monthly adjusted-base hypotheses retain their scopes
and boundaries. Pre-1997 treatment, ordinary-only upward rounding and
independent special-service screens are unchanged. See PROPORTIONAL-SERVICE
Phase 314 and synthetic `pdf-special-minimum.test.mjs`. No independent
award or authentic-document validation, evidence promotion or public/private
export approval.

Phase 319 **SRV (D/U unchanged)**: integration correction only. The shared
own-year overlap service guard relies on the existing final unique-day proof
for the career; it does not establish eligibility of any annual relationship.
Existing pre-1997 mandate, 2020 EKHO/mixed and 2026 long-term mandate
assumptions and local preparation checks remain binding. Ordinary concurrent
2020 geometry remains unsupported. See PREPARATION-ARCHITECTURE Phase 319
and the synthetic whole-career tests. No new legal rule, evidence promotion,
independent authority validation or public/private export approval.

Phase 320 **cooperative (D/U unchanged)**: code and synthetic compatibility
audit of the Phase 205 restricted 1994–1996 fallback, not a new inspection
of historical law. The 6% rounded reported pension contribution is only
corroboration of a matching regular/base shape, not proof of employment
subtype, the 1.5% levy, payment dates or actual cap settlement. Both estimate
modes retain the existing conditional 11.5% deduction. Pre-1993 special
averaging and workday units, 1993 and post-1996 treatment, source mapping,
subtype and independent award validation remain open. See
AGRICULTURAL-COOPERATIVE Phase 320 for the software observations and the
next scoped composition proposal. No legal evidence promotion, new
statutory rule, public release or private MÁK export change.

Phase 321 **cooperative (D/U unchanged)**: migration of the existing Phase 205
conditional 1994–1996 rule for the same award pack, not a primary-law audit.
The source-scoped ledger distinguishes regular earnings from equal-base and
rounded 6% corroboration; it does not establish an actual levy or contribution
deduction. The existing conditional 11.5% netting, aggregate ceiling and matched
recognition assumptions remain, with both service measures unchanged by the
component. The synthetic Phase 320 matrix and frozen 2026 award checkpoints
retain numerical coverage; invalid source references are rejected. No new
subtype, time interval, legal rule, independent validation, or public/private
export approval. See AGRICULTURAL-COOPERATIVE Phase 321.

Phase 323 **sequential JENYI/JEL (existing evidence levels unchanged)**:
ORD-08/16/17/33/35 retain their documented income-year and award-date scope,
limitations and exclusions. Migration accounts for the two reported earnings
records with a 14-cell ledger and scoped consent; it does not establish primary
occupation, historical payment dates, missing earnings or actual ceiling
settlement. The original conditional rates, separate ceiling checks and service
reconciliation are unchanged. Phase 322/323 synthetic observations are software
regressions, not independent legal or authority verification. See
PRIMARY-OCCUPATION Phase 323. No release gate change.

Phase 325 **mixed 1998 wage/mandate/GYES (existing evidence levels unchanged)**:
replace year acceptance with an exact issued five-record scope and complete
monetary-cell accounting. Keep ORD-34/36 and FAV-09 limitations, the narrow
1998 implementation boundary, hypothetical shared cap, conditional standard
mandate netting and deferred favourable GYES treatment. The frozen Phase 324
software observations are regression evidence only; no new primary law,
payment-date facts, actual cap allocation or independent validation. See
CONCURRENT-CONTRIBUTIONS Phase 325. No release gate change.

Phase 354 **pre-1993 cooperative research (D/U unchanged)**: Vhr .101
§§17 and 40 rechecked; new amount-free residual screen compares the
reported workday/service evidence to both statutory arithmetic references
without choosing a threshold or establishing divisor days. Separate 10%
monetary reference comparisons are not payment-date or legal classification
findings. See [AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md), Phase
354. Special tax-period handling, actual exclusions, historical base and
netting remain unresolved. No calculation, independent validation or
release-gate changes.

Phase 355 **pre-1993 cooperative research (D/U unchanged)**: Vhr .101
§§14–17, Tny §22(6)–(7) and original Flt §58(5) support investigating a
separate cooperative tax-period convention and the worker-levy question.
The isolated 360-day tax reference and 1991 monetary draft are explicitly
hypothetical; neither resolves deemed-income mapping, excluded divisor days,
full-year tax-period scaling, actual contribution classification or mixed
monthly averaging. The authoritative dated 1991 local snapshots were not
re-inspected. No production calculation eligibility or release-gate change.
See AGRICULTURAL-COOPERATIVE Phase 355.

Phase 356 **dated cooperative sources (D/U unchanged)**: NJT-02 and NJT-04
and both date screenshots re-inspected and hash-verified. R. §§305–307
establish the general 10% rate and distinct paid/credited income bases at
both dated checkpoints; R. §§64, 151 and 99 distinguish service, divisor
and historical tax conventions. Current Vhr §17 differs from the old award
rule. The new ordinary-calendar research comparator does not determine the
applicable convention, deemed-income tax status or actual exclusions.
Secondary reporting-history lead: ONYF 3516–30 and the June 1996 special
issue of Társadalombiztosítási Közlöny; original form/guide not recovered.
See AGRICULTURAL-COOPERATIVE Phase 356. No eligibility or release gate change.

Phase 361 adds reporting and statutory timing references for the 2010/2011
other-work boundary, including historical Tbj §18(5), 195/1997 Korm. rendelet
§4/A and NAV 1108 example 6; see [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md).
The two same-reported-year netting references are research-only. The income
year, actual payment date, ceiling attribution and individual mandate
classification remain unverified. No evidence level or release gate changes.

Phase 366 **mixed pre-1991 cooperative research (D/U unchanged)**: Vhr .101
§§15–17 (2026-07-01 checkpoint), previous R. §305 and contribution research.
Mixed tax-year fraction S/360+W/Y and ordinary calendar comparator apply
one annual allowance/tax to disjoint income components, with a complete
research ledger. 10% cooperative deduction and eligibility remain
hypotheses; no new verified effective-rate interval, reporting mapping,
independent award validation or active estimate. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md) Phase 366.

Phase 367 **1992 cooperative transition research (D/U unchanged)**: 1992 IX
§§21,49; 48/1992 Korm. §§24,71; Vhr .101 §§17,40(9). Separately reported
pre/post-March records only. 10%/11% deduction and special/calendar tax
references with explicit eligible already-capped post-March base hypothesis;
aggregate ceiling screen is not settlement evidence. No new verified
payment-date schedule, source mapping, active preparation or independent
award validation. See [AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md).

Phase 374 **cooperative evidence assessment (D/U unchanged)**: Vhr .101
§§16–17,40,43 and Tny §22 rechecked. Distinguish the prescribed special
pre-1993 period from the unverified fractional-month implementation, actual
recognised service from unknown divisor exclusions, and arithmetic pension
contribution corroboration from eligible income and levy classification.
Keep historical references research-only; user consent and small sensitivity
spreads cannot resolve unverified law or missing source facts. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md) Phase 374. No active
preparation or release gate changes.

Phase 375 **cooperative reporting provenance and arithmetic audit (D/U unchanged)**:
1995 XII §22 and 174/1995 Korm. §38 establish the retrospective reporting
obligation and ONYF form authority, not the original field semantics. A physical
listing of the 1996 volume plus special issue is a retrieval lead only. The
special tax reference is independently checked as arithmetic, not validated
as an award formula. Original instructions, modern field mapping, final
mixed-career averaging and divisor evidence remain unresolved. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md) Phase 375.

Phase 376 **cooperative monthly averaging (D/U unchanged)**: Vhr .101
§§16(1),17(2) and 248/2003 Korm. §§6,25(3) support the distinction between
ordinary and special monthly references. A time-weighted mixed-career
candidate is compared with the general conversion under zero assumed
cooperative exclusions; the law does not explicitly settle that weighting.
Only monthly averages are compared; coverage and pension calculations are
unchanged. Phase 375 periodical retrieval is superseded, not an independent
release requirement. See AGRICULTURAL-COOPERATIVE Phase 376 for formula,
scope and limitations. No evidence promotion.

Phase 377 **cooperative divisor evidence (D/U unchanged)**: Vhr .101
§§17(1)–(3),40(4),(6),(9),43(1)(b),(2), Tny §22(10) (2026-09-27).
Distinguish credited workday units from excluded calendar days, and the
pre-1993 special exclusion rule from the later general rule. The amount-free
compatibility inventory distinguishes blank, zero and absence indicators;
none establishes a complete excluded-day count. Tny's final 365/12 formula
also limits the interpretation of the Phase 376 weighted-month counterfactual.
See AGRICULTURAL-COOPERATIVE Phase 377. No new preparation or release approval.

Phase 378 **conditional cooperative research projection (D/U unchanged)**:
projects the existing special-period/zero-exclusion subset under the exact
existing research scopes, retaining general 365/12 conversion and all other
career qualifications. No new legal rule, default divisor or supported
preparation. See AGRICULTURAL-COOPERATIVE Phase 378 and the effective-date
checkpoints in Phases 374–377. Local synthetic tests are software checks only.

Phase 379 **local cooperative research presentation (D/U unchanged)**:
exposes the Phase 378 conditional projection after separately disclosed
source-scoped acceptance, without selecting a pension or promoting any
hypothesis to supported preparation. Tested endpoints are not legal bounds.
All prior qualifications and legal/release gates remain in force. See
AGRICULTURAL-COOPERATIVE Phase 379. The earlier Phase 364 other-work research
presentation remains complete and unchanged.


## December review findings F1–F5 (Phases 382–386)

See [the dated review](reviews/2026-12-04/LEGAL_CONFORMANCE_REVIEW.md) and
[release correction checkpoint](RELEASE-0.2.0-REVIEW-FIXES.md). No rate or
legal classification is promoted. The changes preserve the existing legal
input boundaries; they improve structural validation, actual-day consistency
and evidence disclosure. The applicable award-date review uses the Tny.
2026-09-27 text and Vhr. 2026-07-01 text and the reviewed earlier 2026 versions.

Phase 390 (D, supplementary conditional scenario): separate hours-adjusted
part-time wage plausibility from the monthly contribution-base guard for
2025–2026 complete months. Reuse the dated Phase 156 sources, Tny §§22,39,
Vhr §§15,56, Tbj §27(2)–(3), MW-01 and SRV-01/03. No changed statutory
parameters or legal interpretation; the assumed gross-as-base scenario is
explicitly qualified for affected months. The 30% floor and eight-hour
minimum remain blocking. See ESTIMATION-MODES phase 390. No release change.
