# Historical benefit contribution research — 2026-11-25

Scope: the 2026 pension award rules (Tny 22(2), (6), Vhr 14(6), 15–16) refer to historical payment-date contribution and tax rules. A historical contribution deduction is only one stage, not a complete annual net earnings value. The new pure `historicalBenefitContribution` function is intentionally not connected to the pension engine, PDF review, or favourable comparison. It requires verified category, payment dates within one calendar year, eligible gross base, and confirmation that the cited ordinary regime applies, without unresolved ceilings, exemptions or private-pension-fund treatment. It uses the existing provisional annual whole-HUF rounding convention. No personal records were used for fixtures.

## Supported contribution-stage cases

| Actual payment dates | Category | Rate | Evidence |
|---|---|---:|---|
| 1992-03-01–1992-12-31 | Ordinary munkanélküli-járadék | 6% | 1992 IX §§22, 49(1) |
| 1996-04-15–1997-12-31 | GYES, only when granted under the amended Cst 13/E regime | 6% | 1996 XXII §§4, 36(1) and transitional wording in the same law |
| 1998 | GYES, GYET, ordinary munkanélküli-járadék | 7% | Original 1997 LXXX §§19(2)(a), 26(1–2) |
| 1999 | Same | 8% | Original Tbj §19(2)(a); 1998 LXVII §5(2) changes the private-fund branch, not point (a) |
| 2000 | Same, plus GYED | 8% | 1999 XCIX §§100(2), 103, amending Tbj §§19(2), 26 |

Sources inspected:
- [1992 IX](https://mkogy.jogtar.hu/jogszabaly?docid=99200009.TV): §22 inserts 1975 II §103/C(1), §49(1) dates its effect. No inference back to January/February 1992 or 1991. [1996 LXXXVII](https://mkogy.jogtar.hu/jogszabaly?docid=99600087.TV) §13 changes the wording of §103/C for 1997. The intervening years are not implemented until their amendments are audited.
- [1996 XXII](https://mkogy.jogtar.hu/jogszabaly?docid=99600022.TV): §4 establishes the rate for the amended Cst regime; §36(1) sets the effective date. Earlier GYES awards may follow transitional rules. Do not identify this regime from a bare registry label.
- [1997 LXXX original](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0), [1998 LXVII](https://mkogy.jogtar.hu/jogszabaly?docid=99800067.TV), [1999 XCIX, page 2](https://mkogy.jogtar.hu/jogszabaly?docid=99900099.TV&pagenum=2): the 2000 scheduled 9% rate was superseded by 8%; the amended §26 specifically includes GYED. The 1998/99 GYED case is blocked. The official ordinary example's 1998 and 1999 pension-contribution-linked tax credit rates are consistent with 7% and 8%. These are not independent benefit calculation examples.
- [Tny §22(6)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV) (2026-09-27 consolidated) refers to payment-date rules. [Vhr §14(6), §15(2–5)](https://net.jogtar.hu/jogszabaly?docid=99700168.KOR) (2026-07-01 consolidated) governs the subsequent notional tax. The actual paid pension contribution in a registry is not substituted for the statutory calculation.

## 2013 complete isolated-benefit netting

The prior 2014 boundary was conservative. [Old Tbj effective 2013-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.65) §§19(2), 26(1–2) establishes the same 10% benefit pension contribution. The [2010 CXXIII amendment](https://mkogy.jogtar.hu/jogszabaly?docid=a1000123.TV&pagenum=3) Annex 1 provision amending Szja Annex 1 point 1.7 establishes GYES/GYET exemption, continued in the 2013 regime; [Szja effective 2013-01-01](https://njt.jog.gov.hu/jogszabaly/1995-117-00-00.110), §3 point 21, and the existing MÁK 16% rate table establish the taxable-benefit path. Extend the existing narrow isolated adapter to 2013 (no supergross supplement, no Vhr §15(5) credit from 2013). Same review and independent validation requirements as later years. No extension to 2012 or earlier.

## Open tax and legal grouping questions

- [1995 CXVII original §34](https://mkogy.jogtar.hu/jogszabaly?docid=99500117.TV) and [1997 CV §11](https://mkogy.jogtar.hu/jogszabaly?docid=99700105.TV) establish a special tax reduction for GYES and GYET; [2001 LXXIV](https://mkogy.jogtar.hu/jogszabaly?docid=a0100074.TV) adds the later *adóterhet nem viselő járandóság* classification. These are not automatically tax exemptions for pension purposes. Vhr 15(2) excludes additional tax allowances beyond 15(4–5); those historic benefit rules must be reconciled with this provision. In 1998–2001 Vhr 15(5)(e–f) also requires pension contribution-linked credits. Need an official example to establish annualisation and rounding for benefit-specific and mixed annual income.
- [1991 XC original](https://mkogy.jogtar.hu/jogszabaly?docid=99100090.TV) provides evidence for the unemployment and GYED tax classification in the 1992 regime. Need the preceding income-tax statute for 1991 itself (do not assume a statute enacted in 1991 applies to all 1991 payments).
- [Current Tny 22(2)(h)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV) attaches concurrent earnings to the listed (a–f) categories. No primary source found yet establishing independent optimisation of separate benefit categories or separate periods. Keep the existing reviewed two-alternative comparison, not arbitrary subsets. Vhr 16(3) additionally requires attention to simultaneous insurance relationships, not merely a union of earning dates.

## Specific source requests

1. Consolidated 1975 II and 89/1990 MT on 1991-03-01, 1991-12-31 and 1992-01-01, including the unemployment-benefit contribution provision before 1992-03-01. The later 6% rate does not establish the earlier rate. The 1992 IX §49 also refers to the repeal of 1991 II §10(3); obtain that text.
2. Income-tax legislation applicable during 1991 (1989 XLV and amendments), plus 1991 XC effective 1992 and amendments through 1995. Confirm dates and the treatment of unemployment and childcare payments.
3. Consolidated Szja 1995 CXVII on 1997-01-01, 1998-01-01, 1999-01-01 and 2000-01-01, especially §3, §34, annual tax brackets and relevant transitional provisions. Consolidated Tbj snapshots on the same dates (from 1998) are still useful to cross-check the amendment chain.
4. Highest priority methodological evidence: an official anonymised/synthetic MÁK or ONYF worked calculation for historical GYES/GYED/unemployment and concurrent salary, with gross, contributions, notional income tax, divisor days and alternative totals; or written methodology on Vhr 15 and the grouping of benefits. Without this, do not silently equate a special historical tax reduction with a modern exemption.

No change to the ordinary pension engine, PDF classification, or public estimate release gates.

## Further early-1990s source evidence (2026-11-25)

- [51/1991 (III. 31.) Korm. rendelet](https://www.kodb.hu/jsz/1991_51_korm_rendelet_5112898) §9 inserts §302(4) into 89/1990 MT: ordinary unemployment allowance and entrants' unemployment assistance have a 5% pension contribution; earnings-replacement training benefit has a distinct 10% rate. §19(1), (3) sets the effective date and first application to contributions due on 1991-04-01. §6 recognises unemployment allowance service time from 1991-03-01; this is not the same as the contribution effective date. Do not infer the March contribution rate from the service-time rule.
- [1991 XCIII](https://mkogy.jogtar.hu/jogszabaly?docid=99100093.TV) §3(2) continues pension contribution rules effective on 1991-12-31 until the 1975 II amendment takes effect; [1992 IX](https://mkogy.jogtar.hu/jogszabaly?docid=99200009.TV) §49(1) repeals that transitional provision from 1992-03-01. This provides a bridge for January–February 1992, but the December 1991 rate still needs an amendment audit. Do not enable 5% as a complete date range yet.
- [1991 II](https://njt.jog.gov.hu/jogszabaly/1991-2-00-00) §8 moves the rate-setting authority from government regulation to legislation from 1992; it does not establish the specific benefit rate.
- [1989 XLV](https://njt.jog.gov.hu/jogszabaly/1989-45-00-00) and [1990 CII](https://njt.jog.gov.hu/jogszabaly/1990-102-00-00) §21 introduce evidence for the 1991 income-tax regime and the monthly employee tax credit (250 HUF), including named earlier unemployment-related benefits. The latter's transitional definitions refer to pre-1991 benefit schemes. Confirm the classification of ordinary unemployment allowance under 1991 IV and subsequent amendments before implementing notional taxation. The actual tax credit and Vhr's notional credit must not be conflated.
- [2002 LIII](https://mkogy.jogtar.hu/jogszabaly?docid=a0200053.TV) contains an intermediate version of Tny §22(2) explicitly addressing earnings during benefit receipt. It is historical context, not authority for independent subset optimisation in a 2026 award. The current Tny and Vhr remain controlling.

These findings narrow the outstanding source requests: obtain the effective text of 89/1990 MT §302(4) on 1991-12-31, its predecessor in March 1991, and any intervening amendments; obtain the tax classification of unemployment allowance under 1991 IV for 1991. An official worked example or methodology for current favourable calculation remains the highest-priority independent evidence. No rates, engine logic, or release gates changed in this documentation-only update.

## Follow-up methodology evidence

The [2026 NyugdíjGuru professional explanation](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/mindent-a-nyugdijszamitasrol-2026-ban), section on Tny §22(2), explicitly describes two calculations (including and excluding the conditional benefits and relevant concurrent earnings). This is secondary evidence supporting the existing two-branch design, not an official example or proof of which groups are legally indivisible. The current Tny §22(2)(h) refers to points (a)–(f), not all benefits without distinction. Independent subset optimisation remains unresolved.

Research lead for historical context: [Magyar Közlöny 2003/14](https://magyarkozlony.hu/hivatalos-lapok/ca4c5e22a9203347ebbe63dbcec8d8bc9870af3e/dokumentumok/1c80a9ba6bf4bd6030c44968226453541fbee5c7/letoltes), 2003 IV §68 (reported printed p. 1155), regarding concurrent insured earnings. Recheck the original provision and effective date before relying on it in a historical award calculation; no change to the executable rules.

Priority source request remains a written MÁK methodology or official worked example addressing both grouping and historical notional taxation. Do not treat AI-generated claims of tax exemption or exhaustive subset search as evidence. See [LEGAL-EVIDENCE.md](LEGAL-EVIDENCE.md) for status and change-control requirements.

## Phase 115 — 1998–2000 GYES annual netting research candidate

For the 2026 award preview, rechecked [Tny §22(2)(b,h),(6)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and [Vhr §14(6), §15(1)–(5)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100) (2026-09-27 and 2026-07-01 consolidated versions respectively). The latter explicitly disregards additional SZJA deductions/credits beyond §15(4)–(5). [1995 CXVII original §34(b)](https://njt.jog.gov.hu/jogszabaly/1995-117-00-00.0), [1997 CV §11](https://mkogy.jogtar.hu/jogszabaly?docid=99700105.TV) (1998 amendment), [1998 LXV](https://mkogy.jogtar.hu/jogszabaly?docid=99800065.TV) (1999 changes) and [1999 XCIX §79](https://mkogy.jogtar.hu/jogszabaly?docid=99900099.TV&pagenum=2) (changes to other §34 categories) support distinguishing GYES tax reduction from a true tax-base exemption. These are historical legislative checkpoints, not a complete consolidated amendment audit. BEN-01 supplies the 7% (1998) / 8% (1999–2000) ordinary pension contributions; no other employee contributions are applied to GYES in the candidate. Original [Tbj §26(1)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0) expressly imposes pension contributions on GYES. The later adóterhet nem viselő járandóság regime is outside this reference.

`historicalGyesNettingReference` computes a hypothetical complete included annual alternative, not a selected pension. It assumes the benefit base is gross, payment year matches the reported period, ordinary regime applies, all benefit and wage intervals are fully and disjointly accounted for and the reported bases are not clipped. Require positive safe integer base and days, 1998–2000 only, conservative per-component and combined daily aggregate ceiling checks, regular-only already capped wage row if present, with optional existing non-clipped 1998 standard mandate assumption. Apply the existing general §15(5) annual credit convention to the combined contribution-reduced taxable income, NOT the special §34 reduction. Whether that convention is appropriate for the benefit and contribution-linked credits remains unresolved, as does the full effective-date audit; do not describe the candidate as verified tax treatment. Annualise combined reduced regular income once, compute progressive PIT and credit once, scale back to included days, subtract and valorise. Reuse shared `annualCredit` unchanged. The excluded wage alternative uses the existing detailed annual netting, or is absent for benefit-only years. No additional gross or days enter either pension calculation.

Fictional 1998 example: 380,000 regular gross (80,000 assumed standard mandate), 153 wage days; 105,000 GYES gross, 212 disjoint benefit days. Excluded net 266,442; included after contributions 435,150, PIT 44,882, net 390,268 for 365 days. Fictional 1999 full-year 240,000 GYES: 220,800 after contributions, PIT 17,664, net 203,136. These are local research calculations, not MÁK/independent observations. No automatic choice, no partial group maximisation, no 1997 GYED or unemployment netting extension. See FAV-09 and FAVOURABLE phase 115.

## Phase 116 — Maximum-payment research leads (no executable rates)

A proven statutory maximum may eventually supply a gross upper bound even
when a registry omits the benefit amount. This would not reconstruct the actual
payment. Research on 2026-11-27 found a material exception to simple unemployment
benefit ceilings:

- [6/1990 (I. 18.) MT](https://njt.jog.gov.hu/jogszabaly/1990-6-20-65),
  amending 114/1988 MT, specifies an ordinary pre-deduction upper limit of
  three times the minimum wage, effective on promulgation. Check the original
  and all subsequent amendments, exceptional rehabilitation supplements and
  the exact applicability to the older recorded benefit subtype.
- [1991 IV original §26(2)–(5)](https://mkogy.jogtar.hu/jogszabaly?docid=99100004.TV)
  specifies the daily basis (monthly / 30), ordinary ceiling three times the
  current minimum wage, **and** an exception for prior rehabilitation wage
  supplements. [1991 LXXXIX §11, §28](https://njt.jog.gov.hu/jogszabaly/1991-89-00-00)
  changes the ceiling to twice the minimum wage at benefit determination, but
  keeps the rehabilitation exception; the amendment applies to benefits
  determined after its commencement, not every payment in the following year.
  Exact promulgation/transition and continuing claims must be audited before
  using any ceiling. A broad unemployment service label cannot rule out these
  exceptions or establish the underlying scheme.

Thus an ordinary minimum-wage multiple alone is not a universal bound for
1990–92. Do not infer the maximum for a particular person from the payment
calendar year or use it for an absent amount yet. The remaining GYED/unemployment
contribution and notional tax audit is unchanged; phase 116 introduces only a
no-deduction upper-bound diagnostic on complete reported amounts (FAV-10).

## Phase 117 — Pre-2000 GYED transition evidence

[1996 XXII §36(1),(4)(b)](https://mkogy.jogtar.hu/jogszabaly?docid=99600022.TV)
(effective 1996-04-15) explicitly preserves the pre-commencement GYED rules
for children born before commencement, unless the eligible parent requests
GYES instead. Thus a 1997 GYED record is not inherently inconsistent with
abolition in 1996; the 2000 reintroduction does not establish its amount.
[89/1990 MT original §§49,66–67](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
sets earnings-linked 65%/75% and a minimum in the original regime. The
original §67 does not itself specify a universal monetary ceiling; this is
not evidence that there was no ceiling in the effective 1996 regime. Audit
amendments, incorporated sickness-benefit rules and transitional cases before
using any maximum. [4/2016 (III. 1.) AB decision](https://njt.jog.gov.hu/jogszabaly/2016-4-30-75)
provides additional historical context (1985 introduction and 2000
reintroduction), not a 1997 rate. Sources consulted 2026-11-27. No new
executable historical amount, rate or classification; use phase 117's reverse
threshold as a research target only.

## Phase 118 — GYED earnings-base ceiling research and contribution-only bounds

Primary-law checkpoints consulted 2026-11-27:
- [1992 IX §§6,49(1)](https://mkogy.jogtar.hu/jogszabaly?docid=99200009.TV)
  inserts T. §22/A with a 2,500 HUF daily maximum sickness-benefit earnings
  base effective 1992-03-01.
- [1993 VIII §§8–9,39(1)](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
  effective 1993-03-01 revises T. §§22 and 25, including the 2,500 HUF
  sickness-benefit rule for contributions paid up to the ceiling and the
  separate maternity-benefit earnings history and fallback.
- [39/1993 (II. 27.) Korm. §§11–14,50(1),(3)](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22)
  effective 1993-03-01 revises R. §§59/A,60,66,67. The new GYED formula
  refers to maternity-benefit daily earnings or, in its absence, the T. §25
  calculation and applies 65%/75%, subject to a minimum and special cases.
  The amended R. §67 applies only to claims beginning or resumed after
  1993-02-28. Later amendments and preserved awards under 1996 XXII still
  need review; the maternity-benefit alternative is not simply identical
  to the sickness-benefit ceiling.

Even a hypothetical ordinary ceiling of 75% of 2,500 HUF per day would
allow 684,375 HUF for 365 days before deductions. This is a research-scale
illustration, NOT an established universal 1997 GYED maximum. No inferred
missing amounts or new executable historical legal rates. For unemployment,
retain the phase 116 exception and claim-transition blockers; no simple
minimum-wage multiple is adopted. See FAVOURABLE phase 118 for reuse of the
already implemented BEN-01/BEN-05 contribution stage without PIT.

## Phase 120 — Preserved GYED and conditional 1997 tax threshold

Sources consulted 2026-11-27:

- [183/1993 (XII. 31.) Korm. §§1,5](https://njt.jog.gov.hu/jogszabaly/1993-183-20-22)
  replaces R. §67 effective 1994-01-01. It specifies 75% for two years of
  continuous insurance and 65% otherwise, with exceptions, the minimum and
  the reference to TGYÁS daily earnings or T. §25(2)–(3). It does not itself
  give a universal numeric maximum. Its §67(6) also incorporates R. §58.
- Gábos András, *A magyar jóléti rendszer*, Esély 1996/3,
  [article, printed p. 68 and notes 48–49](https://epa.oszk.hu/05500/05577/00045/pdf/EPA05577_esely_1996_3.pdf)
  describes the 2,500 HUF daily earnings-base ceiling as of 1995-03-12.
  The cited laws are 1992 IX (T. §22/A), 1993 VIII (T. §103/B) and
  183/1993 Korm. This is contemporary secondary corroboration, not proof
  of every 1996/97 award. In particular T. §25(3) uses a separate 180-day
  earnings history; the interaction with the ceiling must be established.
  The PDF text was accessible but the page-image request failed.
- [1996 XXII §36(4)(b)](https://mkogy.jogtar.hu/jogszabaly?docid=99600022.TV)
  preserves the prior GYED establishment/payment rules for children born
  before 1996-04-15. It is not sufficient by itself to establish the
  treatment of earlier award dates, resumed claims, arrears, exceptional
  awards or every historical earnings basis. Do not apply the 1997 general
  daily contribution ceiling to GYED as if it were the benefit ceiling.
- [1995 CXVII original §3 point 21 and Annex 1](https://njt.jog.gov.hu/jogszabaly/1995-117-00-00.0)
  distinguishes taxable social insurance benefits from exempt income; its
  original §34 names GYES but not GYED in the special tax reduction list.
  This is evidence for investigation, not a complete 1997 tax classification
  audit of preserved GYED. Check the effective 1997 exemption provisions
  and amendments before asserting full taxability.
- [1996 LXXXIII §§18,20](https://mkogy.jogtar.hu/jogszabaly?docid=99600083.TV)
  provides the 1997 progressive tax bands (20, 22, 31, 35, 39, 42%) and
  the wage credit of 20%, at most 3,600 HUF per eligibility month. These
  confirm the existing tax table. Independently, the 2026 award
  [Vhr §14(6), §15(2)–(5)(d)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100)
  uses the historical tax table and permits the notional 1997 credit of
  20%, at most 43,200 HUF, with no additional discretionary credits.
  The notional and actual credits are distinct.

For a hypothetical fully taxable isolated full-year 1997 amount, let `G`
be a complete gross ceiling. Ignore all contributions and allow the full
43,200 HUF credit even if the actual credit would be smaller. Then
`G - max(0, progressiveTax(1997,G) - 43200)` bounds the included annual net
under the existing whole-HUF rounding and tax assumptions. Monotonicity
follows because every marginal rate is less than 100%; reducing the amount
for contributions cannot increase the upper bound. This is not a new
historical deduction rate or net estimate. For illustration only, a
hypothetical 2,500 HUF earnings-base ceiling and 75% rate for 365 days
would give 684,375 HUF gross and a conditional 540,044 HUF net upper bound.
The ceiling itself is NOT yet established for all preserved GYED awards,
and a complete payment-year amount need not equal entitlement days times
an ordinary daily maximum. No inferred payment, cap or taxable status is
passed to the pension engine. See FAVOURABLE phase 120 for the inverse test.

## Phase 121 — Preserved GYED amendment chain and daily thresholds

Further source checks (2026-11-27):

- [1993 VIII §9](https://mkogy.jogtar.hu/jogszabaly?docid=99300008.TV)
  replaces T. §25: distinguish the sickness-benefit branch, the separate
  180-day earnings branch and its fallback capped at twice the minimum
  wage divided by 30. [39/1993 Korm. §§11–14](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22)
  supplies the associated daily-base mechanics. A ceiling on general
  contributory earnings does not by itself prove a daily GYED maximum
  across every award history. In particular check the 180-day branch.
- [43/1995 AB](https://njt.jog.gov.hu/jogszabaly/1995-43-30-75)
  annulled 1995 XLVIII §83 before entry into force. Do not use that
  proposed amendment to T. §25. 1996 XXII §36(4)(b) preserves the rules
  in force on 1996-04-14; reconstruct that effective version.
- [1996 LXXXVII §§12,27](https://mkogy.jogtar.hu/jogszabaly?docid=99600087.TV)
  raises the general daily contribution ceiling to 3,300 HUF in 1997.
  [Csabai Mérleg, January 1997, printed p. 6](https://behir.hu/web/content/merleg/1997/3/csabai-merleg-1997-3.pdf)
  (page image inspected) describes the 2,500 to 3,300 change and its
  effect on sickness/maternity calculations, but does not prove a new
  GYED ceiling. Neither amount is a verified universal GYED cap.
- The original 1995 CXVII §3 point 21 treats taxable social insurance
  benefits as wage; §34 names GYES/GYET, not GYED. Original Annex 1
  social exemptions do not name GYED. [1996 LXXXIII §2, §64 and Annex 1](https://mkogy.jogtar.hu/jogszabaly?docid=99600083.TV)
  changes the social-insurance-benefit definition (point 15) and social
  exemption point 1.3, not the wage definition or an explicit GYED
  exemption. This strengthens the fully taxable hypothesis, but does
  not complete the effective 1997 amendment and pension-notional-tax
  audit. Keep the existing conditional status.

Sensitivity only: at 75% for 365 days, hypothetical daily bases of
2,500 and 3,300 HUF would yield 684,375 and 903,375 HUF gross respectively,
with conditional net upper bounds of 540,044 and 674,259 HUF. Failure of
an upper-bound test proves neither favourable inclusion nor an actual
benefit amount. Arrears, exceptional payments, award histories and
legal grouping remain unresolved. No statutory cap is added to code.

## Phase 122 — Early unemployment award and payment regimes

Primary-law checkpoints consulted 2026-11-27. Distinguish award dates,
continued entitlement, entitlement days, and actual payment year. Neither
an insurance-period label nor a missing gross field identifies a regime.

| Regime / commencement | Ordinary amount ceiling | Exceptions / transition |
|---|---|---|
| 114/1988 MT as amended by [6/1990 (I. 18.) MT §§1(3–4),2](https://njt.jog.gov.hu/jogszabaly/1990-6-20-65), effective 1990-01-18 | 3 × minimum wage, before deductions | Rehabilitation earnings supplement may exceed ordinary ceiling; earlier original rule not directly retrieved from NJT |
| [7/1990 (I. 29.) MT §§4,6,8](https://njt.jog.gov.hu/jogszabaly/1990-7-20-65), effective 1990-01-01 | 2 × minimum wage for the separate transitional allowance; 75% of the earlier aid paid from day 181 | Up to 365 calendar days, distinct eligibility; 5% pension contribution, taxable |
| [1991 IV original §§26–27,58(1–2)](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0), effective 1991-03-01 | 3 × current minimum wage; daily earnings basis monthly / 30; 70% / 50% stages | Rehabilitation exception; existing awards at commencement continue under law applicable at determination; up to 360 + 360 days under original §27 |
| [1991 LXXXIX §§11–12,28](https://njt.jog.gov.hu/jogszabaly/1991-89-00-00), promulgated/effective 1991-12-29 | 2 × minimum wage at determination; daily earnings basis monthly / 30 | Rehabilitation exception retained; applies to benefits determined after commencement, not all payments from 1992; maximum duration changed to 360 + 180 days |
| [1992 XV §§1–2](https://njt.jog.gov.hu/jogszabaly/1992-15-00-00), effective 1992-03-26 | Does not amend §26 | Amends §27(5) severance-related delay, with its own 1992-01-10 reference |

Do not infer a 1992 twice-minimum-wage ceiling merely from the year. A
continued original Flt award may retain the prior regime. Even knowing the
ordinary applicable multiplier would not rule out the rehabilitation
exception, arrears, other included wages or other statutory benefit types.
See MINIMUM-WAGE-EVIDENCE phase 75 for the underlying dated wage values
and gaps; [10/1991 MüM §§1–2](https://njt.jog.gov.hu/jogszabaly/1991-10-20-39)
confirms the general 8,000 HUF from 1992-01-01 with lower sector exceptions.
The old aid's exact daily/monthly payment conversion, including rounding,
remains open. No automatic statutory ceiling or estimated amount is added.

### Contribution-stage extension (BEN-01, research only)

- [89/1990 (V. 1.) MT §§302(1–3),487(1)](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
  directly establishes 5% pension contribution on old unemployment aid
  from 1990-05-01. Extend `historicalBenefitContribution` with the distinct
  `oldUnemploymentAid` category for confirmed payments 1990-05-01 through
  1990-12-31 only. The 43% payer contribution in §302(2) is not a deduction
  from the recipient. Earlier original 114/1988 text was available only
  via a [secondary reproduction](https://www.kodb.hu/jsz/1988_114_mt_rendelet_7458352)
  (also indicating 5%); retain the earlier date boundary pending primary text.
- 7/1990 MT §§6(1),8(1) directly establishes 5% and taxability for the
  separate `transitionalUnemploymentAllowance`. Support confirmed payments
  1990-01-01 through 1990-12-31 only. No claim is made that the end of 1990
  was the legal end of either regime; it is a conservative prototype boundary.
- [51/1991 (III. 31.) Korm. §9, secondary reproduction](https://www.kodb.hu/jsz/1991_51_korm_rendelet_5112898)
  indicates a new R. §302(4), 5% for Flt unemployment allowance and entrant
  unemployment aid. The NJT original was unavailable; audit effective date
  and amendments before adding a 1991/early-1992 rule. Existing confirmed
  1992-03-01 onward 6% path remains unchanged (1992 IX §§22,49).
- [1990 CII (inserted §39/A, Annex point 37, §32)](https://mkogy.jogtar.hu/jogszabaly?docid=99000102.TV)
  (check §39/A as inserted) gives the 1991 employee credit of 250 HUF/month
  to specified old unemployment benefits too, and defines them by the
  pre-Flt decrees. The new Flt categories and effective amendments still
  require an audit. [1991 XC §29(1–2)](https://mkogy.jogtar.hu/jogszabaly?docid=99100090.TV)
  explicitly includes statutory unemployment allowance in income for the
  1992 tax regime. Actual tax credit eligibility is not itself proof of the
  pension-specific annualisation method or credit.

No new PDF classification or favourable-comparison path. Only known gross,
confirmed category and regime, actual payment dates within the supported
interval, and the existing provisional contribution rounding are accepted.
The broad historical unemployment label is still rejected for included
netting. Tests cover start boundaries, unsupported years and labels,
cross-year intervals and confirmation. Independent calculation validation
and the effective amendment chain remain open; no evidence promotion.

## Phase 123 — Preceding earnings and the unemployment assessment basis

Research checkpoints (2026-11-27):

- [114/1988 MT §§3(1–2),8(2), secondary reproduction](https://www.kodb.hu/jsz/1988_114_mt_rendelet_7458352)
  identifies average earnings, termination circumstances, a monthly / 30
  daily basis and a separate employer certificate. The original primary
  text and the full effective labour-law average calculation remain open.
  [6/1990 MT §§1(3–4),2](https://njt.jog.gov.hu/jogszabaly/1990-6-20-65)
  confirms the floor, ordinary ceiling and rehabilitation exception from
  1990-01-18. Neither confirms the original percentage table on its own.
- [1991 IV original §26(1–5)](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0)
  from 1991-03-01 uses labour-law average earnings, monthly / 30, 70%/50%
  stages, a minimum-wage floor (or the lower average earnings), adjustment
  of below-minimum benefits and the rehabilitation exception. Existing
  awards at commencement are preserved by §58(2).
- [1991 LXXXIX §§11,28](https://njt.jog.gov.hu/jogszabaly/1991-89-00-00)
  from 1991-12-29 for newly determined benefits changes Flt §26: preceding
  four completed calendar quarters before becoming unemployed, multiple
  employers, personal base wage at payment-date value, and an occupational
  national-average fallback if the earnings cannot be determined. The
  minimum is set at determination, with proportional adjustment of
  below-minimum benefits on minimum-wage increase, and the rehabilitation
  exception persists. The 70%/50% formula alone is not a universal bound.
- [4/1997 MüM §§1,3 and Annex 3.5](https://njt.jog.gov.hu/jogszabaly/1997-4-20-39)
  is later evidence of a separate employer average-earnings certificate;
  it explicitly repeals 11/1991 (XII. 29.) MüM. The original 1991 certificate
  could not be retrieved; do not apply the 1997 form retrospectively.

The current `EarningsRow` retains period totals and contribution fields,
not the labour-law average, monthly contractual base, actual working-time
reference denominator, or award history. Even complete annual pension
registry totals cannot establish those facts or exclude the occupational
fallback, minimum benefit, rehabilitation supplement, arrears or a different
regime. Do not divide annual totals by twelve or recognised calendar days
and assume a 70% legal upper bound. No private records in fixtures and no
requirement for applicants to reconstruct historical payroll. Use the existing
local source inspection to inspect preceding earnings, not as evidence of
an assessed average. Original award/payment records or an authoritative
amount confirmation would be stronger evidence. No automatic new legal rule.

## Phase 124 — Partial financial coverage

Recognised service intervals can cross years and cover a larger interval
than the earnings records. Do not equate absence of a financial row with
zero benefit. Preserve the union of matched financial-row days, days with
a positive reported contribution base, and days with a numeric reported
pension contribution (including explicit zero). These are row coverage,
not confirmed payment days. Sum recorded contributions as observations
only; do not infer a statutory employee rate or subtract them in notional
netting (Tny §22(6), Vhr §15). The meaning of historical reported bases,
contribution components, caps, payment year and possible arrears remains
to be verified. No new legal rule or evidence promotion.

For an isolated historical benefit year with no excluded annual earnings,
subtract the known base from the annual gross break-even threshold only
as a conditional research calculation. A negative remainder is
inconclusive, not proof that inclusion improves the average. For the
isolated early unemployment family, use the unresolved annual valorised
budget after complete years; solve the common remaining daily ceiling
with each year's known base plus missing-base days times the ceiling,
valorising each annual total once. No childcare headroom is borrowed.
This assumes known bases are complete gross for their row intervals and
all additional gross fits the stated bound. No missing amounts estimated,
no arbitrary grouping, no change to the pension paths. Synthetic tests
cover partial coverage, missing versus explicit zero, family isolation,
and the exact adjacent integer threshold.

## Phase 125 — Recorded contributions and partial family thresholds

Research checkpoints (2026-11-27, 2026 award preview):

- [Tny §22(6)(a), (7), text effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
  prescribes contribution amounts calculated using the statutory rates at
  payment, including special pension-calculation rates in §22(7). A recorded
  payment is evidence, not an automatic substitute for this calculation.
- [Vhr §§14(6),15(1),16(1), text effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22)
  applies the netting rules to conditional benefits and links divisor days
  to included earnings. Tny §22(2) refers to the amount of the benefit,
  not necessarily a reported capped contribution base. Tny §96(2)(f),(h)
  distinguishes earnings/contribution data from award/payment data in the
  register. Neither provision establishes the exact legacy export-column
  mapping for every benefit regime.
- [MÁK extract guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/kivonat-a-nyugdijbiztositasi-nyilvantartas-adatairol)
  identifies contribution-related earnings and service data and describes
  the data reconciliation process for incomplete extracts. It does not
  certify that every historical contribution-base cell is uncapped gross
  benefit, or that a paid pension-purpose contribution is the employee's
  entire statutory deduction. Original reporting instructions and effective
  benefit-specific regimes remain unresolved. No new historical rate.

Extend the existing single-unresolved-year family diagnostic to show the
remaining gross budget after subtracting the matched, positive reported
base for an isolated partially documented year. This also applies to the
conditional contribution-stage family comparison, without using recorded
contributions as deductions. The daily threshold divides the remaining
budget by the number of uncovered/zero-base days, not proven payment days.
Assume complete gross for covered periods and all other gross within the
remaining budget; do not infer missing amounts or confirm any statutory
ceiling. Negative remaining budget is inconclusive; zero is distinct from
unknown. Mixed years, excluded annual earnings and absent partial coverage
are not eligible. The included alternative remains unbounded and neither
pension path changes. Synthetic regression tests verify the exact adjacent
integer boundary, family isolation, observed-contribution independence,
and exhausted/absent coverage. No independent validation or evidence
promotion. Earlier 2026 award-date effective texts still need audit.

## Phase 126 — Evidence recovery, not imputation

See [MISSING-EARNINGS](MISSING-EARNINGS.md#phase-126--missing-conditional-benefit-amounts)
for the Tny §§43(3),96/B,96/D,100(2),22(4)–(5),80 research and the local
missing-interval diagnostic. No special substitute for permanently missing
benefit amounts was established. No new historical rate or evidence promotion.

## Phase 127 — Observed contribution ratios and retrospective reporting

Research checkpoints (2026-11-27):

- [89/1990 MT §302(1–3)](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
  distinguishes 5% old unemployment aid, 10% retraining support and the
  separate 43% payer contribution. The latter is not an employee deduction.
- [51/1991 Korm. §§9,19(1),(3), secondary reproduction](https://www.kodb.hu/jsz/1991_51_korm_rendelet_5112898)
  adds R. §302(4): 5% for Flt unemployment allowance and entrant aid,
  10% for training-related income replacement. The decree enters into
  force on 1991-04-01; §9 first applies to contributions due on that date.
  This is a due-date rule, not evidence that every March service day or
  every payment in a dated registry row is governed by it. The original
  primary publication and intervening amendments remain unverified.
- [1992 IX §§22,49](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00)
  establishes 6% pension contribution for allowance and entrant aid from
  1992-03-01, versus 6% pension plus 4% health for retraining/training
  replacement; 44% payer contribution is separate. Do not extrapolate
  those categories or components backwards to 1991.
- [183/1993 Korm. §§4–5](https://njt.jog.gov.hu/jogszabaly/1993-183-20-22)
  from 1994-01-01 requires employers terminating without a successor to
  report earnings for 1988-01-01 through 1992-02-29. [1995 XII §§22,24](https://njt.jog.gov.hu/jogszabaly/1995-12-00-00)
  extends retrospective reporting to employers and other bodies from
  1995-04-01, for submission in July–December 1996. [174/1995 Korm.
  §§38–39](https://njt.jog.gov.hu/jogszabaly/1995-174-20-22) supplies the
  reporting mechanism, applicable from 1996-01-01; [1996 LXVI §§10,43](https://njt.jog.gov.hu/jogszabaly/1996-66-00-00)
  from 1996-09-01 permits an authorised extension to 1997-06-30.
- [ÁSZ report 25025 (2025), Annex III, p. 19](https://www.asz.hu/dokumentumok/25025.pdf)
  (rendered page checked) distinguishes service records (MUNYI/TENYI),
  retrospective earnings certificates for 1988–February 1992, JENYI
  from March 1992, NYEENYI in 1997 and NYENYI from 1998. This is supporting
  evidence of different reporting streams, not proof of an error in a
  particular extract. Earnings amounts were outside the audit's scope
  (p. 5). [Adó Online, historical reporting overview](https://ado.hu/tb-nyugdij/a-nyugdijbiztositasi-adatszolgaltatas/)
  identifies ONYF 3516–29 as the retrospective earnings certificate;
  the original form, instructions and later export mapping remain open.

An observed 10% ratio in a row labelled unemployment allowance conflicts
with the secondary 5% provision, but cannot establish a different subtype,
statutory rate, reporting error, or whether the recorded contribution is an
employee deduction. A retrospective record is not necessarily a contemporaneous
payroll record. Keep BEN-03 unresolved; no new rate or netting path.

Expose same-row positive base and valid numeric contribution pairs, dates,
reported benefit kind and their arithmetic ratio in the local historical
financial-coverage diagnostic. Explicit zero contribution is an observation;
zero/blank base and blank/invalid contribution do not yield a ratio. Do not
compare annual sums covering different periods, classify a benefit by a ratio,
or use it as a deduction. Existing matched-row requirements and pension
results remain unchanged. Synthetic regression checks include distinct rates,
zero and missing data, and simplified-result independence. No personal data
in fixtures or documentation, and no independent legal validation claimed.

## Phase 145 — recovered 1991 primary provision

The original [51/1991 Korm.](https://njt.jog.gov.hu/jogszabaly/1991-51-20-22) (1991-04-01 text) is now directly inspected, via [195/1997 Korm. §28(1)](https://njt.jog.gov.hu/jogszabaly/1997-195-20-22.0). It confirms the earlier secondary-source description of §§9,19(1),(3), including 5% on ordinary allowance and entrants’ aid, 10% on training-related earnings replacement, and first application to contributions due April 1 (not an inferred payment-date boundary). §6 separately recognises service from March 1; §16 extends record-keeping under old R. §438(1)–(3). §5 excludes most Flt benefits from earnings under the then-current award law despite contributions; do not apply that exclusion or the §4 historical minimum-pension rule to a 2026 award.

[118/1991 Korm.](https://njt.jog.gov.hu/jogszabaly/1991-118-20-22) concerns enforcement, and [12/1992 Korm.](https://njt.jog.gov.hu/jogszabaly/1992-12-20-22) concerns sickness rules; neither inspected amendment changes R. §302. This is not a complete consolidation as of December 31, 1991. The 1991 XCIII bridge and 1992 IX change remain documented above. BEN-03 remains unresolved for automatic netting: March, due-date/payment mapping, effective chain, and the reported 10% ratio under an ordinary allowance label still need evidence.

GYED: [61/1996 Korm. §4](https://njt.jog.gov.hu/jogszabaly/1996-61-20-22) repeals old R. §§63,65–67 from May 1, 1996, after the April 14 preserved-rule reference date. It does not establish the ceiling applicable to a preserved 1997 award. See [PRIMARY-SOURCE-AUDIT](PRIMARY-SOURCE-AUDIT.md) for the version audit and remaining evidence. No new executable rates or pension selection.

## Phase 146 — dated consolidated NJT checkpoints

[Local source catalogue](legal-sources/SOURCES.md), NJT-02/04/05, confirms old R. §302 on 1991-03-01, 1991-12-31 and 1992-02-29 (all p. 57). The March text has the 5% unemployment assistance and 10% retraining provisions; the two later versions additionally contain §302(4), prescribing 5% for unemployment allowance and entrants' assistance, 10% for training earnings replacement. In February 1992 the payer's social insurance rate in §302(2) is 44% rather than 43% (note 120, p. 88; 1991 XCIII §3), not a change to the recipient deduction. R. §307(1), p. 58, in the December and February texts gives the general 10% pension contribution, which does not displace the specific §302 rate. The legacy reported-ratio discrepancy is unresolved; no inference of misreporting or alternative benefit classification. The April 1 due-date boundary and 1992 IX transition still require payment-date reconciliation. BEN-03 remains unresolved for an executable schedule.

NJT-06 (version .39, requested April 14, 1996) contains T. §22/A (p. 15), a 2,500 HUF daily sickness-benefit earnings-base ceiling, and R. §§66–67 (p. 18), including the 65/75% GYED formula. It does not by itself establish an unconditional 1,875 HUF GYED maximum: check maternity-base alternatives and preserved-award rules. NJT-07 (version .4, requested January 1, 1997) contains §3 point 21 (p. 3) and §§33–34 (p. 12), distinguishing taxable social insurance income from GYES/GYET special tax treatment. Both displayed effective intervals still need confirmation. No benefit amounts, grouping, deductions or pension results change.

## Phase 147 — Preserved GYED: branch audit and partial taxable threshold

The locally archived NJT-06 (.39, requested 1996-04-14; exact displayed interval still to be confirmed) provides the following primary-law distinctions:

| Provision (PDF page) | Finding | Limit |
|---|---|---|
| T. §22/A (15), T. §25(2), R. §60(1) (17) | The sickness-benefit base is capped at 2,500 HUF/day. The maternity-benefit branch expressly calculated by sickness-benefit rules uses that framework. | Conditional on that branch and applicable award law; not all T. §25 branches. |
| T. §25(3), R. §59/A(1–2) (17) | Separate 180-day earnings branch uses health-contribution-bearing earnings, including successive insurance relationships. | An annual contribution ceiling (T. §103/B(2),(4–6), pp. 64–65) is not by itself a ceiling on the average of a shorter reference period. Interaction with R. §60(1) needs authoritative confirmation. |
| T. §25(3), R. §59/A(3–4) (17) | Without the requisite 180 earning days, fallback based on twice the minimum wage divided by 30, limited by lower actual/contractual earnings (special unemployment branch). | Requires award date, applicable minimum wage and the actual branch. |
| R. §§66–67 (18) | GYED refers to maternity-benefit earnings base or T. §25(2–3), with ordinary 65/75% rates, minimum and special branches. | Do not multiply 2,500 by 75% and assert a universal cap; R. §19(1) also addresses multiple relationships. |
| R. §260(4) (57) | Monthly retrospective payment. | Service/entitlement dates do not prove which sums were paid in a given calendar year. |

1996 XXII §36(4)(b) preserves the prior establishment/payment rules, but earlier awards and their reference periods, resumed/exceptional claims and arrears remain unresolved. The 1997 general contribution ceiling of 3,300 HUF/day is not a verified GYED ceiling either. No legal monetary cap has been added.

NJT-07 (.4, requested 1997-01-01; exact displayed interval still to be confirmed) now supplies actual consolidated PIT evidence: §1(3) general taxability; §3 points 15 and 21 (p. 3), §33 and §34 (p. 12), and Annex 1 point 1 (p. 38). Ordinary GYED is not named in the social-benefit exemptions or the GYES/GYET special reduction. This strongly supports treating ordinary preserved GYED as taxable wage-type income, subject to the actual payment-year version and classification. §26(1) (p. 11) also provides the January 15 rule for qualifying employer-paid taxable social insurance benefits relating to the previous year. No automatic tax-year mapping or full statutory netting is inferred. The recorded contribution is not proof of an applicable 6% GYED rate: Tny §38(1)(e) distinguishes pre-2000 GYED service from later contribution-dependent service, and the historical payment-date contribution obligation requires separate verification.

For an isolated full-year 1997 GYED trace with a positive partially covered reported base, the existing conditional inverse annual tax threshold now also provides remaining gross and common daily headroom. First invert the annual net threshold using zero contribution deductions and one maximum notional credit, then subtract known gross (assumed complete for covered days); divide remaining headroom by missing days and floor. If the known amount exceeds the threshold, report inconclusive, not zero. Both gross-only and contribution-adjusted family research budgets may be used, but only within the existing hypothetical family partitions. Require all remaining payments to fit the threshold, no extra arrears or other amounts and correct year/tax classification. Neither a benefit estimate nor a statutory cap. No change to pension selection, annual earnings, divisor or service. Synthetic boundary tests exercise both budgets, exhausted headroom, absent coverage and mixed categories.

Next source request: 1975 II consolidated on 1997-01-01 and 1997-12-31 (T. §§103,103/A–C and transitional/benefit provisions), plus the NJT effective-interval screenshots for NJT-06 and NJT-07. The two 1997 social-insurance snapshots will help verify the actual GYED contribution obligation rather than extrapolating the general pension contribution rate.

## Phase 148 — 1997 contribution-base audit and early unemployment checkpoints

NJT-08 (.46, effective 1997-01-01–24) and NJT-09 (.54, effective 1997-12-13–31) are date-confirmed consolidated texts. Both contain T. §103/A(2) point 1 excluding employer-established and employer-paid social insurance benefits from the social-insurance contribution base (pp. 67/68 respectively). T. §103/B(1) links the individual pension/health contribution base to taxable income included in that base (pp. 67/69). T. §103(2) gives the general 6% pension and 4% health rates (NJT-08 p. 66), not an independent liability for every benefit. T. §103/B(7)–(8) explicitly impose pension contributions on GYET, nursing allowance and GYES under the amended 1996 regime; no corresponding GYED rule appears there in either checkpoint (pp. 68/69). R. §131(1)(c) recognises the GYED/GYES payment period for service (p. 39 in both), without stating a GYED contribution condition. Current [Tny §38(1)(e)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) likewise distinguishes pre-2000 GYED for service recognition. These provisions strongly support no ordinary employee contribution on employer-paid preserved GYED, not a general 6% deduction. The full payment-regime and transition audit, payer and source-field semantics remain open; the observed 6% ratio is not explained. Do not equate GYES with GYED, reclassify the source row or treat service recognition as proof of contribution liability. No executable GYED rate (including zero) added. Current Tny §22(2)(b) separately includes GYED conditionally when favourable, so absence of historical liability alone does not resolve inclusion. The zero-deduction upper-bound tax scenario remains a research scenario, not a confirmed netting rule.

For early unemployment, NJT-02/04/05 and NJT-03 (51/1991 §§9,19(3)) support 5% on old unemployment aid and ordinary Flt allowance under their distinct regimes. The research-only helper now accepts continuing old aid in 1991 and January–February 1992, and ordinary Flt allowance with payments entirely within April–December 1991 or January–February 1992, **only** with additional explicit confirmation of the applicable early contribution liability regime (including the due-date transition). The April 1 boundary is a conservative payment-window restriction, not a claim that §19(3) is a payment-date rule. March 1991 allowance payments, mixed March 1992 windows, generic labels, unconfirmed liabilities and training categories remain rejected. [1992 IX §§22,49](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00) establishes the existing 6% March-onward rule. No complete amendment-chain claim or automatic calendar allocation. Synthetic tests cover endpoints, leap day, missing confirmation and distinct categories; the helper remains disconnected from PDF preparation and full annual netting. No change to either pension amount, divisor, service, missing amounts, favourable grouping or release gates.

Additional source requests: NJT-06 (.39) and NJT-07 (.4) effective-interval screenshots remain outstanding. For the next focused audit, obtain consolidated 1995 CXVII as of 1997-12-31 if different from .4, and 1989 XLV as of 1991-03-01 and 1991-12-31 (or the relevant effective snapshots) for 1991 unemployment taxation. Original legacy reporting instructions and independent authority examples remain important.

## Phase 149 — dated 1991 PIT evidence and conditional unemployment tax threshold

NJT-10/11 (1989 XLV .1, effective 1990-12-31–1991-07-25; .3, effective 1991-08-16–1991-12-31) confirm the same §37(1) progressive tax bands (p. 13): 0% through 55,000 HUF; then marginal 12%, 18%, 30%, 32%, 40%, 50% above 55,000, 90,000, 120,000, 150,000, 300,000 and 500,000 respectively. No change to the existing tax table. §39/A(1) (p. 14) explicitly extends the 250 HUF monthly employee credit to retraining support, old unemployment aid and transitional unemployment allowance. §67 point 37 (p. 21) defines those by 1/1990 ÁBMH, 114/1988 MT and 7/1990 MT respectively. The new Flt ordinary unemployment allowance is not expressly named in that credit provision; original [1991 IV §36(1)](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0) treats its payment duration as time spent in employment, which is an indirect lead, not conclusive PIT classification. §§1–2,7,30,32 support general taxability in the absence of an exemption; no blanket exemption for ordinary unemployment allowance identified. The complete benefit-specific classification, midyear 1991 snapshot (1991-07-26–08-15), possible special rules and payment-year mapping remain open. No automatic payroll credit or tax classification from a generic registry label.

For the 2026 pension preview, [Vhr §§14(6),15(2)–(5)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) instead provide a specific notional deduction of 3,000 HUF from 1991 annualised tax. This is not a reconstruction of actual monthly credit eligibility, other personal tax allowances or the employee levy described in 1989 XLV §34(1)(f). The current text was rechecked for this research; applicability/independent calculation validation gates remain unchanged.

New conditional research sensitivity: reuse the existing isolated early unemployment family partial-gross threshold, assuming **all** 1991 included gross is taxable regular benefit income. For an assumed 1991 eligible divisor D (1–365) and entire annual gross G, use `G - round(max(0, progressiveTax(1991,G)-3000)*D/365)`. Omitting contributions and using unannualised G rather than G*365/D makes this a deliberately loose upper bound under the existing whole-HUF convention: the rounded tax function is monotone, its marginal rate is at most 50%, and the upper net function is nondecreasing. Compute it once for the full year's known plus hypothetical missing gross, not separately per source row. Valorise once per year; keep all other years on the gross-only bound. The common missing-day threshold is the integer inverse within the supported gross domain (up to 10^12 HUF in the taxed year), using the existing unresolved unemployment-only budget, never childcare headroom. Restrict to the existing isolated partial-financial-coverage diagnostic with a positive partially documented 1991 amount; complete years remain gross-only. No use of recorded contribution as a deduction. Require the covered bases to be complete gross, correct payment year/days, all missing gross within the common threshold and no extra payments. Not legal grouping, payment estimate or statutory cap. Tests exercise bracket values, proration, exact adjacent thresholds, exhausted budget, invalid days and ambiguous family labels. No changes to either monthly pension, service or divisor.

NJT-12 (1995 CXVII .13, effective 1997-11-03–12-31) confirms §3 point 21 (p. 3), §26(1) (p. 10), §§30,33–34 (p. 12) and Annex 1 point 1 (pp. 38–39): same ordinary taxable social insurance wage-type classification, 20% wage credit capped at 3,600 HUF per eligibility month, and GYES/GYET special reduction, not GYED. The 1997 general tax table agrees with the existing table. This corroborates NJT-07 and phase 147's conditional scenario, not the unresolved GYED contribution obligation or full-year payment mapping. No new GYED ceiling or deduction. NJT-06/07 exact validity screenshots still requested. Next sources: 1989 XLV as of 1991-08-01 and 1991 XC as of 1992-01-01 and 1992-12-31, if different, for early unemployment PIT.

## Phase 150 — intervening 1991 PIT snapshot and 1992 conditional annualised tax

NJT-13 (1989 XLV .2, effective 1991-07-26–08-15) fills the remaining 1991 PIT snapshot gap. §§37(1),39/A(1),67 point 37 (pp. 13–14,21) have the same bands and named old-scheme monthly credit as NJT-10/11. This does not establish an actual monthly credit for ordinary Flt allowance or resolve the 1991 reported-contribution discrepancy.

NJT-14 (1991 XC .0, original promulgated text, §60(1) effective 1992-01-01) and NJT-15 (.5, effective 1992-08-27–12-31) explicitly classify statutory unemployment allowance, training support, transitional unemployment aid and GYED as income in §29(1)–(2)(a) (p. 11 in both). §37(1) (NJT-14 pp. 14–15, NJT-15 p. 15) confirms the existing annual bands: 0% through 100,000 HUF; then 25%, 35%, 40% above 100,000, 200,000 and 500,000 respectively. No amendments to these specific provisions are marked in the year-end text; intervening 1992 snapshots have not all been independently inspected. Actual withholding/allowances and payment classification remain separate from pension netting. No table changes.

For the conditional 2026 pension research test, [Vhr §§14(6),15(2)–(5)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) prescribe annualisation and proration using 366 days for leap years, with no special 1992 annual credit. For isolated wholly taxable regular benefit income with complete annual eligible gross G and eligible days D, the new conservative research helper computes `G - round(progressiveTax(1992, min(10^12, round(G*366/D)))*D/366)`. It assumes zero contributions, with the cap on the annualised tax input only weakening the deduction for extreme synthetic inputs. This is an upper bound under the existing half-up rounding convention, not a reconstruction of actual payroll. The rounded net is monotone: a 1 HUF increase in G increases rounded annual income by at most ceil(366/D), then tax by at most ceil(0.4*ceil(366/D)), which is <= 366/D for each integer D in 1..366. The final prorated rounded tax therefore rises by at most 1 HUF. A smaller contribution-reduced gross cannot yield greater net under these assumptions. The inverse threshold uses the same whole-year valorisation and unresolved unemployment-only budget as phase 149; no borrowing from childcare. The existing gross-only and 1991-only results are preserved. Apply the 1992 sensitivity only to an isolated unresolved year with exclusively the explicit ordinary allowance label and within the existing partial coverage diagnostic; the label is not independent proof of tax liability. If the 1991 conditional sensitivity is available, include it in the new combined diagnostic; otherwise leave 1991 gross-only. Other years remain gross-only. No estimated payment, contribution deduction, new statutory ceiling, automatic inclusion, change to either pension or release-gate change. Tests cover all day counts near bracket boundaries, full and partial year, exact adjacent thresholds, unsupported labels, exhausted budgets and partition isolation.

Next research: obtain 114/1988 (XII.31.) MT as of 1990-10-09 and 1991-02-28 (or original and effective versions if distinct) and Flt 1991 IV as of 1991-03-01, 1991-12-28 and 1992-03-31, with validity screenshots. Inspect statutory amount limits, continued awards, rehabilitation exception and actual assessment-date rules, not assumed universal daily caps. NJT-06/07 effective screenshots remain outstanding.

## Phase 151 — unemployment amount limits and preserved awards

NJT-16/17/18 in the [local source catalogue](legal-sources/SOURCES.md) provide the following dated evidence. The first Flt snapshot covers both requested 1991 dates; the second covers 1992-03-31. The final 114/1988 MT snapshot covers 1991-02-28, not 1990-10-09; the contributor's authenticated interface offered no historical selector. Its notes identify the January amount amendment and December repeal of §5(2). [6/1990 MT §§1(3–4),2](https://njt.jog.gov.hu/jogszabaly/1990-6-20-65) directly confirms the amended amount rules effective January 18, 1990. This supports the relevant October provisions, not a fully inspected October consolidation.

| Scheme | Amount rules | Ordinary limit and exceptions |
|---|---|---|
| 114/1988 MT §§3–4 (NJT-18 p. 2) | Monthly average / 30; first 180 days 70/65/60%, subsequently 60/55/50% depending on termination category; 365 days within three years | Gross minimum 80% of minimum wage subject to lower earnings; maximum 3 times minimum wage; §3(5) rehabilitation supplement can exceed limit |
| [7/1990 MT §§4,6,8](https://njt.jog.gov.hu/jogszabaly/1990-7-20-65) | Transitional allowance 75% of ordinary aid from day 181; up to 365 days; effective 1990-01-01 | Minimum 80% subject to lower aid; maximum twice minimum wage; separate benefit category |
| Flt §26 (NJT-16 p. 6) | Monthly average / 30; 70%, then 50% | Current minimum wage, maximum 3 times; lower-earnings and rehabilitation exceptions |
| Flt §26 (NJT-17 p. 6) | Prior four calendar quarters or alternative reference earnings; monthly average / 30; 70%, then 50% | Minimum wage at award, maximum twice that wage; lower-earnings and rehabilitation exceptions |

Flt §58(2) (NJT-16 p. 11) preserves prior establishment rules for benefits in payment on March 1, 1991. [1991 LXXXIX §28](https://njt.jog.gov.hu/jogszabaly/1991-89-00-00) applies the amended provisions to awards made after commencement (December 29, 1991 per the Flt version index). Calendar year of payment or registry dates alone do not identify the governing award regime. 114/1988 MT §6(1–2) specifies taxable income, 5% pension contribution and monthly retrospective payment; §7 distinguishes insured/service time from the then-applicable earnings exclusion. 7/1990 MT §6 likewise specifies taxable income, 5% contribution and retrospective payment. Do not transplant historical award exclusions into the 2026 Tny rules or identify a legacy benefit subtype from its contribution ratio.

Ordinary limits are reference values only. Rehabilitation supplements, preserved awards, unknown benefit subtypes, minimum-wage history and payment/entitlement mapping prevent a universal annual or daily gross upper bound. No inferred missing amount, rate promotion, automatic inclusion, change to either pension or release-gate change. Preserve the existing conditional inverse thresholds. Next evidence: original minimum-wage decrees, award subtype/date and payment coverage, ONYF 3516–29 instructions and authority grouping examples.

## Phase 152 — minimum-wage reference evidence

NJT-19/20 and MINIMUM-WAGE-EVIDENCE phase 152 confirm the April 1991 general wage and specified 1992 industrial cooperative transition dates. The general monthly amounts used as ordinary reference values remain unchanged; neither these amounts nor the sector-specific wage exceptions establish a universal benefit ceiling. Continue to require award regime/date, benefit subtype, rehabilitation exception and actual payment coverage evidence. No change to conditional proof logic or either pension estimate.
