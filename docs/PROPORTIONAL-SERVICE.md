# Proportional service time — phase 68 (2026-11-26)

## Legal and data evidence

- [Tny §39(1)–(2), §20 and annex 2](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00), consolidated version effective 2026-09-27: qualifying below-minimum contribution bases after 1996-12-31 reduce service for the amount, not the entitlement. The present rule exempts full statutory working-time and vocational training contract employment, and separately covers qualifying agricultural producers and KATA. The historical amendment chain and earlier 2026 award-date versions remain incompletely audited.
- [Vhr §56(1)–(2), §16(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), consolidated version effective 2026-07-01: compare contribution-bearing earnings for a calendar-year insurance period against applicable minimum wages, multiply the ratio by the calendar days and round fractional days upward. Complete months use monthly minimum wages; incomplete months use one thirtieth per day. Suspended or non-contributory periods must be excluded from the minimum-wage calculation. The unreduced earning-day divisor is a separate quantity. No change to coverage or entitlement.
- [MÁK service-time input guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-figyelembe-veheto-szolgalati-ido-kiszamitasahoz), pp. 1–3, accessed 2026-11-26: expects already calculated amount-specific service years; example 1 uses full-year 2017 part-time employment, 1,250,000 HUF annual earnings, 1,530,000 HUF minimum wage total and 299 recognised amount-days. Our exact ratio and upward rounding reproduce that day count. Example 2 (sickness benefit) separately adds sickness days to reduced paid days; not implemented. Example 3 is KATA, not implemented.
- [KSH minimum wage series](https://www.ksh.hu/stadat_files/mun/hu/mun0190.html), accessed 2026-11-26, supports the existing historical table for the implemented window, including Feb 2021 and Dec 2023 changes. [426/2025 Korm. rendelet §2](https://njt.jog.gov.hu/jogszabaly/2025-426-20-22) confirms 322,800 HUF from 2026-01-01. Use statutory monthly minimum wage, not guaranteed wage minimum or statutory daily wage rate.

The supported parser recognises the statement explicitly labelled entitlement service time and the per-insurance recognised days. It does not recognise an authoritative amount-service statement, working hours, or all exclusions. A low reported wage alone does not establish that the rule applies, or that it is the complete contribution base. Do not request historical payroll data. Assume ordinary eligible contribution base and applicability (no full-time/training exception) only in the narrowly matched scenario below. This is a D-level PDF preparation assumption even though the arithmetic has an official worked example.

## Implementation

`pdf/proportional-service.ts`: whole-calendar-month interval wholly within a single year, 2017–2019 and 2021–2026 (first window around the official 2017 example; exclude pandemic 2020, defer earlier historical scope). One recognised employee insurance row and one matching regular-only employee earnings row with identical dates, positive integer income, no bonus/other base, unpaid period or overlap. Require fully recognised calendar days equal to prepared earning days; use only the complete ordinary annual proposals. Sum actual monthly minima over covered months, not 30-day approximations or year-end minimum × months. Exact integer upward rounding; cap reduced days at full duration. No change to income, contribution deductions, tax, divisor, coverage threshold, or entitlement count. Partial months, multiple rows, concurrent periods, mixed benefit years, KATA and other category-specific scenarios retain the previous explicit no-reduction assumption rather than inferring missing details. No reduction before 1997; 1997–2016 support remains future work. No new extraction of amount-specific authority statements.

Both automatic methods use the same estimated amount-service days because the MÁK input guide also expects them. Subtract the sum of supported annual reductions from the reconciled entitlement count. Keep the latter for coverage and pension type. Both favourable alternatives share the same service amount; ordinary detailed netting refinements also use it. Phase 68 withheld estimates below 15 completed amount-years; phase 70 removes that restriction (see below). Manual review and manual calculation unchanged. UI shows the amount-specific duration, separately displays entitlement when reduced, and provides per-year minimum-wage arithmetic and assumptions.

## Validation

Official 2017 example validates 299 days only, not PDF classification or final pension. New fictional full career uses 1,250,000 HUF in 2017 and 3,600,000 HUF in other 2006–2025 years. Entitlement and divisor remain 7,305 days; amount service 7,239 days (19 years 304 days), multiplier 51% rather than 53%. 2026-12-01 hypothetical amount 257,355 HUF, versus 267,445 HUF for the same earnings without reduction. Neither figure is an independent official pension calculation. Test coverage includes threshold, leap month, changing minima, unsupported dates/records, cumulative annual reductions, coverage and benefit/mandate combination. The previous very-low-wage favourable comparison test now adds earlier recognised service to keep the amount-year minimum; the original short scenario tested withholding until phase 70, which now tests successful comparison.

Run `npm test`, `npm run build`, `uv run --group fixtures python scripts/make-synthetic-pdf.py --proportional-service /tmp/proportional.pdf`, and `node scripts/test-proportional-service-pdf.mjs /tmp/proportional.pdf`. Authentic PDF semantics and working-time exceptions, remaining historical categories, partial months and sickness, independent final-amount comparison and Firefox validation remain outstanding. Synthetic-only release gate unchanged.

## Phase 69 — partial months and ordinary sickness benefit (2026-11-26)

Rechecked [Vhr §56(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.63) for 2026 awards and the [MÁK service-time input guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-figyelembe-veheto-szolgalati-ido-kiszamitasahoz), p. 3, example 2 (accessed 2026-11-26). It explicitly shows full-year 2014 part-time employment, sickness benefit 2014-08-05–2014-09-30 (57 days), 800,000 HUF annual wages and 308 earning days. The minimum-wage reference is ten full paid months at 101,500 HUF and four paid days at 1/30 of that monthly minimum. The guide rounds the resulting reference to 1,028,533 HUF, then shows 240 reduced paid days and adds the 57 sickness days back, giving **297 amount-specific days**. Entitlement remains 365 days; earnings divisor remains 308. Our implementation retains exact thirtieths in the denominator (1,028,533⅓ HUF here), not a truncated daily rate or rounded ratio; both approaches give 297 in the official example. The example alone does not establish rounding of all intermediate amounts at boundary cases; exact rational arithmetic is our documented choice. [KSH minimum wage series](https://www.ksh.hu/stadat_files/mun/en/mun0190.html) confirms 2014–2016 monthly minima of 101,500, 105,000 and 111,000 HUF.

For the previously matched ordinary employee scenario, expand the supported earnings years to 2014–2019 and 2021–2026. `proportionalPeriodService` counts fully paid calendar months at the applicable monthly minimum, and every remaining paid calendar day at one thirtieth of its month's minimum (including changes between months). When sickness is supported, calculate proportional paid service and add the recognised sickness days back in full. Retain the single matched wage and insurance interval, full recognised insurance days, regular-only positive income, no extra contribution base or other income, and the previous unknown-working-time applicability assumption. Require each absence to have an exact ordinary `Táppénz` hint from a closed, ruled, unambiguous earnings row; date bounds and stated absence days must match, amounts must be blank/zero, absences must be within the matched wage interval and must not overlap. The snapshot retains a boolean hint, never raw text; ambiguous continuation revokes it. The paid day count must equal the already prepared annual divisor. The source inspection and annual trace show the reason for the treatment. Generic unpaid leave, accident sickness, ambiguous labels, partial recognition, multiple wage/insurance intervals, overlapping absences or other income remain outside this refinement. Existing coverage guards still apply. The underlying baseline's earlier handling of other absence types is not changed. No additional historical questionnaire, new rate, or change to entitlement, earnings, divisor or detailed benefit alternatives.

Independent evidence is limited to the two MÁK day-count examples. The new synthetic PDF reproduces example 2's wage and sickness records in the fictional 2006–2025 career. Both modes use 7,305 entitlement days, 7,237 amount-service days (19 years 302 days) and 7,248 divisor days. Hypothetical 2026-12-01 pension: 255,685 HUF, versus 265,715 HUF without proportional service reduction for the same earnings and divisor days. Tests include partial start/end months, leap February, changing minimum wages, out-of-range/duplicate absences, ambiguous labels and preserved fallback. Run `uv run --group fixtures python scripts/make-synthetic-pdf.py --sickness-service /tmp/sickness.pdf` and `node scripts/test-sickness-service-pdf.mjs /tmp/sickness.pdf` after build. The 2014–2016 effective-rule/exception audit, authentic PDF classification and independent final-amount comparison are still outstanding, as are 1997–2013, 2020, other categories. Sub-15 amount-years were addressed in phase 70 below. Synthetic-only gate unchanged.

## Phase 70 — amount-specific service below 15 years (2026-11-26)

[Tny annex 2, §§18,20(2)–(4),39,43(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00), consolidated version effective 2026-09-27, and [MÁK multiplier table](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Faz-oregsegi-nyugdij-kiszamitasahoz), accessed 2026-11-26: for proportionally reduced service below 15 years, reduce 43% by two percentage points per missing year. The original provision is also present in the 2023-01-01 NJT version (`1997-81-00-00.92`); the current annex also references §19. Scope is existing domestic proportionally reduced scenarios and the 2026 award pack, not a new international-eligibility pathway or a complete award-date amendment audit. Use completed 365-day years as in the existing scale; 14 years 364 days yields 41%, 15 years yields 43%, and less than one completed year yields 13%. The positive-days input requirement is a conservative engineering boundary (zero total amount-days not supported), not a newly identified statutory minimum.

`servicePercent` now accepts nonnegative integer completed years. `pensionAmount` requires positive integer amount-days not exceeding unscaled service; 15 unscaled years for partial and 20 for full remain unchanged. The existing §20(4) exception to the minimum pension continues to apply below 20 amount-years. Coverage and divisor days use existing unscaled rules, and both benefit alternatives and ordinary detailed estimates share the same amount-time. PDF preparation no longer withholds solely because amount-time is below 15 years. Manual development form accepts 0 completed years with positive remaining days, rejects an entirely zero duration and still validates entitlement independently. No change to historical category, netting or proportional-day selection assumptions.

Local tests check all new multiplier entries, exact year boundaries, negative/fractional/zero days, excess amount-time, insufficient entitlement, inconsistent pension type, minimum exception and benefit comparison. Fictional `--short-amount-service` PDF uses half the applicable annual minimum wage in 2014–19 and 2021–25, ordinary 3,600,000 HUF in other years of the standard career. Eleven reduced years each yield 183 amount-days; total reduction 2,004 days, 7,305 entitlement and divisor days, 5,301 amount-days (14 years 191 days), multiplier 41%, 154,885 HUF on 2026-12-01. Run `uv run --group fixtures python scripts/make-synthetic-pdf.py --short-amount-service /tmp/short.pdf` and `node scripts/test-short-amount-service-pdf.mjs /tmp/short.pdf` after build. These are synthetic software tests, not independent official pension amounts. No authentic PDF verification or official sub-15 final-amount example; synthetic-only release gate unchanged.


## Phase 71 — historical ordinary employee service, 1997–2013 (2026-11-26)

For the 2026 award scenario, [Tny §39(1), consolidated 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00) explicitly applies the amount-specific reduction to periods after 1996-12-31. The [original promulgated Tny §39 and §102](https://mkogy.jogtar.hu/jogszabaly?docid=99700081.TV) likewise give the 1997 earnings boundary despite the general 1998 award commencement date. The [MÁK service-time guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-figyelembe-veheto-szolgalati-ido-kiszamitasahoz) expressly uses the post-1996 boundary and the ordinary KSH minimum wage. Apply the existing Vhr §56 arithmetic for the 2026 award, not the pension award methodology as it stood in each earnings year. The full historical amendment chain and earlier award-date versions are not certified by this change; the Tny §3 protection of acquired rights, 1997 service recognition, special categories and full-time exceptions still need authentic-case validation. The PDF supplies no working hours; the existing applicability and pension-base assumptions remain explicit (D-level).

[KSH STADAT 20.1.1.62](https://www.ksh.hu/stadat_files/mun/hu/mun0190.html), accessed 2026-11-26, confirms every monthly ordinary minimum in the target range (all January 1 effective dates; 2003 unchanged, July 2009 ordinary minimum unchanged): 1997–2013: 17,000; 19,500; 22,500; 25,500; 40,000; 50,000; 50,000; 53,000; 57,000; 62,500; 65,500; 69,000; 71,500; 73,500; 78,000; 93,000; 98,000 HUF. No rate-table changes. The KSH series also lists the 12,200 HUF minimum as effective March 1, 1995, whereas the existing table has February 1; this is outside the proportional-service period and is not modified here. Reconcile the original legal decree and MÁK minimum-wage annex separately before changing that pre-1997 supplementation input.

`proportionalPeriodService` now accepts 1997–2019 and 2021–2026. Single fully matched ordinary regular-only earnings and insurance, partial months and unambiguous recognised sickness days use the unchanged phase-69 algorithm. Pre-1997, pandemic-year 2020, overlapping/multiple relationships, special regimes, unverified absences and nonemployee cases remain outside this refinement. No historical questionnaire; unchanged earnings, entitlement, divisor, coverage and benefit branches. Both estimates use the same reduced amount time. The UI updates the supported interval and retains explicit full-time exception and other-year fallback explanations.

Unit tests cross-check all 17 annual minima, half-minimum-wage ratios, at/above/just-below threshold, 1996/1997 boundary, historical partial month and leap-year sickness example, and historical PDF reduction. Fictional `--historical-proportional-service` PDF adds full-year 1997 (102,000 HUF) to the standard career and replaces 2006 and 2013 wages with 375,000 and 588,000 HUF. Each reduced year contributes 183 of 365 days. 7,670 entitlement and divisor days, 7,124 amount-days (19 years 189 days), 51% multiplier, 230,240 HUF for 2026-12-01. Run `uv run --group fixtures python scripts/make-synthetic-pdf.py --historical-proportional-service /tmp/historical-service.pdf` and `node scripts/test-historical-proportional-service-pdf.mjs /tmp/historical-service.pdf` after build. These are local synthetic validations; the earlier two official worked examples validate day arithmetic only. Authentic field semantics, intermediate rounding, exceptions, full effective-date audit and independent final-amount comparison remain outstanding. Synthetic-only gate unchanged.


## Phase 72 — 2020 pandemic relief and contribution-floor boundary (2026-11-26)

**Primary law is controlling.** KSH series used in phases 68–71 are statistical cross-checks, not verification of the applicable statutory value or commencement date. The earlier minimum-wage decrees and amendment chain require a primary-source audit; the 1995 date discrepancy stays open. Do not change values on the strength of the statistical series alone.

Primary sources checked for the new scenario:

- [367/2019 (XII. 30.) Korm. rendelet §2(1)](https://njt.jog.gov.hu/jogszabaly/2019-367-20-22): ordinary monthly minimum wage 161,000 HUF from 2020-01-01 (existing table, no change).
- [61/2020 (III. 23.) Korm. rendelet §1(2)–(4), 2020-04-11 text](https://njt.jog.gov.hu/jogszabaly/2020-61-20-22) and [2020 LVIII §34(2)–(3)](https://njt.jog.gov.hu/jogszabaly/2020-58-00-00): sector-specific March–June 2020 payment relief explicitly preserves entitlement and benefit amounts. Do not derive a pension base by dividing actual paid contributions by a standard contribution rate. This does not resolve pension-specific statutory netting for every relief case; the existing netting assumption is unchanged.
- [2019 CXXII §27(1)–(3), §97(1), §104(7), 2020 transitional text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.4): new Tbj from July 1; the 30% minimum contribution base difference is waived for July and August and the income base is determined under §27(1). September onward, eligible low-wage employees may have a base above their actual wages, subject to statutory exceptions. [Tny §22(1)(h)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00) expressly recognises the 30% minimum for periods after 2020-08-31 when the lower limit applies. A single annual salary total cannot reveal monthly top-ups. The statutory minimum base is distinct from the proportional-service minimum-wage denominator.

The pure proportional arithmetic now permits 2020 if a base is supplied. For PDF preparation, extend the same narrow matched ordinary employee assumption only to periods ending by 2020-08-31, including partial months and explicitly identified fully recognised sickness. Periods including September or later in 2020 retain the disclosed no-reduction fallback, not an assertion that the full period counts legally. No guessing a monthly allocation, no changes to contribution netting, divisor days, entitlement or special categories. The existing 2021–26 wage-as-base assumption also needs a contribution-floor audit; this patch exposes the limitation without changing previously supported post-2020 results. The actual field semantics and full-time exception remain unresolved. No historical questionnaire.

Synthetic `--2020-service` fixture replaces 2020 with Jan–Aug wages of 644,000 HUF, 244 days and minimum reference 1,288,000 HUF; proportional service 122 days. Across the career: 7,183 entitlement/divisor days, 7,061 amount days, 19 completed years in both cases, hypothetical pension 261,560 HUF on 2026-12-01. The unchanged completed-year multiplier means the amount is the same without the reduction in this example. Unit tests cover the exact August boundary, 2020 leap month, zero paid contribution and fallback for crossing and later periods. PDF.js integration script added but not executed in this session: pinned dependencies unavailable, npm DNS failed. 926 dependency-free tests passed using JS emitted by global TypeScript 5.8.3; full TypeScript compilation, PDF-border test file, PDF.js integration and production build not verified. Synthetic-only release gate unchanged.

## Phase 73 — employee contribution floor (2026-11-26)

### Primary-law evidence and scope

- [2019 CXXII (Tbj), text effective 2020-08-13](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.4), §4 point 14.1, §27(1)–(3), §77(1), §104(7): use the ordinary monthly minimum wage in force on the first day of the month. For insured employment under §6(1)(a), the ordinary base is at least 30% of that minimum. The employer pays the difference in contributions when actual income is below the lower limit. July–August 2020 difference waived; effective earnings-period boundary for the floor is 2020-09-01. Partial-month employment, suspension, sickness/accident sickness and specified child-care unpaid days require proration. Certain benefit recipients and full-time students are exempt; absence of those labels in the PDF does not prove absence of exemption.
- [Tbj 2026-01-01 text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.37) and [2026-07-01 text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.39), same ordinary employee 30% rule and employer difference; later categories and amended exceptions not implemented here. The intervening amendment/exception chain is not exhaustively audited. The employee scenario assumes no exception at any relevant date; do not extend it to mandates or entrepreneurs merely because they have a contribution base.
- [Tny §22(1)(h), §22(6), §39(1), 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), and [2026-01-01 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.102): for periods after 2020-08-31, the 30% minimum is included for pension-average earnings if the floor applies; §22(1)(h) current wording established by 2021 LIII §3(2). This is a statutory pension base, not additional cash paid to the employee. §39 uses pension-contribution-bearing earnings for proportional service. [Vhr §56(1)–(2), 2026-07-01 text](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.63) provides the yearly period ratio and upward rounding. Using the floor-adjusted base also for §39 is the documented interpretation in this synthetic scenario; the exact relationship between §22(1)(h) and Vhr §56's actually earned income wording still needs independent validation. Apply existing pension-specific notional netting to the adjusted base, not the actual employee-paid amount or employer reimbursement. Independent netting and final amount validation pending.

Ordinary monthly minimum-wage inputs checked directly against §2(1) of each decree, including the repeal/successor dates where applicable (not KSH):

| Earnings interval | Monthly minimum | 30% floor | Primary law |
|---|---:|---:|---|
| 2020-09-01–2021-01-31 | 161,000 | 48,300 | [367/2019 (XII. 30.)](https://njt.jog.gov.hu/jogszabaly/2019-367-20-22), from 2020-01-01, repealed 2021-02-01 |
| 2021-02-01–2021-12-31 | 167,400 | 50,220 | [20/2021 (I. 28.)](https://njt.jog.gov.hu/jogszabaly/2021-20-20-22), February wage change, repealed 2022-01-01 |
| 2022-01-01–2022-12-31 | 200,000 | 60,000 | [703/2021 (XII. 15.)](https://njt.jog.gov.hu/jogszabaly/2021-703-20-22) |
| 2023-01-01–2023-11-30 | 232,000 | 69,600 | [573/2022 (XII. 23.)](https://njt.jog.gov.hu/jogszabaly/2022-573-20-22) |
| 2023-12-01–2024-12-31 | 266,800 | 80,040 | [508/2023 (XI. 20.)](https://njt.jog.gov.hu/jogszabaly/2023-508-20-22), §§3–4(1), December wages; §4(2) separately specifies January 2024 for minimum-wage-based benefits |
| 2025-01-01–2025-12-31 | 290,800 | 87,240 | [394/2024 (XII. 12.)](https://njt.jog.gov.hu/jogszabaly/2024-394-20-22) |
| 2026-01-01–2026-12-31 (supported year) | 322,800 | 96,840 | [426/2025 (XII. 23.)](https://njt.jog.gov.hu/jogszabaly/2025-426-20-22) |

Existing minimum wage table agrees for all these values. No change to rates or tables. This is a check of the cited ordinary statutory wage values, not a complete historical applicability/exception audit. Earlier minimum-wage audit and the 1995 date discrepancy remain open.

### Preparation and limitations

The floor is **monthly**. Even if an annual total exceeds 30% of the annual minimum, some months may have individual top-ups. E.g. September and October 2020 wages of 20,000 and 100,000 yield combined base 148,300, not max(120,000, 96,600) = 120,000. Do not divide annual totals equally or apply a blanket annual floor. Do not infer the base from actual paid contribution amounts.

`assumedContributionFloor` reuses matched ordinary employee source checks. Accept exactly one complete calendar month per earnings year, from September 2020 through 2026, with a matching fully recognised insurance period, positive regular-only wage and no absence, bonus, other contribution base or overlapping record. Assume the wage is the full pre-floor monthly contribution base and all relevant employee exemptions are absent; actual PDF semantics and monthly payment allocation are not confirmed. Take max(wage, 30% monthly minimum); preserve the source wage and store a separate floor/base/service trace. Both automatic methods use the adjusted earnings with standard notional deductions, and the same adjusted base for the existing proportional-service arithmetic under the above explicit assumptions. No change to divisor or entitlement days. No change to manual path. For other years containing post-August-2020 employee wages, mark the floor as unresolved in the per-year trace and assumptions, retaining existing earnings and service preparation (including the late-2020 no-reduction fallback and post-2020 wage-as-base reduction assumption where supported). This is not a finding that the floor is inapplicable. No historical questionnaire. Partial months, absences, mixed/concurrent records, multiple months, zero wages, exemptions, and actual authority base fields remain outside this new scenario. Release gate unchanged.

### Validation

Synthetic `--contribution-floor` PDF replaces the ordinary 2020 record with September 1–30 wages of 16,100 HUF, floor-adjusted pension base 48,300 HUF, 9 amount-days (instead of 3 for a hypothetical no-floor proportional scenario), 30 entitlement/divisor days. Whole career: 6,969 entitlement and divisor days, 6,948 amount-days (19 years 13 days), 51% multiplier, 267,025 HUF hypothetical pension for 2026-12-01. Independently assembled local engine inputs confirm this result; hypothetical proportional no-floor branch gives 266,955 HUF (not an official comparison). Tests verify statutory month changes, exact and one-forint boundaries, August/September boundary, unknown allocation, absences, bonuses, original records unchanged, separate day counts and baseline/detailed consistency. Run `uv run --group fixtures python scripts/make-synthetic-pdf.py --contribution-floor /tmp/floor.pdf` and after build `node scripts/test-contribution-floor-pdf.mjs /tmp/floor.pdf`. Pinned npm dependencies unavailable in this sandbox; full compilation, PDF.js-dependent tests/integration and production build not verified. Dependency-free tests run on emitted JS with global TypeScript; synthetic PDF visually checked. Authentic fields, independent legal interpretation/official final amounts and Firefox testing pending.

## Phase 74 — general minimum-wage primary-law audit (2026-11-26)

See [MINIMUM-WAGE-EVIDENCE](MINIMUM-WAGE-EVIDENCE.md) for individual decree provisions and intervals, the resolved general February 1995 date, agricultural/fishing-sector exceptions, and the missing original 1998 decree. The general 1997 and 1999–2019 values agree with the executable table. The sector-specific employment minimum does not by itself establish the pension-specific reference. No new inference of employer industry or other historical data, no changed calculations, no independent final-amount verification. Historical applicability and release gates remain open.


## Phase 76 — concurrent proportional service grouping (2026-11-26)

### Primary rules and unresolved interaction

- [Tny §§39(1)–(2), 43(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00), consolidated version effective 2026-09-27: proportional recognition for eligible contribution-bearing relationships after 1996-12-31 affects the amount under §20, with full statutory working-time and vocational-training contract exceptions. Count the same period only once. The latter establishes a calendar-day limit, not a prescription for pooling contribution bases or merging already rounded fractional service days.
- [Vhr §56(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), consolidated version effective 2026-07-01: establishes the annual/insurance-period reference, ratio, upward rounding and exclusion of non-contributory days. It does not expressly specify in these provisions whether overlapping eligible sub-minimum bases should be pooled before computing the ratio, or how independently reduced periods should be reconciled. Vhr §16(3) is an earnings-divisor rule, not evidence for the proportional-service grouping algorithm. Earlier award-date versions and special-category amendment chains are still open.
- [2003 CXVI §§97(3), 108(1)](https://mkogy.jogtar.hu/jogszabaly?docid=a0300116.TV&pagenum=2): the changed proportional rule applies to awards after 2003-12-31 and explicitly covers insurance after 1996-12-31. This supports the separation of earnings-period boundaries and commencement-date rules already used in our 2026 scenario. [Kúria published decision 179 (2025), paragraphs 20–26](https://kuria-birosag.hu/hu/kuriai-dontesek/179-nyugellatas-megallapitasa-iranti-eljarasban-tny-67-ss-anak-megallapitott) reinforces the distinction between entitlement and amount service, including when a final service recognition decision exists. It does not resolve concurrent low-base grouping. Judicial interpretation is supporting evidence, not a new legislated parameter.

No decisive primary provision or independent official concurrent worked example located in this phase. Do not equate aggregate pension earnings, shared contribution ceiling, union of insured days, or divisor days with a verified proportional-service base for overlaps. The existing parser also cannot establish same-category relationship identity, actual weekly working hours, special exemptions, monthly contribution-floor allocations, or the attribution of income across overlapping and nonoverlapping portions. Even coextensive periods do not settle the legal grouping choice.

### Discriminating synthetic arithmetic (not alternative legally approved rules)

Use two hypothetical Tny §39-eligible relationships spanning the same 365 days in 2019, no absences, full recognised entitlement; assume reported earnings equal the applicable contribution bases. The general monthly minimum is 149,000 HUF (324/2018 Korm. rendelet §2; MW-01), annual reference 1,788,000 HUF. Reuse the single-period arithmetic solely to illustrate possible grouping differences:

| Base per relationship | Each individually, rounded up | Combine bases before rounding | Sum separately rounded counts, capped at 365 | Largest individual count |
|---:|---:|---:|---:|---:|
| 894,000 | 183 | 365 | 365 | 183 |
| 600,000 | 123 | 245 | 246 | 123 |

None of these columns establishes the legally permissible reconciliation. Merely capping a sum at the union duration does not resolve double counting or rounding. In the 20-year fictional career, replacing the 2019 amount-service duration of 365 by 183 would change 7,305 to 7,123 amount-service days and the multiplier from 53% to 51%, leaving entitlement and divisor days at 7,305. The final amount depends on which interpretation is applied. These are hypothetical comparisons, not bounds on the actual official result.

### Implementation and validation

Preserve the pre-existing no-proportional-reduction assumption for every successfully prepared concurrent-baseline year (1997–2019, 2021–26), and disclose it explicitly in the shared automatic assumptions and affected annual details (`unresolved-concurrent-proportional-service`). This is not a finding that the year qualifies for full amount-specific service. Independently supported single-relationship reductions in other years are still applied; historical ceiling and detailed mandate refinements are unchanged. Existing unsupported overlap/identity cases remain blocked. No user questionnaire, grouping optimisation, new pension formula or legal evidence upgrade. Unit tests cover the two coextensive examples and coexistence of the warning with an independently supported reduction. Existing concurrent and capped-concurrent integration fixtures retain their amounts and verify the new assumption. Independent grouping/rounding evidence, authentic field validation and release gates remain open.

Phase 90 extends the shared exact arithmetic to non-recognised unpaid leave in the restricted 2013–2019 PDF preparation; `insuredDays` excludes that leave. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md) for the calculation and retained guards.

## Phase 91 — authority statement scope (2026-11-27)

The [official calculator user guide](https://kalkulator.onyf.hu/resources/docs/nyugdijkalkulator-hasznalati-utmutato.pdf), p. 1, explicitly says reconciliation decisions and official certificates do not determine proportional service time, only service for entitlement. Page image checked 2026-11-27. The [current MÁK reconciliation guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-adategyeztetesi-eljaras) likewise describes recognition of service and qualifying time. The [current Tny §§20,39,67,96/B(3),(8)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00) distinguishes award calculation from registry reconciliation. [Kúria Kfv.VII.45.095/2024/4, paras 21–29](https://kuria-birosag.hu/hu/kuriai-dontesek/179-nyugellatas-megallapitasa-iranti-eljarasban-tny-67-ss-anak-megallapitott) confirms that proportional amount-service determination in the award procedure is not a reduction of entitlement service protected by §67. It also identifies the 2004 change: [2003 CXVI §§97(3),108(1)](https://njt.jog.gov.hu/jogszabaly/2003-116-00-00) applies the amended rule to awards commencing after 2003-12-31. This is an award-date boundary, not a change to the post-1996 income boundary for current awards. Earlier award regimes remain outside the 2026 preview.

Consequently do not search for or automatically trust an amount-service total in the supported reconciliation PDFs. No new parser grammar or override; a pension-award decision is a different document type and is not supported. Preserve the existing entitlement-only narrative matching and independent amount-service assumptions. The Hungarian automatic preview now always shows the reported entitlement duration and estimated amount duration separately, including when assumed reduction is zero. Synthetic negative tests ensure amount-specific or Nők 40 labels alone are not extracted as entitlement, and a separate amount statement does not override an entitlement statement. These are parser scope tests, not validation of authentic award decision layout. No new calculation, rates, evidence upgrade or release gate change. Working-time exceptions, concurrent and special-regime proportional service still need evidence.

## Phase 92 — ordinary insured mandate with a reported base

For the 2026 award preview, [Tny §39(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) expressly references new Tbj §6(1)(f) and (2) and covers income periods after 1996-12-31. The [historical Tny §39](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.74) references old Tbj §5(1)(g) and (2); ordinary insured mandate is in that category (old Tbj §5(1)(g), [2013-07-01 checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.67), [2020-01-01 checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.100)). [New Tbj §§6(1)(f),12](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0) is the corresponding ordinary category from 2020-07-01. The full-working-time exception in §39 concerns employment, not a genuine civil-law mandate. The ordinary insurance eligibility comparison uses 30% of the minimum wage, not the full minimum-wage reference used for proportional pension service; see CONTRACTUAL-ELIGIBILITY. [Vhr §56(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) supplies the annual/period reference and upward rounding. Sources rechecked 2026-11-27; the full historical amendment, transition, special-category and payment attribution audit remains open.

Restrict the new preview to income 2013-01-01–2019-12-31, using MW-01 general minima and the existing exact single-period arithmetic. Only an already successfully prepared `reported-base-baseline` year with exactly one fully recognised `contractor` insurance row and exactly one `contractor` earnings row with identical dates, no competing records or special evidence, and a positive reported base matching the prepared regular amount and divisor qualifies. Assume the base is the complete pension-contributory income attributable to those dates, with no hidden noncontributory days or special regime. Matching labels/dates do not prove identity or complete source semantics. No working-hour assumption is needed for this genuine mandate scenario. For a conservative plausibility guard, require the aggregate base to be at least 30% of the period reference; this is not a statutory annual insurance test and does not establish monthly eligibility. Below this amount, or outside this narrow scenario, retain the previous no-reduction assumption explicitly (`unresolved-mandate-service`), not an exclusion of income or reversal of recognised days. Existing blocked records remain blocked. Concurrent years retain their separate unresolved grouping assumption. No expansion to `other-work`, company members, entrepreneurs, EKHO, KATA or the new 2026 long-term mandate category.

`assumedMandateService` uses the reported base rather than the gross fee, with full monthly minima and 1/30 per partial calendar day. Both estimates use the same service reduction (including zero at/above reference), unchanged earnings/divisor and recognised entitlement; the existing detailed 17% netting assumption remains independent. The annual trace and `assumed-mandate-service` label identify the assumption separately. Synthetic 2019: 894,000 HUF / 1,788,000 HUF × 365 rounds up to 183 days; a 20-year career retains 7,305 entitlement and divisor days, but has 7,123 amount-service days (19 completed years, 51%). Tests cover the 30% aggregate boundary (536,400 HUF), half/full/above-minimum, 2013/2019 boundaries, leap year, partial month, accumulated reductions, detailed mode, split records, out-of-window and below-threshold fallback, unsupported categories and existing conflict guards. No independent mandate pension example or authentic populated base validation, no statutory engine/rate or release-gate change; evidence D.


## Phase 93 — ordinary insured company entrepreneurs

For the 2026 award preview, [Tny §39(1)–(2), 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) enumerates new Tbj §6(1)(a), (b), (f) and (2), and separately extends the rule to specified agricultural and KATA regimes. Ordinary company entrepreneurs (new Tbj §6(1)(e)) and sole proprietors (d) are not enumerated in §39(1). Compare [new Tbj §6 and §4 definitions, 2024-03-09 checkpoint](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.28), [old Tbj §5(1)(e)–(g), §§27–28, 31, 2017-11-28 checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.90), and the historical Tny checkpoint from phase 92. [MÁK service-time guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugellatasra-jogosito-szolgalati-ido) lists the applicable categories, excluding ordinary entrepreneurs. Sources inspected 2026-11-27; a complete historical amendment audit is not claimed. The award rule is distinct from historical contribution obligations: old Tbj §§27–28 and 31 establish minimum bases, exceptions and concurrent obligations, not a §39 service reduction. Tny §38(2) excludes relevant contribution-debt periods; recognition is not inferred from a company label or a positive payment.

Terminology: `self-employed` means egyéni vállalkozó (sole proprietor), `company-member` means a hypothesised insured társas vállalkozó, not an employee or every shareholder. The latter can include a sole Kft. member under [Ptk §3:208](https://njt.jog.gov.hu/jogszabaly/2013-5-00-00.3); the number of owners does not determine the insurance category. Actual personal participation or the relevant management relationship, and its legal form, matter. An owner may instead work as an employee or under a mandate. Do not equate company profit or dividend with personal pension-contributory remuneration. KATA requires distinct treatment; ordinary labels alone cannot prove its absence.

Phase 93 adds only a conditional explanatory trace `ordinaryCompanyService` and shared assumption `ordinary-company-service` for already successfully prepared, fully matched, nonoverlapping reported-base years containing only company-member or primary-company-member sources, 2013-01-01–2019-12-31. This is a conservative preparation window, not a statutory start/end. The previously assumed ordinary insured regime remains an assumption; do not extend the classification to generic owners, KATA, EKHO, mixed categories, concurrent years or unsupported source records. Preserve recognised service without §39 reduction; no recalculation of contribution debt, floor, tax regime, reported base or divisor. Other years retain their previous assumptions. No new arithmetic, rate, parser grammar or release approval. Sole proprietors need separate preparation/regime review despite the same statutory exclusion.

Synthetic 2019 comparison: 894,000 HUF for 365 recognised days. An ordinary mandate gives 183 amount-service days under phase 92; an ordinary company entrepreneur retains 365. The latter's earnings and divisor remain unchanged; the synthetic 20-year career retains 7,305 entitlement and amount-service days and 53% multiplier. Tests cover both company labels, window boundaries, partial period, coexistence with a separate mandate reduction and existing rejection guards. Authentic classification/base semantics, full historical amendment chain and independent company-specific pension validation remain open. Evidence status D.

## Phase 94 — ordinary sole proprietorship, pre-KATA

For the 2026 award preview, Tny §39(1) enumerates Tbj §6(1)(a)–(b), (f) and (2), not (d) (ordinary sole proprietor); §39(2) separately includes insured KATA. See [Tny, 2026-07-01 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.100), [old Tbj, 2020-01-01 text](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.100), §5(1)(e), and [new Tbj](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00), §6(1)(d). Tny §38(2)(a) separately addresses contribution arrears; do not restore unrecognised days. Sources checked 2026-11-27. No new historical rate or contribution-base inference. The new trace applies only to already prepared matched sole-proprietor-only years 1997–2012 (ORD-21), conditional on ordinary insured classification. No arithmetic change. 1992–96 retain existing historical preparation without a §39 trace. The statutory KATA exception and generic post-2012 source ambiguity prevent extension; see ORDINARY-INSURED-INCOME phase 94. Authentic classification, complete historical audit and independent amounts remain open.

Phase 95: [KATA](KATA.md) records the historical fixed benefit bases and compares the existing arithmetic against MÁK day checkpoints. No automatic service reduction for KATA yet; 2016 and 2021 disagreements remain unresolved.

Phase 98: Tny §39(2) covers agricultural producer insurance after 2007-12-31. A research-only confirmed-base helper covers 2008–2019; no automatic estimate. See [AGRICULTURAL-PRODUCER](AGRICULTURAL-PRODUCER.md).

## Phase 139 — disjoint employment and insured mandate (2026-11-27)

For the 2026 award preview, rechecked [Tny §39(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) (2026-09-27 text) and [Vhr §56(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) (2026-07-01 text). The former covers ordinary insured employment and mandate (Tbj §6(1)(a),(f)) after 1996, subject to the full statutory hours/training exceptions; the latter specifies the calendar-year calculation over the duration of the insurance relationship, separate full-month/partial-month minima, and upward day rounding. The [2008 NAV 0808 instructions](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2008%2F0808%2F0808) pp. 90–91, row 544 (rendered p. 91 checked) support calculating/reporting proportional days on termination of an insurance relationship, not authority for the award formula. No independent authority example for two disjoint relationships was found. Separate period calculation and rounding (rather than pooling annual bases) are a documented conditional interpretation, not a verified authority outcome.

`assumedSequentialWageMandateService` is restricted to the already accepted ORD-47 sequential baseline with exactly one fully recognised, exactly matched employment and one mandate interval, nonoverlapping, positive regular-only wage and mandate base, no identified special regime or absence. The new window is 1999-01-01–2009-12-31 and 2011-01-01–2012-12-31. 1997 historical mandate classification and the original 1998 minimum-wage decree remain unresolved; 2010 is excluded by ORD-47. Use the existing general minimum-wage table (MW-01; 1999 sector exception remains unresolved), with no new wage values. Assume the wage and reported mandate base are complete pension contribution bases, ordinary general minimum applies and the employment is not exempt from proportional reduction. As in SRV-13, reject mandate amounts below 30% of the period's general minimum reference as an aggregate plausibility guard, not a reconstruction of eligibility: original [old Tbj §5(1)(g)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0) referred to the preceding month's minimum, later text uses the current minimum. The guard deliberately does not resolve monthly eligibility or its amendment chain.

Use `proportionalPeriodService` separately for each interval, cap each result at its recognised duration, then sum the independently rounded days. Never offset a low base with above-minimum earnings in a different relationship. A 2006 synthetic example: Jan–Jun wage 450,000 HUF / 375,000 HUF reference gives all 181 days; Jul–Dec mandate 120,000 HUF / 375,000 HUF gives 59 of 184 days; sum 240, reduction 125. Both methods share the amount-specific service reduction; entitlement, divisor, eligible earnings, netting, coverage, benefit comparison and recognised service are unchanged. MÁK export continues to use the calculated completed amount-years (so the export may change). The UI shows each calculation and an explicit fallback for other sequential records, including multiple potentially fragmented relationship rows, below-guard bases, and the early unsupported years. Concurrent service grouping remains unresolved (SRV-04). Tests in `pdf-estimate-historical-contracts.test.mjs` cover the supported years, fallback boundaries, reversed order, leap February, partial months, gaps, no pooling, multiplier and export. Local synthetic tests only; actual working hours, sector-specific reference, historical classifications, base semantics, grouping/rounding and independent final amount remain outstanding. Public release gate unchanged.

## Phase 140 — isolated historical insured mandates (SRV-21)

Extend the phase 92 single-relationship scenario to 1999-01-01–2012-12-31 income for the supported 2026 award preview. Rechecked [Tny §39(1), 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and the [original old Tbj §5(1)(g)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0); reuse Vhr §56(1)–(2), SRV-13/20 and the directly checked general minimum-wage references in MW-01. The historical Tbj classification and monthly insurance test are not re-adjudicated; the preceding-month versus current-month threshold and sector exceptions remain open. The 30% aggregate check is only a conservative plausibility guard under the assumed general reference, not a proof of eligibility. 1997 classification and 1998 original minimum-wage decree remain unresolved. No new rates or wage values.

Require one exactly matched, fully recognised ordinary mandate interval and a complete positive contribution base equal to the prepared regular amount, no other income/absence/special evidence, dates within the income year and before award. Retain the same explicit fallback for split records, low implausible bases, other categories and 2020 onward; tighten the existing special-evidence checks. Use `proportionalPeriodService` unchanged, full monthly reference and 1/30 for partial days, upward day rounding. 2010 isolated service is independent of the January netting transition: an already prepared full-year 2010 base can support service even though the detailed contribution refinement is unavailable; an eligible post-January-10 interval can use both. No extension of mixed 2010 preparation.

Synthetic 2006 example: 375,000 HUF / 750,000 HUF reference gives 183 of 365 days. Both estimates (where prepared) and MÁK export use revised completed amount-years; entitlement, earnings, divisor and coverage are unchanged. Tests cover each new year, early and late boundaries, half/full/above-minimum and 30% boundary, partial leap February, 2010 full-year netting fallback and supported February–December interval, unchanged annual earnings and export. Authentic base/date/category evidence, sector exceptions and independent award validation remain open. Evidence D; no public release approval.

## Phase 141 — ordinary insured mandates, 2020–2025 (SRV-22)

Extend the existing single matched mandate assumption to 2020-01-01–2025-12-31 income for the supported 2026 award preview. Old Tbj §5(1)(g) applies through 2020-06-30; new [2019 CXXII §6(1)(f), original text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0) from 2020-07-01 and [2025-07-01 text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.36) retain the 30% income test for ordinary mandate insurance. In both new-Tbj versions §27(2) refers to §6(1)(a), not (f): the employment contribution floor does not apply to ordinary mandates. §104(7) waives the floor difference for July–August 2020; neither this nor the September employment boundary changes the ordinary mandate service reference. The intervening amendment chain and exceptional insurance/base regimes are not exhaustively audited. Already recognised insurance is not reassessed. Retain the SRV-13/21 aggregate 30% plausibility check, not a reconstruction of monthly eligibility.

[Tny §39(1), 2026-01-01](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.102) and [2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) refer to new Tbj §6(1)(a)–(b), (f) and (2); ordinary mandates under (f) remain within scope. Reuse [Vhr §56(1)–(2), 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), existing MW-01 general wage table and the phase 73 decree references. January 2021 uses 161,000 HUF; February onward 167,400. November 2023 uses 232,000; December 266,800 under the existing wage-effective-date reference assumption (508/2023 §4(1); its §4(2) benefit-reference distinction still requires pension-specific independent validation). No new wage or contribution rates. Full-year references: 2020 1,932,000; 2021 2,002,400; 2022 2,400,000; 2023 2,818,800; 2024 3,201,600; 2025 3,489,600 HUF. A half-reference base gives 183 amount-days for either 365 or 366 recognised days. An unsplit 2020 reported base can support service without allocating earnings across the netting transition; split source records still retain the previous fallback. No contribution-floor adjustment, changes to earnings, entitlement, divisor, coverage, benefit selection or netting. Both modes where prepared and private MÁK export use revised amount-years.

**2026 distinction (unresolved implementation):** [2025 LXXXIII §§64–65, 71(a)–(c)](https://njt.jog.gov.hu/jogszabaly/2025-83-00-00.5), effective 2026-01-01, defines separately registered long-term mandates, adds Tbj §6(1)(l), excludes them from (f), and extends the §27(2) floor and §27(3) exceptions to them. [Tbj 2026-10-01](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00) confirms this. Tny §39(1) in the two checked 2026 award versions does not enumerate (l). This is evidence against automatically applying the ordinary mandate proportional rule to long-term mandates; it is not an implemented full-service entitlement determination. Verify Tny §22/37/38, floor/base reporting, any later amendments and authentic registry labels before supporting the new category. Keep all 2026 mandate proportional-service cases on existing fallback; the explicit long-term label remains an unsupported category rather than an alias for ordinary mandates. No inference from contract length or a reported amount. No new public release approval; evidence D for the narrow 2020–25 assumption, U for new category implementation.

Synthetic tests check all six years, both 2020 boundaries, the 2021 and 2023 minimum-wage changes, partial periods, exact 30% and one-forint-below boundaries, full/above-reference bases, split records, unchanged 2026 fallback and separate label parsing. Independent pension authority calculation and authentic base/classification evidence remain outstanding.

## Phase 142 — pre-Tbj ordinary insured mandates, 1997 (SRV-23)

For income in 1997-01-01–1997-12-31 and supported 2026 awards, the promulgated [1996 LXXXVII §§1(2), 8, 27(1), (3)](https://mkogy.jogtar.hu/jogszabaly?docid=99600087.TV) replaces old T. (1975 II) §10(3), explicitly includes personally performed mandate work in point (b), and adds §54(6) covering the listed insured categories including §10(3), with the ordinary full-time exception. Its service provision applies to service acquired after 1996-12-31. [203/1996 (XII. 23.) Korm. rendelet §§3, 18–19](https://njt.jog.gov.hu/jogszabaly/1996-203-20-22), effective 1997-01-01, replaces old R. §8 (mandate insurance duration and unpaid periods), §126(1) (recognised service), and introduces §126/B(1)–(2) (relationship/year reference, complete months, 1/30 for partial months, upward rounding). This is direct historical support for the ordinary 1997 category and arithmetic, not an extrapolation of the Tbj that commenced in 1998. For the actual supported award use Tny §39(1) and Vhr §56, as in SRV-13/21/22; the full amendment/acquired-rights audit remains open.

[239/1996 (XII. 27.) Korm. rendelet §§2(1), 3(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1996-239-20-22) supplies the existing general 17,000 HUF/month value, effective 1997-01-01; the 14,500 HUF sector exception through May remains unresolved for pension reference purposes. No new wage values. Extend only the exactly matched isolated ordinary mandate path, under the existing complete reported-base/general minimum/no special regime assumptions. Retain the 30% aggregate plausibility guard as a conservative preparation restriction, **not** a statutory 1997 eligibility threshold; the 1996 amendment replaces the earlier old T. §10(3) wording and the complete 1997 eligibility/amendment chain is not reconstructed. Use authority-recognised insurance, never establish insurance from a reported amount. No expansion of mixed or split relationships. Both prepared pension modes and private MÁK export use revised amount-time; entitlement, earnings, divisor and coverage unchanged. Synthetic regression cases cover the full year, June partial month, general-reference guard and full recognition boundaries, and retained 1998 fallback.

1998 remains excluded from the new path: [Jogtár's compilation](https://net.jogtar.hu/jogszabaly?docid=00000001.MIN) gives 19,500 HUF from 1998-01-01, and [228/1998 §3(4)](https://njt.jog.gov.hu/jogszabaly/1998-228-20-22) confirms repeal of 223/1997 (XII. 8.), but the original decree text and its possible sector provisions could not be retrieved (NJT direct link unavailable; Arcanum archive access denied). See MW-01. No evidence upgrade for 1998, no independent amount validation, no change to release gates.

## Phase 143 — ordinary isolated mandates in 1998 (SRV-24)

For 1998-01-01–1998-12-31 income and supported 2026 awards, [223/1997 §§2(1),3(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-223-20-22) now confirms the existing 19,500 HUF monthly general reference and 17,000 HUF sector exception through February. Original [Tbj §5(1)(g), 1998-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0) includes ordinary insured mandates; its preceding-month eligibility test is not reconstructed. Reuse Tny §39 and Vhr §56 for the 2026 award and SRV-13/21/23 guards. Only the single exactly matched isolated scenario is extended, under the general-reference and complete-base assumptions; no sector inference, new wage values or mixed/fragmented-record support. Both modes and MÁK export use revised amount days; entitlement, earnings, divisor and coverage unchanged. Tests cover half-year-reference earnings, 30% guard, full-reference boundary and partial February–March dates. Independent legal and numerical validation and public release gates unchanged.

## Phase 144 — ordinary mandates in 2026; separate long-term category (SRV-25)

For 2026 income before the supported 2026 award date, rechecked [Tbj 2026-01-01](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.37) and [2026-10-01](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00): §§6(1)(f),(l), 27(2)–(3). Ordinary mandates remain income-threshold based; separately registered long-term mandates are excluded from (f), insured under (l), and subject to the 30% contribution floor (partial-month adjustments and listed exceptions apply). See [2025 LXXXIII §§64–65,71,119(3)](https://njt.jog.gov.hu/jogszabaly/2025-83-00-00.5), effective 2026-01-01. [426/2025 (XII. 23.) Korm. rendelet §2(1)](https://njt.jog.gov.hu/jogszabaly/2025-426-20-22) confirms 322,800 HUF general monthly minimum from 2026-01-01; 96,840 HUF is 30%, not the ordinary mandate proportional-service denominator. No new rates. [Tny §39(1) January](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.102) and [September](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) versions both enumerate (f), not (l); [Vhr §56](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) supplies the existing period arithmetic.

Extend only the exactly matched isolated `contractor` assumption to 2026. The parser's exact `megbízási jogviszony` label is treated conditionally as ordinary; authentic 2026 registry labelling has not been validated. Explicit `tartós megbízási jogviszony` remains `other`/unsupported, not an ordinary alias. Do not infer separate registration from duration or income. Retain the complete reported-base/general reference assumptions, 30% aggregate plausibility check (not monthly eligibility adjudication), and all existing guards. No floor adjustment for ordinary mandates. Jan–Mar 2026 reference 968,400 HUF, base 484,200, 90 recognised days -> 45 amount-days. Both modes/export use revised amount-service; earnings, divisor, coverage, entitlement and netting unchanged.

Long-term: Tny §§37(1),(3),38 govern recognised service; §39(1) does not enumerate (l), providing strong textual support for full amount-service for already recognised long-term periods, not a confirmed authority determination. Tny §22(1)(b),(c),(h) includes statutory pension bases and the §27(2) floor via cross-reference, which now also reaches (l); actual payment/floor attribution and reporting must be distinguished. [MÁK Nők 40 guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/oregsegi-nyugdij/nok-kedvezmenyes-oregsegi-nyugdija) separately lists long-term mandate as qualifying work but its illustrative proportional list omits ordinary mandates as well, so it is not decisive on §39. No direct official worked pension amount or confirmation of legislative intent found. No automatic long-term support, floor synthesis, or inference from generic other-work labels. Further authentic source semantics, floor exceptions, divisor rules (including no-payment months), independent legal/amount validation and release gates remain open.

### Phase 248 — Conditional long-term mandate service

The previously unresolved 2026 category now has a separate reported-base
component. See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md#phase-248--separately-registered-long-term-mandates-2026-conditional-d)
for the effective legal texts, floor screening, exact matched record
requirements and exclusions. Tny §39(1) does not enumerate Tbj §6(1)(l);
retain recognised amount-service days for this category, not the ordinary
mandate ratio. No new recognised service is inferred; overlapping days
are reconciled once. Ordinary 2026 mandates retain their existing ratio.
Authentic registry semantics and authority comparison remain open (D).

## Phase 286 — concurrent mandate proportional-service evidence audit (2026-12-01)

### New interpretation evidence (SRV-04)

Rechecked [Tny §§39(1), 43(1), version effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and [Vhr §56(1)–(2), version effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100) for the corresponding 2026 commencement-date windows. They establish the proportional amount-service rule for post-1996 insurance, exceptions (including full statutory working time), unique calendar days, reference minimum, period ratio and upward rounding. Neither provision explicitly specifies a pooling/overlap algorithm. The separate historical insurance and contribution rules still apply. The general 2006 minimum of 62,500 Ft/month is confirmed by [316/2005 (XII. 25.) Korm. rendelet §§2(1)(a), 6(1)](https://njt.jog.gov.hu/jogszabaly/2005-316-20-22), effective 2006-01-01. The 2006 reference is 750,000 Ft for a complete year. See MW-01 and CONTRACTUAL-ELIGIBILITY for historical base and eligibility limitations; the complete 2006 Tbj effective-version/exception chain was not re-established in this phase.

New supporting source: Koncz István and Pánczél Áron, *Bevezetés a magyar társadalombiztosítási nyugellátások rendszerébe*, ELTE Eötvös Kiadó, Budapest, 2021, pp. 90–91, section on proportional service. [Publisher description](https://www.eltereader.hu/kiadvanyok/koncz-istvan-panczel-aron-bevezetes-a-magyar-tarsadalombiztositasi-nyugellatasok-rendszerebe/) identifies the authors as pension-insurance specialists and co-authors of the Tny major commentary. [Original textbook](https://www.eltereader.hu/media/2021/01/Koncz_Panczel_Bevezetes-a-magyar-tarsadalombiztositasi-nyugellatasok-rendszerebe_WEB.pdf#page=92), printed pages 90–91 (PDF pages 91–92), visually checked on 2026-12-01. The text explains that overlapping eligible proportional incomes are pooled even for partial overlap; full coverage by a non-proportional period makes reduction unnecessary, whereas partial non-proportional coverage requires separate income calculations for the covered and uncovered portions. Both regular and nonregular pension-contribution-bearing earnings matter. The textbook is legal commentary, not an enacted rule or an independent authority checkpoint; its 2021 publication does not independently establish a 2026 award interpretation or all historical exceptions.

The [MÁK service guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugellatasra-jogosito-szolgalati-ido) confirms the applicable categories and entitlement/amount distinction, but does not state the pooling procedure. No independent official concurrent worked example or binding decision resolving pooling was located. The 2025 Kúria decision and the 2003 transition evidence from Phase 76 remain applicable to their respective narrower questions. The new textbook supports a documented conditional interpretation (D); authoritative validation, general overlap allocation, applicability to particular PDF records and exceptions remain unresolved (U). Do not treat the textbook as establishing a new statutory rate or as permission to combine arbitrary special-regime bases.

### Original 2006 checkpoint: what the records establish

The synthetic `concurrentMandateCareer(2006)` contains a fully recognised Jan 1–Dec 31 employee interval and matching ordinary wage of 600,000 Ft; Feb 1–Apr 30 mandate base 60,000 Ft; Mar 1–May 31 mandate base 90,000 Ft. The mandate rows are earnings-only: no separate mandate insurance records exist. Reported positive pension contributions are corroboration, not proof of eligibility, complete bases, or actual payroll rates. No evidence establishes full/part-time employment. Do not infer insurance from the aggregate, or add mandate dates to entitlement or divisor days. The historical Tbj §5(1)(g), §9 eligibility question is distinct from Tny §39 pooling of already eligible bases (see CONTRACTUAL-ELIGIBILITY).

Under the existing conditional ordinary-insured mandate hypothesis and the textbook pooling interpretation, the full-year wage covers the union and the three eligible bases sum to the full annual minimum. Hypothetical amount-service days = 365 (not 365 plus separate mandate days). If proportional service were applicable and only the employee base counted for that calculation, the illustrative wage-only result would be 292 days; this is not a decision to exclude the other income from pension earnings. The existing frozen legacy result (7,305 entitlement and amount days, 365 annual divisor days, 261,145/261,155 Ft final) remains a software observation, not an authority result.

Discriminating arithmetic for a hypothetical fully recognised 365-day union with no absences and ordinary eligible bases (not implemented or independently validated):

| Total eligible base | General minimum | Pooled ratio | Rounded amount days |
|---:|---:|---:|---:|
| 600,000 | 750,000 | 0.8 | 292 |
| 700,000 | 750,000 | 0.933333… | 341 |
| 749,999 | 750,000 | <1 | 365 |
| 750,000 | 750,000 | 1 | 365 |
| 750,001 | 750,000 | >1 | 365 |

A rounded full day count is not evidence that the monetary threshold has been met. Preserve a distinct exact monetary threshold and arithmetic trace. The Phase 76 example with two coextensive 600,000 Ft bases in 2019 (245 pooled versus 246 separately rounded) remains a useful discriminating test for future implementation.

### Implementation handoff (no executable changes in Phase 286)

In `mandate-composition.ts`, `prepareOrdinaryRelationship()`'s proportional trace is rejected before mandate money is accounted for, and `combinedOrdinaryMinimum()` screens regular wages alone. `distinctOverlappingWages()` also has anchor/partition minimum checks shared with EFO/EKHO and other mixed paths. These are existing conservative coverage restrictions, not a finding that Tny prohibits pooling. Do not remove them globally.

A next-stage development-only candidate should start with one fully recognised, exactly matched, absence-free ordinary wage anchor covering the whole calendar year, fully contained distinct ordinary mandate payment envelopes, existing historical regime and contribution/ceiling safeguards, and an exact new annual record-scoped hypothesis that the ordinary and mandate amounts are the complete qualifying bases for pooled service. For an initial no-reduction slice, require aggregate eligible bases to actually reach the general reference, not merely round to all days. Keep the existing special-regime, payment ownership, full-time exception, absences, monthly eligibility, post-2020 floor, and ambiguous or conflicting-source boundaries. Do not reuse the annual confirmation bypass for a new hypothesis. Keep all monetary cells accounted for once, no extra days, and existing netting/cap accounting and export/release restrictions. Consider genuinely reduced pooled service in a separate slice, including exact period/rounding and partial non-proportional coverage; no allocation from unproven payment windows. A qualifying bonus may enter the service base only once its contribution-bearing status is established; do not lower ordinary wage/floor evidence checks in unrelated regimes. No new historical questionnaire.

Phase 286 retains SRV-04's unresolved authoritative/automatic status and records the new documented interpretation separately. All existing calculations, conditional acceptances and the 290-case matrix expectations remain unchanged.

## Phase 287 — conditional full-year pooled mandate service

Implement the narrow no-reduction slice of Phase 286 (SRV-04, D; 2026
award, income years 1997–2012 in the already supported historical
standard mandate windows, including the 2010 January 11 boundary).
The ordinary relationship still rejects historical low pay. Only the
mandate composition may defer that rejection when there is one exactly
matched, fully recognised, absence-free annual employee anchor, positive
regular wages, no bonuses or exempt earnings, no other-work relabelling,
and contained ordinary mandate earnings-only records. The existing monetary
ledger, payment distinctness, contribution corroboration, dates, source
ownership and annual ceiling checks all still apply. In this initial slice
also reject a mandate reporting-window ceiling excess rather than stacking
that hypothesis with pooled service. No change to other callers of the
ordinary minimum or proportional-service screens.

Use the existing Vhr §56 arithmetic on the combined accounted regular
wage and mandate bases. Require the exact monetary threshold (not merely
an upward-rounded full day count), unchanged full recognised and divisor
days, and the complete annual cap. No money or days are allocated to
particular mandate months; no separate insurance is inferred. The
`pooledService` trace records the two base components, reference minimum,
months, recognised and amount-specific days. Require the separate
`composed-mandate-pooled-service` annual record-scoped confirmation as
well as all existing eligibility, historical-standard, ceiling and any
payment-overlap confirmations. Disclose it in the UI before and after
acceptance. Legacy year-only confirmation does not authorise this new
component; the old adapter remains separately available.

The original 2006 600,000 + 150,000 = 750,000 Ft case reproduces the
261,145 / 261,155 Ft software checkpoints and 7,305 entitlement and amount
service days. Independent synthetic annual thresholds are tested in 1997,
1998, 2000, 2004, 2006, 2008, 2010 and 2012, including leap years and a
one-forint deficit that rounds to full days but is not accepted. Do not
infer that all eligible overlapping periods can be handled by this slice.
Below-total-minimum pooling, bonuses, actual separate overlapping insurance,
partial periods, non-proportional exceptions, absence allocation, uncapped
regimes and the post-2020 floor remain outside it. See Phase 286 for the
primary provisions, applicability and ELTE pp. 90–91 secondary evidence;
no new statutory rate or effective date is asserted. Historical eligibility,
complete base semantics, authority validation and authentic-document evidence
remain unresolved; public release and export restrictions unchanged.

## Phase 288 — conditional below-minimum pooled mandate service

Extend only the Phase 287 full-year, absence-free, single matched employee
anchor with contained ordinary mandate earnings-only payments in the
supported 1997–2012 capped standard regime. For a 2026 award use the same
Phase 286 legal evidence: Tny §§39(1), 43(1) (2026-09-27 text), Vhr §56(1)–(2)
(2026-07-01 text), existing historical general minimum wages (MW-01), and
Koncz–Pánczél, ELTE textbook (2021), pp. 90–91, as supporting commentary for
pooling eligible overlapping proportional incomes. No new rate, effective
interval or authority observation is asserted. Earlier award-date versions,
historical eligibility and exceptions still require independent review.

The `composed-mandate-pooled-service` record-scoped hypothesis now explicitly
assumes proportional treatment applies, that the regular wage and contained
mandate bases are the complete qualifying contribution bases, and that no
non-proportional exception applies. It no longer requires the sum to reach
the annual monetary minimum. Apply `proportionalPeriodService` once to the
accounted combined base and full-year interval: `min(insuredDays,
ceil(gross * insuredDays / minimumWageTotal))`. The existing helper uses
exact integer arithmetic. Retain the monetary reference and rounded days
separately. Do not allocate money to the unverified reporting-window dates,
round each mandate separately, or infer new insurance. The annual recognised,
divisor and cap days are not reduced. Subtract the difference between the
pooled insured and amount days once from the career amount-specific service,
using the same shared reduction helper for calculation and UI disclosure.
Both pension methods use that amount-specific service input. The shared
ordinary wage screens, complete monetary accounting, distinct payment and
scope validation, and historical ceiling checks are unchanged.

2006 checkpoints (365 recognised days, 750,000 Ft annual reference):

| Pooled gross | Amount days | Reduction |
|---:|---:|---:|
| 600,000 | 292 | 73 |
| 700,000 | 341 | 24 |
| 747,945 | 364 | 1 |
| 747,946 | 365 | 0 |
| 749,999 | 365 | 0 |
| 750,000 | 365 | 0 |
| 750,001 | 365 | 0 |

A one-forint shortfall is accepted only under the scoped pooling hypothesis,
not as evidence of meeting the monetary threshold. The UI distinguishes
these outcomes and discloses the reduction and threshold before and after
acceptance. Retain the original Phase 283 software observations unmodified.
For a new synthetic variation of the 2006 career (550,000 wage + 150,000
mandates), the old adapter assumes 7,305 amount-service days (20 completed
years, 53%); the composed path uses 7,281 (19 completed years, 51%).
Entitlement remains 7,305 days; both methods' earnings, netting and divisor
are unchanged relative to their own legacy counterparts. Final simplified
260,870 -> 251,030 Ft; detailed 260,885 -> 251,040 Ft. These are software
checkpoints, not independently validated authority amounts. The reduced
case is offered only through scoped preparation in the UI; the legacy
compatibility API remains callable and still retains its old result.

Test independently specified integer ratios, the precise day-rounding
boundary, leap years, two reduced years together, scoped acceptance,
unchanged entitlement/divisor/cap/netting, full-year multipliers and the
UI in 1997–2012 sample histories. No extension to partial-year coverage,
actual overlapping insurance records, absence/bonus/floor combinations,
other-work classification, reporting-window excesses or exempt/uncapped
regimes. Synthetic contribution fields corroborate existence only, not
actual payroll or monthly eligibility. D conditional implementation;
authoritative validation and general automatic overlap preparation remain
U (SRV-04). Real PDF validation and public/export restrictions unchanged.

## Phase 290 — reject the unreduced legacy bypass

The preceding Phase 288 section describes the pre-change behaviour.
For the existing absence-free, full-year 1997/1998/2006 legacy concurrent
mandate adapter, reuse `proportionalPeriodService` on the total ordinary
wage plus all reported mandate bases. Under the existing Phase 286–288
conditional proportional-service hypothesis (Tny §§39, 43 and Vhr §56,
ELTE textbook pp. 90–91, as documented above), if even that optimistic
eligible-base sum produces fewer rounded amount-service days than full
recognised days, withhold the unreduced legacy proposal. Do not calculate
reduced service in the legacy path or claim actual eligibility or absence
of a statutory exception. The scope-confirmed composed component is still
the only path for the reduced result. The monetary reference and upward
rounding remain distinct; full rounded days do not establish the minimum
was reached. The guard also protects cases where composition is unavailable
because of ambiguous same-window payment evidence. Preserve the Phase 288
historical software checkpoints, including the former 260870/260885 Ft
results, but reject attempts to obtain them via legacy year arrays,
legacyYears or exact legacy tokens. No new award-date, eligibility,
minimum-wage or legal evidence claim; SRV-04 D/U and release gates unchanged.

## Phase 303 — EKHO numerator sensitivity, not a service rule

Tny §§22(1)(g),39(1),43(1), Vhr §56(1)–(2), historical EKHO Act §§3,4,8–9,
12–14 and the ELTE textbook pp. 90–91,98 were rechecked (links in EKHO
Phase 303). The averaging conversion is explicit; the service numerator
is not established by that conversion alone. The following calculations
are conditional arithmetic only: assume a fully recognised absence-free
single calendar year, proportional treatment applies, all posited bases
are qualifying, no floor or nonproportional coverage exception applies.
No claim that these invented amounts establish actual EKHO eligibility.
Use `wholeMonthService` to evaluate three alternative numerators (ordinary
alone, plus converted EKHO, plus original EKHO), without changing the
production preparation, earnings rows, entitlement or divisor.

| Year | Ordinary gross | Original EKHO | Converted EKHO | Annual minimum | Days: ordinary / converted / original |
| --- | ---: | ---: | ---: | ---: | --- |
| 2007 | 600000 | 200000 | 100000 | 786000 | 279 / 326 / 365 |
| 2008 | 600000 | 200000 | 122000 | 828000 | 266 / 320 / 354 |
| 2017 | 600000 | 1000000 | 610000 | 1530000 | 144 / 289 / 365 |
| 2015 | 1300000 | 1000000 | 610000 | 1260000 | 365 / 365 / 365 |

For 2015, 1,200,000 regular plus 100,000 fully contributory ordinary
bonus suffices independently of EKHO. ELTE p. 90 discusses regular and
nonregular eligible income for proportional service. A verified ordinary
bonus-inclusive threshold is therefore a narrower next investigation
independent of the unsettled EKHO numerator. Do not include an exempt
bonus or assume every PDF bonus is a qualifying contribution base; retain
source scope, corroboration, owner-level minimum, accounting and floor
checks. The existing regular-only screen and
`bonus-service-base-unresolved` guard in `prepareOrdinaryRelationship`
remain unchanged. Do not use the three sensitivity values as legal bounds
for actual histories, or choose one automatically; exceptions, missing
bases and coverage can alter the real result. No new legal rule, runtime
or evidence promotion; no change to document-neutral policy.

## Phase 304 — ordinary bonus-inclusive full-service screen

For a 2026 award, Vhr §56(1)–(2) ([2026-01-01 text](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100))
compares pension-contributory earnings, not the regular-wage column alone.
Tny §39 and the ELTE textbook pp. 90–91 (Phase 286/303 sources) support
using qualifying regular and nonregular earnings together. Historical Tbj
(1997 LXXX) §§4(k), 18(5), 19(2), 21, 24(1) in the
[2013-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.65) and
[2019-07-10](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.98) versions,
and the earlier ordinary contribution audit, support the standard 10%
pension contribution. These are sampled effective texts, not a complete
amendment-chain audit. The 2013 prior-year payment transition is excluded
by the ordinary standard-regime hypothesis, not verified by report dates.

`prepareOrdinaryRelationship` provides an opt-in, uncapped 2013–2019
component. The EKHO caller enables it only for one ordinary insurance
owner and one exact matched employee wage record, fully recognised,
absence-free, with ordinary regular and taxable bonus amounts accounted
for in the existing ledger, no exempt money, no separate base, and
positive reported pension contribution exactly matching the provisional
rounded 10% of regular + bonus, distinguishable from the regular-only
contribution. The combined ordinary base must actually reach the period
minimum (not merely round to full service days). Record `bonusService`
using `proportionalPeriodService`. Do not add EKHO or other earnings to
this service numerator, create additional service or divisor days,
change netting, or consume monetary cells again. No revised floor,
ceiling, absence, overlapping wage or reduced-service assumption.

The `ordinary-bonus-full-service` scope requires exact annual insurance
and earnings references and is disclosed before and after acceptance.
The report supports the standard contribution hypothesis only; it does
not establish actual payment dates, exemptions, completeness or eligibility.
No historical payroll reconstruction; no document-heading requirement.
The eligible composed alternative cannot be activated via the legacy EKHO
adapter, year-only or legacy scoped confirmation. Other unsupported legacy
low-wage cases are not retired by this slice. No change to public release
or private export restrictions; D conditional implementation, independent
legal/official and authentic PDF field validation remain outstanding.

## Phase 305 — additional EKHO evidence and multiplier sensitivity

See EKHO Phase 305 for the original Act §14(2)–(3), historical Tbj
§26(9), benefit-specific rehabilitation definition, NAV booklet and MÁK
sources. None explicitly establishes the §39 EKHO service numerator.
A contribution-bearing EKHO payment is not automatically an independent
insurance interval, and neither the conversion nor the cap-consumption
base can be transplanted into §39 merely because it is available.

Repeat the 30 simple Phase 303 pre-floor synthetic wage sensitivities as
new, independent 2015–2019 examples using a provisional rounded 10%
ordinary contribution on regular plus bonus. Keep all original Phase 301
observations immutable. The new test finds 24 legacy-only, one composed-only
(the Phase 304 2015 bonus-inclusive threshold, now protected by scoped
confirmation) and five neither (1 Ft regular pay, zero rounded ordinary
contribution). The positive-contribution low-wage gap is therefore not
merely an artifact of the original mismatched contribution fields.

For illustration, assume the 7,305 entitlement days of the synthetic
career and hypothetical proportional treatment in exactly one year, with
all other days unchanged. Compare completed amount-service years using
ordinary alone, ordinary plus converted EKHO, and ordinary plus original
EKHO. Sixteen of the 30 observations cross the 19/20-year boundary between
these hypotheses (51%/53% multiplier). This is arithmetic sensitivity,
not a legal bound or actual pension result; even identical completed-year
counts do not establish the correct day count. Exclusions, independently
insured periods and multiple unresolved years may change the result.
Do not choose a service numerator or preserve full service automatically
on the basis of these examples. No production calculation change.

## Phase 308 — modern contribution-floor evidence reassessment

Rechecked [2019 CXXII (Tbj), 2020-08-13 text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.4), §§23(3),25,27(1)–(3),38(1),77(1),104(7), and the [later 2021 text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.7), including §23(3). The employer-funded difference is treated as payment by the insured for benefit calculation purposes. This strengthens the Phase 73 interpretation of the ordinary adjusted base under [Tny §22(1)(h), 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), but does not independently establish the §39 numerator for mixed EKHO histories. Keep Tny §39 full-time/training exceptions separate from Tbj §27(3) floor exemptions. Tbj §38(1) separately refers EKHO contribution obligations to the EKHO Act; do not apply the employee floor to the special payment itself or assume EKHO settles a separate ordinary employer's obligation.

[NAV September 2020 guidance](https://nav.gov.hu/ado/szocialis_hozzajarulasi_ado/Munkaltatoknak__A_mun20200910_ref1) confirms the 48,300 HUF floor, the separate obligation in concurrent employment and partial-month example (11 insured days × 1,610 = 17,710 HUF). [NAV February 2021 guidance](https://nav.gov.hu/print/ado/szocialis_hozzajarulasi_ado/Megemelt_minimalber_e20210212) confirms 48,300 in January and 50,220 from February, and separately discusses the EKHO monthly minimum rule. The July–August 2020 transition waives the difference; no pension-floor uplift before September. These are historical earnings-period checkpoints, not new 2026 award rules.

Reporting evidence: [2008 instructions pp. 150–152](https://nav.gov.hu/pfile/file?path=/nyomtatvanyok/letoltesek/nyomtatvanykitolto_programok/nyomtatvanykitolto_programok_nav/2008_1578929852550/2008_kitoltesi_utmutato#page=151) and [2108 instructions pp. 138–140](https://nav.gov.hu/pfile/file?path=/nyomtatvanyok/letoltesek/nyomtatvanykitolto_programok/nyomtatvanykitolto_programok_nav/2108/2108-kitoltesi-utmutato#page=138) distinguish the ordinary base total (634), employer-funded difference (640–643) and floor-exemption indicator. Page images checked (2008 p.151, 2108 p.138). This is evidence of the original reporting structure, NOT proof of how those fields map to MÁK's aggregate PDF regular/bonus/base/contribution cells. Do not divide paid contributions by 18.5% or 10% to infer gross, add a second floor to an already adjusted pension base, or ask applicants to reconstruct missing monthly payroll.

### Hypothetical full-year sensitivity (not runtime preparation)

Assume ordinary non-exempt employment throughout one calendar year, all ordinary pay contribution-bearing and known only as annual nonnegative total W. Let F_m be each applicable monthly floor (zero before September 2020). If wages per month are w_m, the adjusted base is the sum of max(w_m,F_m). Ignoring additional payroll constraints, bounds are max(W,sum(F_m)) and W+sum(F_m)-min(W,min(F_m)). The upper bound follows by concentrating all wages in a smallest-floor month; the lower is attained by filling floor capacity before assigning excess. Zero monthly wages here are arithmetic extremes, not findings of lawful payroll. No invented monthly allocations are used in preparation.

| Year | Full-year minimum wage | Sum of floors | Bounds at W=600,000 |
|---|---:|---:|---:|
| 2020 | 1,932,000 | 193,200 | 600,000–793,200 |
| 2021 | 2,002,400 | 600,720 | 600,720–1,152,420 |

All twelve remaining modern low-wage Phase 301 variations (six each year) have ordinary wages plus bonus at most 1,300,000 HUF; even the hypothetical maximum floor-adjusted base stays below the monetary minimum and produces fewer than the full insured days under the ordinary-only proportional arithmetic. Their contribution fields are unchanged from the high-wage control; the examples do not establish actual floor applicability, exemption status, monthly allocation or a lawful EKHO election. Floor adjustment alone cannot establish ordinary full service in these observations. EKHO pooling remains unresolved (Phases 303/305).

Current code: `assumedContributionFloor()` handles an isolated exact ordinary complete month, not mixed histories; `ordinaryModernFloor()` handles a no-uplift screen for a reconciled single month, and a separate conditional no-monthly-uplift assumption for multi-month full-service wages. The EKHO/mixed paths do not apply an actual floor uplift and reject ordinary proportional traces. Do not silently relax these guards. Next investigate reusable month-resolved ordinary floor evidence independently of EKHO pooling, with source-cell accounting and distinct pension-base adjustment; test no uplift, month-specific exceptions/absence and transition, and only extend mixed preparation where amount-service remains independently supported. Preserve the document-neutral policy, legacy matrix and public/private export restrictions. Independent legal and authentic PDF field validation remain outstanding.

## Phase 309 — month-resolved ordinary floor composition

Reuse the Phase 308 historical evidence (Tbj §§23(3),27(2–3),104(7),
Tny §§22(1)(h),39 and Vhr §56; 2026 award). `monthlyFloorComponent()`
extracts the existing single-month adjustment and extends the arithmetic to
exact partial employment months: zero adjustment through August 2020; from
September 2020, monthly minimum wage × 30% for a full calendar month, or
minimum wage / 100 × covered days for a partial month. No new rates or legal
evidence promotions. The January/February 2021 boundary and later minima
use the existing effective-date minimum wage table.

`monthlyFloorPreparation()` requires one fully recognised, same-year ordinary
employment relationship in 2020–2026 with 2–12 positive regular-wage rows,
each covering part or all of one calendar month, partitioning its complete
insurance interval without gaps, overlap, repeated months or duplicate
source references. No absences, bonuses, additional base fields, special
regimes, multiple owners or independently inferred monthly payment dates.
A complete source-cell ledger preserves the reported wage; a separate
monthly trace records the floor, uplift and adjusted pension base. The
assumption is that reported wages are complete pre-floor contribution bases,
no Tbj §27(3) exemption applies, the reporting month is the applicable
contribution month, and the adjusted base is applicable under Tny §39/Vhr
§56 (ordinary proportional-service treatment, no applicable exception).
Use the sum of adjusted bases and the complete recognised relationship's
minimum reference in one proportional calculation, with one upward rounding
per period; do not sum monthly rounded service days. Divisor and entitlement
days remain unchanged. The new record-scoped `ordinary-monthly-contribution-floor`
confirmation covers every insurance and earnings record; year-only or another
review's token cannot select it. Hungarian UI discloses assumptions and each
monthly adjustment. Existing automatic baseline remains available where it
was already supported, with its unresolved-floor disclosure; no silent uplift
without scoped acceptance. Existing isolated full-month behavior is unchanged.
Private MÁK export and scoped private comparison reject the new conditional
alternative; public release gates are unchanged.

Synthetic transition case Aug 1–Oct 11 2020: 20,000 + 40,000 + 20,000 HUF
reported, 8,300 HUF adjustment, 88,300 HUF pension base, 72 recognised
and divisor days, 17 amount-service days under the conditional arithmetic.
Jan–Feb 2021: 40,000 + 50,220 reported, 8,300 adjustment, 98,520 base, 59
recognised days and 18 amount-service days (not the sum of monthly roundings).
See `tests/pdf-monthly-floor.test.mjs` for transitions, exact threshold,
partial and leap months, ledger, scope and negative tests. Authentic PDF field
semantics, applicability of exemptions, actual settlements and independent
legal/authority validation remain outstanding. Annual aggregates remain
unresolved for exact floor uplift; next integrate month-resolved ordinary
components into mixed histories only where amount-service remains supported.

## Phase 310 — mixed-income monthly contribution-floor integration

Reuse Phase 309's `monthlyOrdinaryPartition()` and its Phase 308 legal
basis (Tbj §§23(3),27(2–3),104(7), Tny §§22(1)(h),39, Vhr §56; 2026
award). The initial special-income caller requires exactly one fully
recognised ordinary insurance owner, no absences, a complete disjoint
monthly partition of the regular wage and positive reported ordinary
contribution corroboration. All special-income payments must be contained
within that owner's coverage and pass their existing evidence screens;
no separately insured special relationship. No bonus or additional reported
base field is accepted by the new monthly component. The report's month
is conditionally treated as the contribution month, the regular wage as
the complete pre-floor ordinary base, with no applicable floor exemption.

The adjusted **ordinary** base alone must reach the monetary minimum for
the entire employment interval. Rounded full days alone are insufficient.
No mandate/EFO/EKHO base is pooled into this screen. The original source
ledger retains the reported wage; the hypothetical floor difference is
added once to pension earnings, not to the source ledger or special bases.
Both estimate modes share the adjustment and unchanged service/divisor days.
Retain separate special-income scopes, original-base conversion and timing
assumptions, including the 2020 H1 mandate distinction. Require the exact
annual `ordinary-monthly-contribution-floor` scope; existing legacy EKHO
acceptance cannot replace a newly available monthly proposal. Existing
annual aggregate/no-uplift alternatives are not reinterpreted.

Synthetic Jan–Feb 2021: 278,180 + 41,920 HUF reported, 8,300 uplift,
328,400 ordinary adjusted base equal to the combined minimum, 59 amount-
service and divisor days. A one-forint lower adjusted base is withheld
from this mixed preparation even when upward rounding yields 59 days.
`tests/pdf-mixed-monthly-floor.test.mjs` covers all seven combinations of
EKHO, ordinary mandates and EFO, sampled 2020/2021/2024/2026 dates, partial
months, no-uplift, 2020 timing, invalid partitions, monetary ledger, exact
scope, UI and export restrictions. Private MÁK form export stays blocked;
the already-supported scoped multi-family private comparison remains local.
No new legal rule, rate, actual payroll mapping, release approval or
independent authority validation. Reduced mixed service, multiple owners,
absences and unknown monthly allocation remain outside this extension.

## Phase 311 — unsupported legacy EKHO full-service treatment

The Phase 303/305 alternative EKHO service numerators remain hypotheses,
not supported statutory calculations. Neither the modern monthly-floor
work nor the ordinary bonus full-service component justifies granting
full amount-service for all low-wage EKHO records. The remaining 49
legacy-only low-wage matrix cases and 24 corroborated sensitivity cases
are withheld through legacy acceptance; no alternative numerator or
amount-service adjustment is inferred. Keep the original synthetic
observations and sensitivity arithmetic. Where ordinary contribution
bases independently support full service, composed proposals remain
available under their existing scoped assumptions. See EKHO and
LEGACY-RETIREMENT Phase 311. No change to Tny §39/Vhr §56 arithmetic,
recognition policy or evidence status.

## Phase 314 — distinguish the monetary reference from rounded days

For the supported 2026 award, reuse the existing Tny §39 and Vhr §56
reference (SRV evidence; see Phases 286–288, 303–305 and 309–310). For
example, an exact one-day employment on 2018-03-01 has a 4,600 HUF
minimum reference (138,000/30). Even 10 HUF yields one amount-service day
under the upward rounding calculation. This does not establish that the
ordinary base reaches 4,600 HUF. Under the existing conservative special-
income full-service policy, require the monetary threshold independently
of rounded service. Apply it consistently to ordinary anchors in standalone
EKHO, mandate, EFO and mixed special-payment compositions in their existing
post-1996 domains. The scoped capped mandate pooling exception and modern
monthly adjusted-base threshold are unchanged, as is ordinary-only service
arithmetic. The existing 2013–2019 exact, corroborated bonus-inclusive EKHO
screen remains available under its own assumption; no extension to other
bonus regimes or new EKHO service numerator. `pdf-special-minimum.test.mjs`
checks 10, 4,599, 4,600 and 4,601 HUF, the 10 + 1 HUF bonus variant,
corroborated bonus inclusion and its one-forint/uncorroborated rejection
boundaries, and the ordinary-only result through the preparation/estimate interfaces. No new effective
interval, legal evidence promotion or independent validation.
