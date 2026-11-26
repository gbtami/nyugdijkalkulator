# Benefit-specific netting — experimental, 2026-11-25

This is the narrow next step for Tny 22(2) comparisons, not an interpretation of a personal registry. Payment-date rules determine the relevant historical contributions and tax category. Vhr 14(6) directs these benefits through the pension netting procedure in Vhr 15. Distinguish statutory pension contributions from ordinary employee contributions, and distinguish tax-exempt income from income taxable with an allowance. Neither actual withheld tax nor actual take-home pay is the pension net base.

## Implemented scope

`netIsolatedBenefit` accepts one independently confirmed category and its entire annual gross pension contribution base and eligible days. There must be no other income or benefit, no special contribution exemption, no unresolved cap or payment-year issue. The result is pre-valorisation and includes a trace. `isolatedBenefitYear` builds an included/excluded annual pair for `compareFavourable`; this still requires independent legal grouping confirmation. The original reviewed API remains unchanged; a subsequent assumed isolated modern benefit path shares its internals (see FAVOURABLE.md for the narrower automatic boundaries).

| Category | Supported payment years | Pension contribution | Notional tax |
|---|---|---:|---|
| GYES (gyermekgondozási segély / gyermekgondozást segítő ellátás) | 2013–2026 | 10% | Exempt |
| GYET (gyermeknevelési támogatás) | 2013–2026 | 10% | Exempt |
| GYED (gyermekgondozási díj) | 2013–2024 | 10% | 16% in 2013–15, 15% in 2016–24 |
| Ordinary álláskeresési járadék | 2013–2026 | 10% | 16% in 2013–15, 15% from 2016 |

These dates are conservative prototype boundaries, not dates when benefits necessarily became subject to these rules. 2012 and earlier remain unimplemented for complete netting. A separate contribution-stage prototype covers selected 1990s dates; see [HISTORICAL-BENEFITS.md](HISTORICAL-BENEFITS.md). Do not equate pre-retirement jobseeker assistance or other similar labels with ordinary jobseeker allowance. The 2025 GYED tax-base allowance is a separate research item: Vhr 15(2) disregards additional income tax deductions/credits, so zero actual withholding alone cannot justify zero notional tax. Block both 2025 and 2026 GYED until specifically reviewed.

For taxable benefits, let R be gross reduced by 10%, Y days in calendar year and D confirmed eligible days. Annualise R × Y/D, apply that year's existing flat-rate tax table, prorate the resulting tax × D/Y, subtract from R. For exempt benefits there is no notional tax. These calculations follow the existing provisional whole-HUF rounding stages. No 18.5% ordinary employee contribution, no personal tax allowances, no actual paid-contribution substitution. Example (invented): 120,000 HUF full-year gross gives 108,000 HUF net for GYES/GYET; taxable benefits give 90,720 HUF in 2014 or 91,800 HUF in 2016. These are unit-test expectations, not MÁK oracle observations.

## Primary-source register (consulted 2026-11-25)

- Tny 22(2)(a,b,h), 22(6,10): https://net.jogtar.hu/jogszabaly?docid=99700081.TV ; Vhr 14(6), 15(1–6), 16: https://net.jogtar.hu/jogszabaly?docid=99700168.KOR . Current 2026 consolidated texts; (h) refers to (a–f), not (g).
- Old Tbj 19(2), 26(1–2): [2013-05-03 snapshot](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.66) and [2020-01-01 snapshot](https://net.jogtar.hu/jogszabaly?docid=99700080.TV&timeshift=20200101&txtreferer=00000001.TXT). The 10% rate and benefit-specific obligation are present in both. Old Tbj replaced on 2020-07-01; new Tbj 25(2), 37(1–2): [promulgated version](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0) and [current consolidated text](https://net.jogtar.hu/jogszabaly?docid=A1900122.TV). Both 2020 halves use the same ordinary benefit rate.
- Szja 3 point 21(b,d), Annex 1 point 1.7: [2014-02-25 snapshot](https://njt.jog.gov.hu/jogszabaly/1995-117-00-00.123), [current text](https://net.jogtar.hu/jogszabaly?docid=99500117.TV). Annex 1 point 1.7 was amended by 2013 CCV §62 (2014); GYES and GYET exempt. Existing MÁK Annex 3 tax table supplies 16% and 15% rates. MÁK and NAV describe GYED as taxable, with the new allowance from July 2025; [NAV family allowance explanation](https://nav.gov.hu/ado/szja/szja-kedvezmenyek/csaladi-kedvezmeny). Independent effective-date audit for each supported year and examples remain release gates.

## Older historical evidence and missing sources

See [HISTORICAL-BENEFITS.md](HISTORICAL-BENEFITS.md) for the subsequent dated amendment research, contribution-only implementation, and superseding source requests. The earliest years are not merely smaller amounts at today's rates. Do not use an employee rate table for special benefits.

- [1996 XXII §4](https://mkogy.jogtar.hu/jogszabaly?docid=99600022.TV) establishes a 6% GYES pension contribution in the amended 1990 XXV §13/E. Need effective-date consolidated 1996–97 texts and applicable transitional provisions.
- [Original old Tbj](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0) §19(2) originally scheduled 7% in 1998, 8% in 1999, 9% in 2000, but scheduled rates can be superseded by subsequent amendments. Do not use the original schedule as a historical table. §26 distinguishes benefits. Need consolidated payment-date versions (including private-fund treatment, caps and GYED reinstatement from 2000).
- [2010-08-18 Szja snapshot](https://njt.jog.gov.hu/jogszabaly/1995-117-00-00.82) treats GYES/GYET as *adóterhet nem viselő járandóság*. This is not identical to an exemption in a progressive tax regime. See also 1997 CV amendment to Szja. Need date-specific treatment and its translation to Vhr 15 notional tax (particularly mixed years and statutory tax credits).
- [Original Flt](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0) establishes unemployment benefits but the employee contribution financing the unemployment fund is not necessarily the pension contribution on unemployment benefit. Obtain consolidated 1975 II and [89/1990 MT](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65) (1991–92 payment dates), and the effective versions of 1991 XC and 1995 CXVII income tax statutes for early unemployment and childcare benefits. In particular, identify statutory pension deduction and tax treatment on the actual benefit, not the employee's contribution to the unemployment fund.

Most useful independent evidence: a published, anonymised or fictional official pension calculation worksheet for GYES/GYED or unemployment with the annual gross, pension contribution, notional tax, divisor days and included/excluded alternatives; or written methodological guidance from MÁK about applying Vhr 15 to adóterhet nem viselő járandóság and about grouping multiple conditional periods. No actual personal records in the repository.

## Next gates

Verify earlier effective versions; verify 2010–12 supergross rules and historic caps before extending; compare mixed annual income netting, overlapping benefits/employment, actual payment dates, and the grouping rule. Do not assume that distinct benefit periods can be independently optimised. No user-facing estimate or PDF prefill changes in this patch.
