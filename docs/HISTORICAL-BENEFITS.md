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
