# Ordinary insured relationships (development research, 2026-11-26)

## Separate eligibility, extraction and calculation

An insured legal relationship other than employment is not by itself a
conditional benefit. Tny 22(1)(a) uses the pre-1997 main-occupation rule
under the social insurance rules effective 1996-12-31; (b) covers insured
relationships from 1997 and (c) covers prescribed contribution bases. Tny
22(2)(h) can nevertheless make concurrent earnings conditional. A label in
an authority's registry is a classification hint, not a complete tax or
insurance regime. A company member may not be personally insured; a
mandate may not meet the insured threshold. JENYI explicitly groups more
than one relationship type. Never interpret these labels as automatic
employee salary or as benefits to optimise.

Sources (retrieved 2026-11-26):

- [Tny, §22(1)(a–c), (2)(h), (6)–(7)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV), consolidated effective 2026-09-27 onward. Earlier 2026 award-date versions still need the general audit.
- [Vhr, §14(7), §15, §16(1–4), §29(1), §35](https://net.jogtar.hu/jogszabaly?docid=99700168.kor), consolidated effective 2026-07-01 onward. §14(7) distinguishes certain fixed-base cases before/after 1992-03-01; do not assume every base-only row uses that rule. §16(3) specifically addresses concurrent insured relationships from 1997; §16(4) excludes certain suspension days even if a full monthly contribution was paid. Do not use a union of all recognised insurance days as the earnings divisor. See the existing release gates for date versions.
- [MÁK 2026 explanation and annex 2](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa): prescribed contribution bases can be relevant pension earnings (including business owners); separate healthcare, pension, employee and entrepreneur deduction columns. Annex 2 explicitly gives entrepreneur totals for 2005–2009, not the employee totals.

## Narrow historical prototype (D; not independently validated)

The original `ordinaryInsuredContribution()` prototype accepted only independently
verified primary sole proprietor income paid 1995-04-01 through 1995-12-31,
and primary insured nonemployee company-member income paid 1996-01-01
through 1996-12-31. These are intentionally narrow supported test windows,
not statements that the same rules were absent outside these dates.
The input must already be a legally eligible taxable gross base subject to
4% personal healthcare and 6% personal pension on the same base, without
employee levy, exemptions or unresolved ceilings. It is not actual
business revenue, profit, paid contributions or an automatically converted
PDF cell. The employer/business social-insurance charge is not subtracted.

- [1995 XII, §11, §24–25](https://mkogy.jogtar.hu/jogszabaly?docid=99500012.TV), promulgated text: amendments to old T. 103/D, including new business starters and transitional provisions. [73/1995 (XII.15.) AB, reasoning II.3](https://njt.jog.gov.hu/jogszabaly/1995-73-30-75) explicitly describes ordinary sole-proprietor personal healthcare (4%) and pension (6%) deductions and distinguishes them from the business's social-insurance charge. The April boundary is a deliberately restricted research interval based on the 1995 reform, not a finding of different rates in January–March.
- [1995 CXVIII, §11, §14, §27](https://mkogy.jogtar.hu/jogszabaly?docid=99500118.TV), promulgated 1995-12-27, effective 1996-01-01: old T. 103(2) specifies 4% healthcare and 6% pension, and §27 substitutes the cross-reference in T. 103/E(3) for the previous rates. This covers the standard insured nonemployee company-member regime, not every person listed as a company member.
- [1991 IV, employee levy provisions](https://mkogy.jogtar.hu/jogszabaly?docid=99100004.TV) and [1995 CXXIV amendments](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV) distinguish employee levy; MÁK annex 2 gives 1.5% employee levy in 1995–96, and no entrepreneur levy in these years. The caller must independently confirm that the employee levy did not apply. Full historical amendments and exceptions remain to be audited.
- Vhr §15(2–5) and Tny §22(6) establish annual notional taxation after contributions. For 1995 the existing engine uses its provisional MÁK-example-based treatment of the 25% personal-contribution tax deduction. This patch does not independently validate that treatment for nonemployee income.

The `AnnualEarnings.ordinaryInsuredIncome` optional component (one reviewed
nonemployee regime per annual row) is separate from employee regular gross.
Reduce each regime's gross separately; sum the resulting taxable regular
amounts before the existing annualised tax calculation. Eligible divisor
days and all combined cap allocations are externally verified and supplied
as existing fields, with `capAlreadyApplied: true` required. The API assumes
nonoverlapping eligible occupations, no benefit payments and a verified
regular taxable base. Payment date fields are not used to infer divisor
days. No arbitrary rate override is exposed. Rounding of individual
components remains provisional. The trace's `contributionRate` remains the
employee rate; `ordinaryInsuredContribution` reports the separate regime.
The ordinary pension pipeline and browser form now accept this component after explicit review. PDF prefill can stage a raw contribution-base draft, never a confirmed component. See below.

No independent authority calculation for these business-income regimes was
located. Tests verify synthetic contribution amounts, transitions, combined
annual tax, valorisation integration and failure cases only. Evidence D;
not a public release or automatic PDF acceptance.

## PDF classification

Exact normalised labels now distinguish sole proprietor, company member
(including Kft. tag), primary insured company member (JEL), mixed insured
(JENYI) and contractual engagement (megbízási jogviszony). Conditional
benefit evidence takes precedence, including vállalkozói járadék (a benefit,
not entrepreneurial earnings). Warnings identify a recognised but
unsupported deduction regime rather than an unknown label. A positive
contribution base in these categories does not itself require an additional
salary cell. No new automatic annual proposals; salary-only partial proposals
continue to follow existing simplified-mode safeguards. All fields remain
local and no source labels beyond the coarse categories are retained.

## Next steps / unresolved

1. Verify eligible fixed/actual bases and main occupation, payment versus
   insurance dates, caps, and 1995–96 notional tax for the new regimes against
   authoritative calculations. The statutory 1995–96 personal contribution
   evidence is narrower than complete netting verification.
2. Reviewed form input and PDF base-draft workflow implemented (see below); independent validation and complete annual aggregation remain open.
3. Resolve JENYI and mandate regimes from actual relationship evidence;
   do not infer the employee levy from the paid pension contribution.
4. Audit remaining years separately. MÁK annex 2 gives standard entrepreneur
   totals 16.5% (2005), 17.1% (2006), 19.5% (2007–2008 and first half 2009),
   and 18% (second half 2009), with the 2009 threshold footnote. The latter
   is not a flat universal rate; 2005–2009 bases, thresholds, exemptions and
   payment-date handling remain unresolved for this engine. From 2020-07-01
   the standard 18.5% Tbj regime has separate exceptions, including KATA.
   See the later extension below for the executable subset; the remaining periods are still unsupported.
5. Keep conditional-benefit optimisation as a separate calculation concern.

## Reviewed form and PDF draft workflow (D; unchanged calculation rules)

The first form integration exposed the 1995 and 1996 windows. The extension
below supersedes that scope. The annual employee regular/bonus fields exclude the nonemployee
component. The annual divisor is the independently established combined
(nonoverlapping) eligible days; a separate cap-day field is required. The
payment interval is entered explicitly and is not treated as an insurance
or divisor interval. The checkbox confirms the existing documented regime,
including main occupation, eligible capped taxable base, combined caps,
standard personal contributions, and absence of competing occupation,
conditional benefits or special contribution rules. Editing any annual or
nonemployee input in the browser clears this confirmation. The pure adapter
rejects unconfirmed or unsupported inputs, and the pension trace identifies
the nonemployee gross and deductions. This is a synthetic preview, not an
independently validated estimate.

`ordinary-draft.ts` may copy one positive, otherwise unmixed source base
for a recognised 1995 sole proprietor or 1996 JEL record within the existing
research window. It rejects structural and coverage failures, conditional
benefit years, competing overlapping categories, duplicate eligible records,
ambiguous financial columns and out-of-window intervals. The source dates
are only a screening constraint, not proof of payment dates. The draft
copies only the raw base, with no payment dates, cap days, divisor days or
confirmation. It never overwrites nonemployee input, marks a year reviewed,
or changes the existing complete/partial proposal counts. It is possible
that an eligible gross is different from the copied base. Other records
in the year (including JENYI) must be resolved independently; the existing
manual and simplified review rules remain controlling. A user must not
confirm a draft if the facts do not establish the documented regime.

Additional official guidance retrieved 2026-11-26: [MÁK, Útmutató a kereseti
adatok rögzítéséhez](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez),
pp. 1–2. Page 1 identifies tax returns as an alternative source of
entrepreneur earnings, and confirms the 1995–96 daily ceiling of 2,500 HUF.
Page 2 directs users of the simplified official form not to enter sick pay
or listed benefits, and gives special KATA monthly bases. This supports
our explicit simplified-mode distinction, not arbitrary exclusions from
statutory calculations or applying employee deductions to every business
base. KATA and casual work are additional distinct regimes for future
research. No new deduction rates, legal eligibility assertions, or evidence
upgrades in this change.

Local synthetic tests: `ordinary-income-form.test.mjs` checks sole-only and
mixed-year calculation, missing/invalid inputs, draft isolation, refusal to
overwrite or resolve unconfirmed data, unsupported source shapes, and review
snapshot invalidation. Independent authority results remain missing.


## Expanded standard regimes (D, 2026-11-26)

`ordinaryRegimeForYear` is now the common allowlist used by the deduction
engine, form date constraints and PDF draft screening. The existing 1995–96
windows are unchanged. Newly supported windows for 2026 awards are:

| Income/payment window | Reviewed regime | Personal deduction |
|---|---|---:|
| 2005-01-01 – 2005-12-31 | Standard primary sole/company entrepreneur | 16.5% |
| 2007-01-01 – 2007-12-31 | Same, independently confirmed | 19.5% |
| 2008-01-01 – 2008-12-31 | Same, independently confirmed | 19.5% |
| 2009-01-01 – 2009-06-30 | Same, independently confirmed | 19.5% |
| 2020-07-01 – 2020-12-31 | Standard unified insured contribution | 18.5% |
| Each calendar year 2021–2026 | Standard unified insured contribution | 18.5% |

Sources (retrieved 2026-11-26; full historical amendment audit remains open):

- [MÁK annex 2, 2026 edition](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/2.-sz.-melleklet---levonando-jarulekok-szazalekos-kulcsai)
  gives the pension-specific deduction totals separately for entrepreneurs
  and employees, including each 2020–2026 period. The above numbers use that
  table, not a reconstruction of actual payroll. PDF text was accessible;
  the remote page-image retrieval failed.
- [2005 XXVI §47 and transitional provisions](https://mkogy.jogtar.hu/jogszabaly?docid=a0500026.TV)
  amends Flt §46/B, with retroactive application of (1) and (4) from 2005-01-01.
  The 4% levy has exceptions for certain pensioners, concurrent 36-hour
  employment, students and multiple business relationships. The reviewed
  regime must exclude any case where it is not applicable.
- [2006 LXI §137](https://mkogy.jogtar.hu/jogszabaly?docid=a0600061.TV&pagenum=2)
  changes the personal healthcare rate from 2006-09-01 and specifies 7% from
  2007-01-01. The annex lists 17.1% as the 2006 entrepreneur annual total;
  it is not a proven rate for arbitrary partial payment periods. 2006 is
  deliberately blocked at this phase pending verification of the pension annualisation
  convention for mixed payment periods (resolved for the standard common-base
  case in phase 136 below).
- [2007 CXXVI §224](https://mkogy.jogtar.hu/jogszabaly?docid=a0700126.TV&pagenum=4)
  gives 9.5% standard pension and 6% personal healthcare rates, corroborating
  the components in the 2008 and first-half 2009 annex rows.
- [2009 XXXV §33](https://mkogy.jogtar.hu/jogszabaly?docid=a0900035.TV)
  and annex 2 footnotes: from 2009-07-01 through 2009-12-31 the entrepreneur
  levy is 2.5% up to twice the minimum wage and 4% above it. The 18% annex
  total is not universal. Second-half 2009 and early-2010 transitional
  payments are not supported; do not split a whole-year amount by days.
- [2019 CXXII §§23,25,27,39–40,97,99–100](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0)
  and MÁK annex 2: the standard unified 18.5% personal deduction starts
  2020-07-01. §§99–100 retain old-law treatment for specified earlier-period
  earnings, including June earnings acquired by July 10. The date interval
  alone does not establish the new regime; the caller must confirm that no
  transition applies. The unified regime can cover an independently verified
  insured mandate as well as business income. It excludes KATA, exempt or
  special bases, supplementary pensioner activity, unresolved cost
  deductions, competing occupations and conditional benefits. The full
  2026 statutory version and every intermediate amendment still require audit.

Each annual row accepts at most one reviewed nonemployee component. All
personal deductions must apply to the same independently verified taxable
pension base, with all statutory minimum bases, pension ceilings, eligible
non-overlapping divisor days and income tax classifications resolved before
entry. The engine does not establish these facts from the business revenue,
PDF contribution base, paid contribution or label. Earlier employee annual
rates and historical notional tax algorithms are unchanged. As before, net
contributions of separate components are rounded then combined for annual
notional tax; mixed-component rounding and the application of historical
credits to entrepreneurs are not independently validated. Do not enable
public use on the basis of these synthetic tests.

The form shows only supported date windows, with a regime-specific rate and
explicit confirmation. From 2020 onward there is no ceiling-day input; for
historical capped windows it is required. Reviewed payment dates at or after
the award date are rejected in this restricted path (late-paid income is
outside its scope). Changes to the gross, dates, cap days, ordinary annual
salary, bonus or divisor days invalidate the regime confirmation.

The PDF draft path can now stage a single unmixed positive contribution-base
cell for exact sole-proprietor and primary company-member hints in the new
entrepreneur windows, and additionally a contractor hint in the unified
window. Only the amount is copied; no dates, divisor days, cap days or
confirmation. Unsupported intervals and ambiguous/overlapping records remain
blocked. Generic company-member and JENYI hints do not prove the regime;
no automatic conversion of those records or of salary-column amounts is
introduced. Historical mandates and JENYI, KATA, casual employment and all
unlisted entrepreneur windows remain unresolved. No favourable calculation
behavior changes.

Regression evidence: synthetic rate and boundary tests, historic and modern
mixed-year netting, form/award-date checks, and draft refusal/transfer tests
in the ordinary-income test files. No independent authority result for these
new regimes. Evidence remains D.

## Historical reporting forms and 2010–2019 standard entrepreneurs (D, 2026-11-26)

### JENYI and JEL are source-document types, not deduction rates

The [State Audit Office report 25025, annex III, printed p. 19](https://www.asz.hu/dokumentumok/25025.pdf)
identifies JENYI as the *járulék elszámolási nyilvántartó lap* used for
reported earnings from 1992-03-01 through 1996-12-31, and JEL as the
*járulék elszámolási lap* used for primary company members from 1989-07-01
through 1996-12-31. Both the PDF text and page image were checked on
2026-11-26. [Adó Online, A nyugdíjbiztosítási adatszolgáltatás](https://ado.hu/tb-nyugdij/a-nyugdijbiztositasi-adatszolgaltatas/)
corroborates the historical form types and points to R. §§441–442 and
annexes V–VI, and 203/1996 (XII. 23.) Korm. rendelet §72(4). The original
39/1993 reporting instructions and retrospective TBJAR96 technical
specification were subsequently inspected (phases 209–212); a complete
modern registry field-migration specification is still missing. This
establishes provenance, not a universal employment or deduction regime.

For 1994–96 (the 1992–93 ceiling-specific UI is deliberately excluded),
`jenyiSalaryDraft` can stage one salary-shaped JENYI earnings record after
explicit user confirmation of actual primary employment and ordinary
employee deductions. It refuses ambiguous multiple wage sources,
positive or nonzero other financial/absence fields, overlapping earnings,
unsupported coverage, structural errors and conditional benefit years.
Only the reported regular/bonus cells are copied, preserving blank bonus;
no divisor days, caps or pension eligibility are inferred. Existing salary
fields are never overwritten. Existing nonemployee fields and days are
preserved, but the combined regime confirmation is cleared. The year is
not resolved and must still be manually reviewed. The extraction category,
source snapshot and automatic proposal counts do not change. This adds no
new employee calculation rule. In particular, a paid pension contribution
alone cannot prove employee status or the other personal deductions.

### Additional standard entrepreneur windows (2026 awards only)

| Supported payment dates (inclusive) | Personal deduction |
|---|---:|
| 2010-01-11 – 2010-12-31 | 17% (9.5 + 6 + 1.5) |
| 2011-01-01 – 2011-12-31 | 17.5% (10 + 6 + 1.5) |
| Each calendar year 2012–2019 | 18.5% (10 + 7 + 1.5) |

Sources retrieved 2026-11-26:

- MÁK annex 2 (2026 edition, same link as above), rows 2010–2019 and
  footnote on the termination of separate employer/employee/entrepreneur
  levies at the end of 2009. Checked table image as well as text.
  The combined health and labour-market contribution applies from 2010;
  the prior regime remains applicable to specified income acquired by
  2010-01-10. We conservatively exclude that entire ten-day payment window.
- Historical Tbj (1997 LXXX) §§19, 27, 29 and 31:
  [2010-03-01 version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.42),
  [2011-03-12 version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.49),
  [2013-08-01 version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.68),
  [2019-07-10 version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.98).
  These corroborate the standard insured personal contribution regime;
  they are sampled effective texts, not a complete amendment chain.
  The 2013 and 2019 texts also establish why different contribution bases
  must not be collapsed into a single rate: the health/labour-market
  minimum base can exceed the pension minimum base. The 2013 transition
  retains the old ceiling for specified December 2012 income paid by
  2013-01-10; the 2012 transition has a comparable old-rate rule for
  specified December 2011 income. Confirmation excludes both cases.
- [2011 CLXXXVIII](https://njt.jog.gov.hu/jogszabaly/2011-188-00-00),
  2012 daily pension contribution ceiling (21,700 HUF), with the old Tbj
  transitional clause referenced above. 2013 onward no annual cap field.

Only the standard primary sole/company entrepreneur regime with all
personal deductions applicable to the same independently reviewed eligible
base is accepted. The form confirmation excludes differing minimum bases,
concurrent occupation, pensioner/student/exempt and special regimes
(including KATA, EVA or EKHO cases with different base/deduction treatment),
private-fund exceptions and unresolved old-law payments. This is the same
restricted contract as the prior entrepreneur windows; no inference from
actual paid contributions. Historical cap verification continues through
2012. The deduction and annual tax order and rounding are unchanged.
The same window table is used by the form and PDF base draft. A 2010 source
interval including the first ten days is not offered as a draft. The 2020
first-half regime remains unsupported because the current annual model
accepts at most one nonemployee component/window; 1997–2004, 2006,
2009 H2 and historical mandates remain open. The full amendment audit,
notional tax and independent authority validation remain required. No
release gate or evidence-level promotion.

Tests: explicit 2010–2019 rate cases; 2009/2010 and 2019/2020 refusal
boundaries; 2012/2013 cap and tax; form and raw base staging; synthetic
JENYI no-overwrite, null bonus, invalidation and refusal cases. The browser
confirmation still requires live testing. No private fixture data retained.

## Reviewed insured mandates, 2010–2019 (D, 2026-11-26)

A mandate (`megbízási jogviszony`) is not automatically an insured employment
relationship. The historical Tbj (1997 LXXX) §5(1)(g) sets a threshold for
insurance based on the eligible income, not the gross contractual fee.
§19(2)–(3) and §24 establish personal pension and health deductions; §25/A(a)
expressly excludes insured persons under §5(1)(g) from the labour-market
contribution. Thus the employee/standard entrepreneur total in MÁK annex 2
cannot be blindly applied to this relationship.

Sources retrieved 2026-11-26:

- [MÁK annex 2, contribution deductions](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Flevonando-jarulekok-szazalekos-kulcsai), p. 1, table image and text checked, rows 2010–2019 and transitional footnote. Use the health and pension columns, not the employee total.
- [Tbj effective 2010-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.41), §§5, 19, 24, 25/A; [effective 2012-11-30](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.64), same sections; [later historical version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.100), §25/A and footnote 197, which identifies the insertion by 2009 LXXVII §116 and effective-income rule under §223(1). The sample effective texts and amendment provenance corroborate the exemption; the full effective-text chain remains to be audited.
- [2009 LXXVII](https://njt.jog.gov.hu/jogszabaly/2009-77-00-00), §§116, 223. As in the prior entrepreneur prototype, exclude 2010-01-01 through 2010-01-10 conservatively because old-law payments can fall in that interval. Exclude other transitional payments by independent confirmation.

| Payment window (inclusive; 2026 awards only) | Pension | Health | Labour market | Total |
|---|---:|---:|---:|---:|
| 2010-01-11 – 2010-12-31 | 9.5% | 6% | 0% | 15.5% |
| 2011-01-01 – 2011-12-31 | 10% | 6% | 0% | 16% |
| Each calendar year 2012–2019 | 10% | 7% | 0% | 17% |

`standard-insured-mandate` is restricted to independently verified insured,
ordinary taxable income on a common base, no special tax or contribution
regime, no overlapping occupations/benefits, no own-right pension or
private-fund exceptions, and verified combined cap (through 2012) and
annual divisor days. It does not calculate the eligibility threshold, expense
allowances, contribution bases or proportional service time. The 2020 H1
transition remains excluded; H2 uses the existing unified regime. This is a
contribution-stage extension using the existing notional tax pipeline; the
combined pension calculation is not independently validated.

`ordinaryRegimesForYear` returns all documented alternatives; the resolver
requires an explicit kind for multi-option years. The browser uses a blank
selector in such years and shows the chosen interval/rate. Selection changes
clear the combined confirmation and invalidate the PDF review snapshot. A
single supported regime is still fixed for other years. Only one reviewed
additional component per year is supported: no simultaneous entrepreneur and
mandate component. A single unambiguous base-only contractor source record
can stage a possible regime plus the raw amount, but never confirms either.
No overwrite, dates, cap/divisor days, eligibility, or conditional benefit
resolution are inferred. Multiple candidate source regimes, overlapping
records, structural/coverage issues and conditional benefits block drafting.
The existing simplified manual review path is unchanged.

### Earlier mandates and entrepreneurs: research leads, not new rules

The [original 1997 LXXX text](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
§§19, 24, 27, 29 includes 1998 pension (7%) and health (3%) deductions, but
also scheduled a 9% pension rate in 2000, contrary to MÁK's effective 8%.
This demonstrates why the effective amendment chain is necessary. See also
[1998 LXVII amendment](https://mkogy.jogtar.hu/jogszabaly?docid=99800067.TV)
and [1995 CXXIV amendment to the Flt](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV)
for the employment-based scope of the employee levy. Pre-2010 mandate and
1997–2004 entrepreneur deductions are not enabled by this patch; the original
text alone does not establish all applicable effective exceptions and rates.
The earlier mandate with concurrent employment or conditional benefits is
also outside the current reviewed nonoverlap contract. Further work should
address that independently of the contribution-rate table.

Tests: 10 rate cases, transition and unconfirmed refusals, cap transition,
mixed employee/mandate annual tax, explicit form choice, draft and snapshot
invalidation, refusal of multiple candidate regimes and overlaps. Synthetic
arithmetic only; evidence D, no release gate change. Live browser selector
and confirmation behavior still require smoke testing.

## Reviewed standard entrepreneur and insured mandate, 1997–2004 (D, 2026-11-26)

Supersedes the earlier unsupported-period note for this restricted subset.
This is a pension-specific deduction model for independently established
eligible ordinary taxable gross, not a historical payroll simulator. The
payment year determines the rate; the source registry interval is not proof
of payment date. Scope: 2026 awards, within the existing award-date audit
limitations. For each calendar year below, both `standard-entrepreneur` and
`standard-insured-mandate` are selectable for January 1 through December 31
(inclusive), only when the indicated standard rules apply. No employee levy
or separate entrepreneur levy applies in these reviewed nonemployee cases.

| Payment year | Pension | Health | Total |
|---|---:|---:|---:|
| 1997 | 6% | 4% | 10% |
| 1998 | 7% | 3% | 10% |
| 1999–2002 (each year) | 8% | 3% | 11% |
| 2003 | 8.5% | 3% | 11.5% |
| 2004 | 8.5% | 4% | 12.5% |

Sources retrieved 2026-11-26 (promulgated amending texts, not today's
consolidated Tbj projected backwards):

- [MÁK 2026 annex 2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2F2.-sz.-melleklet---levonando-jarulekok-szazalekos-kulcsai), p. 1, checked table image and text, rows 1997–2004. The two personal insurance columns corroborate the rates above. The employee total is not the nonemployee total.
- 1997: [1995 CXVIII §11](https://mkogy.jogtar.hu/jogszabaly?docid=99500118.TV) sets old T. 103(2) at 4%/6%; [1996 LXXXVII §§1, 10–15, 27](https://mkogy.jogtar.hu/jogszabaly?docid=99600087.TV) changes the old T. from 1997-01-01, retaining the reference to 103(2) for insured mandates and entrepreneurs, including separate rules for concurrent insurance. §27(5) applies the relevant new provisions first to January 1997 contributions. Exclude old-law and exceptional payments by confirmation.
- 1998–99: [original 1997 LXXX §§5, 9, 19(2)(a), 19(3), 24, 27, 29, 31](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0) establishes insured relationships and the standard personal rates from 1998-01-01. [1998 LXVII §5](https://mkogy.jogtar.hu/jogszabaly?docid=99800067.TV) changes employer rates and the private-fund component, not the scheduled 1999 standard personal rates. Private-fund exceptions are excluded from this prototype.
- 2000–02: [1999 XCIX §100(2)](https://mkogy.jogtar.hu/jogszabaly?docid=99900099.TV&pagenum=2) replaces Tbj 19(2) with the standard 8% rate from 2000, rather than the originally scheduled 9%. [2000 CXIII §151](https://mkogy.jogtar.hu/jogszabaly?docid=a0000113.TV&pagenum=3) changes employer rates for 2001/02, not personal 19(2)–(3). MÁK confirms 8% and 3% in all these years.
- 2003: [2002 XLII §193](https://mkogy.jogtar.hu/jogszabaly?docid=A0200042.TV&pagenum=3) replaces Tbj 19(2), including 8.5% standard pension; §195 modifies certain health exemptions and pension cap. MÁK confirms 3% health in 2003.
- 2004: [2003 XCI §153](https://mkogy.jogtar.hu/jogszabaly?docid=A0300091.TV&pagenum=3) amends Tbj 19(3) to 4% health; §154 changes the ceiling. MÁK confirms 8.5% pension and 4% health.
- [1995 CXXIV §13](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV) replaces Flt 41 with an employment-based levy. [2004 CI, Flt 44–46/B insertion](https://mkogy.jogtar.hu/jogszabaly?docid=a0400101.TV&pagenum=3) establishes the separate entrepreneur levy from 2005; MÁK annex 2 confirms its 2005–09 period. No extrapolation of the earlier rates to 2005 mandates.

The existing contract requires verified taxable pension-eligible gross on
one common base, no concurrent occupation, conditional benefit, contribution
exemption, private-fund exception, special taxation/base or unresolved
transition, and verified combined historical ceiling and divisor days.
This excludes cases such as secondary entrepreneurs with a 36-hour job,
whose health contribution treatment could differ, as well as unverified
EVA bases. The engine does not establish insurance eligibility or expense
allowances from contractual fees. Payment windows alone do not prove any
of these facts. Full historical effective-version and transition audit
remains outstanding. The 1997 and 1998 law transitions are not automatic
classification rules. Combined gross cap checks remain conservative; no
component-specific above-ceiling allocation has been added.

Implementation: `ordinary-insured-contributions.ts` adds 16 regime windows;
existing `ordinaryRegimesForYear`, form selector and `ordinaryBaseDraft`
share these definitions. The two rates are deliberately separate regime
choices even when numerically equal. `roundProduct` retains existing
whole-HUF rounding, and `netEarnings` combines contribution-reduced income
before annual notional PIT. No change to existing PIT/credit formulas;
nonemployee application of these historical credits and rounding still needs
independent verification. The single additional income component limitation
remains. Only unambiguous, nonoverlapping base-only PDF records can stage a
raw amount and proposed regime. No automatic transfer or confirmation, no
source-date-to-payment-date inference, no automatic divisor calculation.
The concurrent/conditional cases remain blocked, even in newly covered years.

Tests: 16 standard rate cases with full and partial payment windows,
transition and unconfirmed rejections, 1998 mixed annual arithmetic and
cap checks, form and PDF draft integration across all eight years, and
refusal of overlaps and benefits. Local synthetic tests do not validate
legal parity; no independent worked calculation identified. Evidence D,
release gates unchanged, browser smoke test outstanding.

## Multiple reviewed ordinary income components (D, 2026-11-26)

This is an aggregation architecture change, not a new legal deduction rule.
The existing standard regimes, exact payment windows, sources and evidence
levels above remain unchanged for the 2026 development preview. It supersedes
the earlier limit of one additional income component per calendar year.

`AnnualEarnings.ordinaryInsuredIncomes` accepts separately confirmed
contribution components (one aggregate per distinct regime), alongside the
existing employee regular/bonus fields. The singular API remains compatible;
passing both representations is rejected. The plural path additionally
requires `ordinaryAggregationConfirmed: true`, meaning that the caller has
independently verified the complete annual income allocation, single annual
eligible divisor-day count and combined ceiling, without duplicate earnings.
Historical capped years require explicit shared `capDays`. The engine checks
all payment windows and award-date boundaries, the sum against the existing
conservative combined ceiling, and each component's individual confirmation.
It applies the existing per-regime rounding before combining the reduced
regular earnings and performing one notional annual PIT calculation. The
annual trace exposes `ordinaryInsuredContributions` for all components; the
legacy singular trace is retained only for exactly one component. Repeated
regimes are rejected to avoid introducing arbitrary component rounding by
splitting one aggregate. No new rounding rule is asserted.

The Hungarian form offers a second optional slot only where two distinct
regimes are documented for the year (1997–2004 and 2010–2019). The first slot
holds the shared cap days; the second does not. Both confirmations must cover
the whole year's combined allocation and days, and editing either income,
regular earnings, bonus, days, shared cap or award date invalidates them.
The source-review snapshots cover both slots. Existing PDF draft staging
still handles one unambiguous base-only source and refuses to overwrite
either slot; no new automatic PDF eligibility or transfer is enabled.

**Still unsupported:** actual concurrent-occupation rules, including the
36-hour employment exceptions described in the earlier legal research;
separate component-specific cap allocation above the shared limit; automatic
Vhr §16(3) divisor-day resolution; differing contribution bases; special
benefits; minimum-wage supplementation in a mixed nonemployee year. Payment
periods are not insurance periods, and this change does not infer insurance
coverage or absence of concurrent employment from payment dates. Users must
independently establish that each standard regime applies, without the
excluded concurrent-occupation cases. The engine deliberately has no per-
component divisor-day field to sum. The combined annual day count is still
an independently reviewed input, not an automatically computed union.

Synthetic tests exercise distinct rates, single annual tax, historical
combined cap, duplicate and missing confirmations, malformed inputs, form
conversion, pension totals, and PDF review snapshot/draft guards. Existing
independent ordinary employee comparisons are unchanged; no new authority
calculation for mixed nonemployee income is available. Evidence remains D;
full historical amendment audit, legal validation and release gates remain
outstanding. Browser controls require live smoke testing.

## Concurrent contribution research update

See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) for the
identified payroll exemption chronology, including the January–August 2006
gap. Pension-specific treatment remains unresolved; the existing regime
confirmation contract and executable deduction table are unchanged.

## Automatic simplified reported-base scenario (phase 50)

See [ESTIMATION-MODES](ESTIMATION-MODES.md#phase-50-reported-nonemployee-bases-in-the-unified-era-d).
The 2021–2026 standard unified deduction allows the narrow automatic
reported-base scenario for insured company members and mandates without
changing the reviewed nonemployee API or confirming special regimes.
Earlier periods, generic sole proprietors, mixed records and concurrent
relationships still require separate research. Evidence D; independent
validation and public release remain outstanding.

## Historical simplified reported-base scenario (phase 51)

See [ESTIMATION-MODES](ESTIMATION-MODES.md#phase-51-reported-nonemployee-bases-20132019-d).
2013–2019 standard-regime company-member and mandate bases can now be
prepared as annual simplified inputs. A mandate's documented standard 17%
rate differs from the baseline's 18.5%; the trace reports the distinction
without asserting a verified regime or automatically applying it. Existing
reviewed netting and payment-date requirements remain unchanged. Evidence D.


### Phase 58: automatic 2020 reported-base scenario

The reviewed regime windows above are unchanged (H1 remains excluded from
that independently confirmed API). The narrower automatic estimated path
can now use complete 2020 reported company-member/mandate bases. An explicit
old-law H1 mandate subset receives 17% in the detailed scenario only when
separately dated PDF records support that allocation; otherwise the annual
18.5% baseline remains. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 58,
for exact boundaries, Tbj §§99–100 transitional clauses and pandemic relief
limitations. No confirmed payment dates or special-regime treatment inferred.

### Phase 59: capped reported bases, simplified only

See [ESTIMATION-MODES](ESTIMATION-MODES.md#phase-59-reported-nonemployee-bases-in-capped-years-19972012).
1997–2012 sequential eligible-base scenarios now use reported amounts unchanged
when they fit the annual aggregate ceiling. The field's actual cap semantics
remain unresolved; reject excess, do not infer actual paid contributions or
apply category-specific netting. Detailed capped regimes and shared ceilings
remain pending; reviewed contribution APIs are unchanged (ORD-14).

## Pre-1997 primary occupation (phase 61)

See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md) for the legal and reporting
research and explicit 1996 JEL-only automatic simplified scenario. The
reviewed regime API is unchanged; the historical 10% rate is informational
in automatic preparation. Generic JENYI and competing occupations remain
unsupported rather than inferring primary status or working hours.

## Phase 62: automatic matched JENYI salary scenario

The narrow phase 61 exclusion is extended only for salary-shaped JENYI
records in 1994–96 with complete disjoint employee insurance matching
and an aggregate cap check. See ORD-17 and [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md).
The source remains JENYI, not an independently confirmed payroll regime.


## Phase 66: historical sole-proprietor reported bases (ORD-21)

**Scope:** 1997-01-01–2012-12-31 reported income, 2026 pension commencement;
assumed eligible taxable statutory pension base only, not a confirmed regime.
Sources retrieved 2026-11-26:

- [1996 LXXXVII](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00), 1997
  transition, §14 amending T. 103/D, especially (4)–(8): sole-proprietor
  contribution base, monthly 99,000 HUF / daily 3,300 HUF limit and concurrent
  annual limit, starting business and excluded-period rules. See ORD-14/15.
- [1997 LXXX, original §29–30](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0),
  effective 1998-01-01: withdrawal or flat-rate income, minimum and upper limit,
  reporting and payment. [Later version §29–29/A](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.56)
  includes EVA and excluded periods; [later §29](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.59)
  expressly caps pension contributions. These are selected historical versions,
  not a complete amendment audit of all tax regimes and exemptions.
- [2012 CXLVII §30(3)](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.4):
  substantive KATA provisions effective 2013-01-01. Absence of KATA earlier
  does not establish an ordinary tax regime (EVA and flat-rate regimes existed).
- [MÁK pension methodology](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa),
  Tny §22(1)(b–c), (6), recognises statutory contribution bases and the
  historical ceiling; proportional amount-specific service time may be relevant.
  Existing ORD-14 aggregate ceiling and standard annual netting assumptions
  are reused. The generic PDF field does not prove a pension-specific base.

**Algorithm:** `reported-base-baseline.ts`: restrict new category to a whole
annual preparation consisting solely of matched sole-proprietor records, with
no overlaps, other occupations or unsupported issues. Each recognised day
must be covered by exactly one positive base-only earnings record. Preserve
reported amount if sum <= existing daily ceiling × matched days. Use ordinary
annual simplified deduction and notional PIT, not an actual payroll calculation.
`historical-sole-proprietor-base` assumption is displayed; no detailed rate
refinement. No reconstruction of monthly cap settlements, tax regime, payment
of contribution arrears, minimum base, proportional amount-specific service,
or allocation between relationships. Existing general assumption that amount
service equals entitlement service remains; no inference of verified common
contribution bases. Pre-1997 primary-occupation and post-2012 KATA ambiguity,
mixed records and above-ceiling records remain blocked. Manual review remains
unchanged.

**Validation:** every 1997–2012 annual exact/above cap boundary, partial year,
1996/2013 boundaries, subsequent generic categories, mismatched and mixed
records, sequential earnings, paid-contribution independence, synthetic PDF
integration `--sole-proprietor-bases` (2008 2,400,000 HUF, 2012 7,942,200 HUF;
286,745 HUF monthly result). D evidence: no independent MÁK result, authentic
field semantics, full historical amendment audit or independently confirmed
regime. Synthetic-only release gate unchanged.


## Phase 67: pre-1997 sole-proprietor reported bases (ORD-22)

**Scope:** 1992-03-01–1996-12-31 reported bases, 2026 pension commencement;
restricted simplified scenario, not a confirmed primary occupation or a
reconstruction of the actual monthly contribution settlement. Sources retrieved
2026-11-26:

- [1992 IX §49(4)](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00): the
  separate transitional ceiling for T. 103/D (2)–(3) is 480,000 HUF for
  March–December 1992 (48,000/month, 1,600/day), rather than the general
  750,000 HUF or the JEL transition under §49(3). §49(1) distinguishes
  March and July effective provisions; [1992 XLVIII §§1, 3](https://njt.jog.gov.hu/jogszabaly/1992-48-00-00)
  replaces the minimum-base rule on July 1 but retains the ordinary nominal
  900,000 HUF annual / 75,000 monthly / 2,500 daily limit; the special 1992
  transitional limit is not expressly repealed by that amendment.
- [1993 VIII §§27–30, 39](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
  changes general and company-member rules from March 1, without replacing
  the ordinary sole-proprietor upper-limit text. For 1993–96 use the ordinary
  75,000 HUF monthly / 900,000 annual ceiling as a conservative aggregate
  assumption. [1995 XII §11](https://njt.jog.gov.hu/jogszabaly/1995-12-00-00)
  modifies starting businesses, excluded periods and company-tax income;
  [73/1995 AB, reasoning II.3 and III.2](https://njt.jog.gov.hu/jogszabaly/1995-73-30-75)
  confirms the 900,000 annual/75,000 monthly/2,500 daily ordinary base and
  the separate personal contributions, and identifies the concurrent-company
  issue. [1995 CXVIII §§11,13,27](https://njt.jog.gov.hu/jogszabaly/1995-118-00-00)
  confirms the same ordinary limit from 1996-01-01. The complete intervening
  amendment and exception audit is still outstanding; these are ordinary
  scenario limits, not all regimes.
- [48/1992 Korm. rendelet](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
  contains transitional treatment for certain contribution-class cases and
  new businesses. Earlier contribution-class rules and January–February 1992
  remain unresolved. No inference of actual tax regime or paid contributions.
- Tny §22(1)(a) and Vhr §14(2), ORD-16/PRIMARY-OCCUPATION: pre-1997 eligibility
  depends on historical rules; generic sole-proprietor labels do not establish
  primary status. Assume primary, pension-eligible, taxable base only in a
  year of fully matched, isolated sole-proprietor income and insurance.

**Implementation:** `reported-base-baseline.ts` extends ORD-21 only for one
insurance interval consisting of whole paid calendar months; all recognised
insurance days must be covered by positive base-only records. Reject early
1992 rows crossing the March boundary, mixed or overlapping occupations,
partial months, and above-limit amounts. Use unchanged base if it fits both
category-specific aggregate monthly limit and applicable general MÁK aggregate
limit (1993 hybrid or 1994–96 daily; for a short February the general daily
limit may be lower). The latter is a conservative intersection, not evidence
of a universal statutory sole-proprietor settlement limit. No allocation of
monthly amounts, minimum base or excluded days is inferred. No additional
historical deduction, proportional service calculation or confirmation of
actual primary occupation. `historical-sole-proprietor-base` explicitly
states assumptions; `primary-jel-base` now appears only for actual JEL rows.
Detailed method retains baseline. Synthetic-only gate unchanged.

**Validation:** exact and excess 1992/1993–96 limits, pre-March 1992 rejection,
whole/partial month and February daily ceiling intersection, competing
occupations, multiple insurance intervals, distinct JEL assumptions. New
`--early-sole-proprietor` synthetic fixture (1992 March–December 480,000;
1993 900,000; April–June 1995 225,000; 1996 900,000; 8,433 days;
331,760 HUF monthly) checked against independently assembled engine input.
Evidence D, no independent official or authentic PDF validation. No new rates.

## Phase 78: public employment aliases and distinct special regimes (ORD-23)

Primary sources checked 2026-11-26:
- [1992 IX §2, replacing 1975 II §10(1)(a)](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00), text dated 1992-03-01, includes public employment in the employee insurance category.
- [1997 LXXX §5(1)(a), (g), §9(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0), text effective 1998-01-01: public employment belongs to the statutory employee group; other work relationships have distinct insurance conditions. Insurance is assessed separately by relationship, with same-payer monthly aggregation for the specified contractual relationships. The historical threshold uses the preceding month's minimum wage in this version; do not extrapolate it to all years.
- [2019 CXXII §6(1)(a), (f), (2)](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0), new Tbj. starting 2020-07-01: analogous employee grouping and distinct contractual insurance conditions. Later amendments and exceptions require separate review.

For the 2026 award preview, the parser accepts the exact public-employee aliases
as coarse employee hints, not a new historical deduction regime. Existing annual
preparation checks and assumptions remain controlling. No changes to formula,
rate, rounding, contribution ceiling or service-time calculation. The complete
historical amendment chain and exceptional public-sector payment regimes are not
audited by this classification change. Local synthetic parser tests cover both
tables, case, wrapping and negative cases; private layout/review diagnostics are
not independent legal or pension-amount validation.

`Munkavégzésre irányuló egyéb jogviszony` is broader than `Megbízási jogviszony`.
The former remains `other`; do not automatically apply the ordinary mandate
regime merely because an earnings row exists or there is another insured job.
The insurance threshold, assessment period, payer identity, eligible income and
relationship matching require further research. Unmatched records must not be
silently dropped.

EKHO is a payment regime, not a relationship type. [2005 CXX §§3–4, 14(1),(3)](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0)
and [Tny §22(1)(g), 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00)
provide a research lead: 50% of qualifying 15%-EKHO base, increasing to 61% from
2008-01-01, counts as pension earnings. These are not deduction rates. Before
implementation verify the complete historical effective versions,
netting, ceilings, service days and the PDF field semantics (original EKHO base
versus already transformed pension base). No inference of EKHO from generic
contractual labels and no automatic EKHO treatment in this phase. Evidence D for
classification; special-regime preparation unresolved. Synthetic-only gate unchanged.

### Phase 79 — contractual eligibility

See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md) (ORD-24). Broad contractual labels now have a separate unsupported category; date/category coverage warnings do not establish eligibility, payer identity or an exclusion. The existing supported ordinary mandate scenarios and rate tables are unchanged.

### Phase 80 — EKHO boundary

See [EKHO](EKHO.md) (ORD-25) for verified statutory gross percentages and archived payroll return evidence. The special-regime hint blocks ordinary and simplified preparation. No numerical EKHO transformation or netting is implemented.

### Phase 84 — pre-ceiling profit sharing

See [PROFIT-SHARING](PROFIT-SHARING.md) (ORD-28). The ordinary 1988–1991 wage path combines explicitly contribution-liable profit sharing with taxable bonuses under a documented source-column assumption. No historical rate, service rule or engine formula changes.

## Phase 94 — sole-proprietor regime boundary

Old Tbj §29–29/A (see ORD-21 historical versions) distinguishes vállalkozói kivét, átalányadó and EVA contribution obligations; a true reported pension base is not business turnover or tax due. [2012 CXLVII §§10,30(3)](https://njt.jog.gov.hu/jogszabaly/2012-147-00-00.0) provides a distinct statutory benefits base for insured KATA from 2013-01-01 (original text 81,300 HUF/month; later amendments and alternative bases require separate audit). [2022 XIII](https://njt.jog.gov.hu/jogszabaly/2022-13-00-00) establishes the replacement regime. No inference of non-KATA status from amount, paid contribution or generic category. No authenticated source label or field semantics found to justify automatic post-2012 expansion. New `sole-proprietor-regime-unresolved` diagnostic from 2013 when either table contains the generic sole-proprietor category: blocks both automatic modes, partial proposals and incomplete-mode omission/override. Existing explicitly reviewed synthetic manual and draft workflows remain available; not public automatic preparation. Original amounts, coverage checks and historical caps unchanged. See SRV-15 for conditional no-reduction trace. Full regime/base/netting audit and independent validation remain open.

## Phase 103 — partial-month isolated sole-proprietor bases (ORD-32)

For 1994–1996 and 2026 award preview, extend ORD-22 only for one fully recognised insurance interval and one exactly matching base-only earnings record. [73/1995 (XII.15.) AB határozat](https://njt.jog.gov.hu/jogszabaly/1995-73-30-75), reasoning II.3 and III.2 (checked 2026-11-27), confirms ordinary 900,000 HUF annual / 75,000 monthly / 2,500 daily limits, including the personal contribution ceiling; the MÁK general ceiling table corroborates the daily amount. Retain the prior main-occupation and eligible reported-base assumptions and all category/coverage guards. For partial months use 2,500 HUF times their recognised days, plus 75,000 per complete month; limit the aggregate to 900,000 and independently require the overall general daily ceiling. This is a conservative intersection of aggregate scenario limits, not reconstruction or certification of the original monthly settlement. No clipping, allocation of bases, inference of paid contributions, or new rates. The existing stricter pre-1994 whole-month restriction remains. Synthetic tests cover partial February, an extra forint, mixed full/partial months and the stricter monthly aggregate. Authentic outcome and independent final amount remain unverified, complete amendment audit pending; release gate unchanged.

## Phase 113 — assumed detailed 1995/96 entrepreneur netting

For the 2026 award development comparison, reuse the existing ORD-05 standard personal contribution windows: 1995-04-01–1995-12-31 primary sole proprietor and 1996-01-01–1996-12-31 primary nonemployee company member. Rechecked 2026-11-27: [73/1995 AB, reasoning II.3](https://njt.jog.gov.hu/jogszabaly/1995-73-30-75) explicitly identifies the same-base 4% healthcare and 6% pension deductions under old T. 103/D, separate from the 44% business social insurance charge. [1995 CXVIII §§11,27](https://njt.jog.gov.hu/jogszabaly/1995-118-00-00) establishes the 1996 rates and T. 103/E(3) cross-reference from 1996-01-01; [1995 CXXIV §13](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV) ties the 1.5% employee levy to employment. Tny §22(6)(a–b) applies payment-date contribution rates then notional tax. The 1995 April boundary remains a limited research scope, not a finding of a different earlier rate. No new historical rate or extension of the reviewed windows.

`prepareDetailedPlan` uses a new explicit assumed subset `assumedEarlyEntrepreneurBase` only for an already successfully prepared, isolated one-source 1995 sole-proprietor or 1996 explicit JEL base within these windows, or the explicitly selected ORD-33 sequential 1996 scenario. Source intervals are not verified payment dates: assume payment within the applicable regime, identical personal contribution bases, primary occupation and no exception. The 1996 JENYI salary and bonus retain the original ordinary assumption. Do not infer the rate from the recorded paid pension contribution, reclassify JENYI, or manufacture a reviewed-income confirmation. Earlier years, crossing intervals, multiple source rows and other categories retain the stated baseline fallback.

The shared engine requires an already capped row, a positive integer subset of regular gross, no reviewed components, no mandate assumption, no separate cap days or synthetic supplementation, and for 1995 a pure regular entrepreneur row. Apply the existing exact 10% deduction to that subset, 11.5% to the remaining wage/bonus, aggregate reduced regular earnings, then run unchanged annual notional PIT, valorisation and final amount stages. The provisional 1995 contribution-linked tax credit treatment is unchanged and not independently validated for entrepreneurs. No gross, divisor, cap, service or benefit-exclusion change; no effect on simplified output or private MÁK export. Detailed annual decision and contribution trace remain explicitly assumed. Synthetic tests include independently invented split 1996 (180,000 HUF JEL base, 90,000 salary, 10,000 bonus, 152 earning days): regular after contributions 241,650 HUF, bonus 8,850 HUF, net 171,835 HUF versus baseline 170,324 HUF. The arithmetic matches the existing reviewed-component engine, not an independent authority result. Actual historical payment dates, complete amendment audit, category-specific 1995 credit, independent validation and public release remain open (ORD-35, D).

## Phase 128 — isolated historical reported-base detailed assumption (ORD-37)

Reuse ORD-05 (reviewed standard rate windows), ORD-14 (reported base and
aggregate ceiling) and the assumption discipline of ORD-35/36, for 2026
commencement development comparisons. No newly researched statutory rate or
new effective window. The applicable historical source chain and exclusions
are recorded in the existing sections above (1997–2004 old Tbj and Flt,
2005 and 2007–08 entrepreneur deductions, 2011–12 mandate deductions).

| Full-year payment-window assumption | Standard personal deduction | Category |
|---|---:|---|
| 1997–98 | 10% | Entrepreneur or insured mandate |
| 1999–2002 | 11% | Entrepreneur or insured mandate |
| 2003 | 11.5% | Entrepreneur or insured mandate |
| 2004 | 12.5% | Entrepreneur or insured mandate |
| 2005 | 16.5% | Entrepreneur |
| 2007–08 | 19.5% | Entrepreneur |
| 2011 | 16% | Insured mandate |
| 2012 | 17% | Insured mandate |

Each interval is inclusive January 1–December 31 of the stated year(s).
`ordinaryRegimeForYear` is the single source of the executable rates. 2006,
2009 and 2010 are deliberately not extended (unsupported or partial windows);
2005/2007–08 mandates remain unsupported; 2011–12 entrepreneur rates match
baseline and require no refinement. Pre-1997 and post-2012 paths are unchanged.

`prepareDetailedPlan` accepts only an already prepared isolated regular-only
reported base with one source category, complete matching financial coverage,
unchanged aggregate cap and documented full-year standard rate. No actual
payment date, primary status, concurrent-job exemption, cap settlement,
contribution base equivalence or special regime is established by the label or
paid contribution. Assume the standard regime with no exceptions. These are
explicit conditional development assumptions, not an assertion of the actual
historical deduction. If the category is mixed, the source amounts do not
reconcile or the rate window is not supported, retain the previous fallback.

`netEarnings` applies the whole-base assumption with existing half-up HUF
rounding to the contribution-reduced regular amount, then the existing annual
notional tax/credit and valorisation. The annual trace identifies the regime,
gross, rate and amount. No new credit rule, gross, divisor or service rule.
`calculateEstimates` rejects the marker in the simplified path. Independent
validation: none yet; synthetic arithmetic and equivalence to the existing
reviewed engine for the same hypothetical inputs, boundary/cap, unsupported
regime, unchanged baseline and service regressions only. Evidence D; actual
historical exemptions/payment and cap settlement, full amendment audit and
independent detailed validation remain outstanding. No public release change.

## Phase 129 — isolated partial historical windows (ORD-38)

Reuse the existing ORD-05 standard payment windows, not a new historical
rate. For 2026 commencement comparisons, extend ORD-37 to these two cases:

| Assumed payment window (inclusive) | Standard regime | Personal deduction |
|---|---|---:|
| 2009-01-01–2009-06-30 | Standard entrepreneur | 19.5% |
| 2010-01-11–2010-12-31 | Standard insured mandate | 15.5% |

Rechecked [2009 XXXV §33](https://mkogy.jogtar.hu/jogszabaly?docid=a0900035.TV)
(Flt §46/B: 2.5% up to twice minimum wage and 4% above that from July 2009),
[2009 LXXVII §§113,116,223](https://njt.jog.gov.hu/jogszabaly/2009-77-00-00.0)
and [old Tbj effective 2010-03-01, §§19,25/A](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.42).
Section 223(2) expressly retains the old rule for income acquired through
January 10 for the amendment in §113; §223(1) governs the mandate exemption.
Existing source chain and exclusions in ORD-05 remain applicable. H2 2009
requires a separate threshold/base allocation; the first ten days of 2010
are conservatively excluded. The 2010 entrepreneur standard rate equals the
baseline and needs no refinement. No new reviewed regime or rate is enabled.

Only an already eligible ORD-37 reported-base year with every matched source
interval entirely inside one of these windows qualifies. All the ordinary
single-category, complete coverage, common-base, no-exception and unchanged
aggregate ceiling conditions continue to apply. Dates are source periods,
not proof of payment dates. The detailed scenario assumes all of that gross
was paid under the stated regime (no old-law or delayed payments). No split
of a crossing amount, no reconstruction by duration, no selection of only
favourable rows. The simplified source rate hints remain unchanged (null for
partial windows). The engine requires an explicit `assumedHistoricalPartialWindow`
marker matching the year/category/window and checks divisor days do not exceed
the window length; the preparation checks each source interval. A full-year
marker alone cannot invoke a partial window. The simplified engine rejects
both markers. Existing tax, valorisation and service rules are retained.

Tests: both boundary dates, multiple same-window rows, crossing and
unsupported categories, invalid marker and day counts, unchanged baseline and
comparison against equivalent independently parameterised synthetic reviewed
income. No independent authority result, full historical amendment audit,
actual payment timing or contribution-base equivalence verified. D only;
no public release gate changes. Mixed/sequential category allocation remains
separate work.

## Phase 130 — sequential same-rate company and mandate bases (ORD-39)

Reuse ORD-05/14/37 for a 2026 award preview. The standard entrepreneur and
insured-mandate windows coincide throughout each of 1997–2004: January 1 to
December 31 inclusive, 10% in 1997–98, 11% in 1999–2002, 11.5% in 2003 and
12.5% in 2004. See the 1997–2004 source audit above (old T. §103(2), 1996 LXXXVII
§§1,10–15,27; from 1998 old Tbj §§19,25,29; Flt §41 and the amending
acts, including 2002 XLII §§193,195 and 2003 XCI §§153,154). Tny §22(6) and Vhr §15 govern the existing notional calculation.
No new rate, effective interval, award-date rule or verified regime.

The existing `reported-base-baseline` already admits completely matched,
nonoverlapping company-member (including primary company member) and mandate
source periods. Require both types, positive reconciled base rows, disjoint
valid dates, complete financial/divisor-day coverage, no bonus/exempt income,
identical documented full-year standard rates differing from the baseline,
and an unchanged reported gross within the existing aggregate ceiling.
Gaps between recognised periods are allowed; missing records inside those
periods are not. The ordinary PDF baseline and its existing insurance,
proportional-service and coverage assumptions are not broadened. In particular,
mixed sole-proprietor histories and concurrent occupations are not admitted
by this new scenario. Same-category existing scenarios are unchanged.

`sharedHistoricalNonemployeeRateTenths` derives the common rate from the
existing two windows. `prepareDetailedPlan` uses an explicit
`standard-sequential-nonemployee` assumption marker, not a reviewed regime.
`netEarnings` rechecks the full-year equality, capped scope and existing
non-mixing constraints; a partial-window marker cannot be combined with it.
Round the combined annual gross once with the existing whole-base convention
rather than fragmenting by source row, then rerun the existing annual notional
income tax and valorisation. The exact legal intermediate rounding for separate
occupations has not been independently established. The simplified comparison
continues to reject the detailed marker; source data, export, gross, divisor,
service, coverage and benefit exclusions stay unchanged.

Standard insured status, common contribution bases, payment within the year,
absence of concurrent occupations, contribution exemptions (including the
historical 36-hour exemption) and cap settlement remain assumptions. No
independent award example or actual payroll validation; synthetic tests cover
all eight years, real gaps, reverse source order, aggregate rounding,
invalid/overlapping source dates, missing or mismatched amounts/rates, cap
and mixed-input guards, unchanged baseline/export and unsupported 2005–2012
combinations. Evidence D; no public release gate change. Different-rate
sequential components and distinct concurrent bases remain future work.

## Phase 131 — different-rate sequential company-member and mandate (ORD-40, D)

**Scope:** 2026 pension commencement; standard regimes for each full calendar
payment year 2011-01-01–2011-12-31 and 2012-01-01–2012-12-31 only. Reuses
ORD-05/14/37/39 and the historical Tbj (1997 LXXX) §§5(1)(g), 19, 24,
25/A(a), 27, 29 and 31 sources and transition limitations documented in
“Additional standard entrepreneur windows” and “Reviewed insured mandates”
above. In particular, §25/A(a) excludes insured mandates from the 1.5%
labour-market contribution. No new statutory rate or effective window:

| Year | Standard company entrepreneur | Standard insured mandate |
|---|---:|---:|
| 2011 | 17.5% | 16% |
| 2012 | 18.5% | 17% |

Use the existing reported-base baseline only: both categories present,
complete positive matched disjoint sources with valid dates and standard
rates, source sum unchanged, exact divisor-day coverage, no bonus or exempt
income, and unchanged reported gross within the existing aggregate cap.
Gaps outside insured intervals are permitted. No concurrent or mixed
sole-proprietor case is enabled; no allocation of clipped or unsplit bases.

`sequentialHistoricalDifferentRateRegimes` reads the existing full-year
windows. `prepareDetailedPlan` adds the explicit
`assumedSequentialHistoricalMandateBase` subset to the unchanged annual
regular gross. `netEarnings` validates that both subsets are positive and
within the already applied cap, rejects other assumption markers, reviewed
components, supplements and unsupported years, and applies the two
standard rates separately. Aggregate by regime, round contribution-reduced
amounts once per regime, combine for one annual notional PIT calculation
(including the 2011/2012 tax-base supplement) and valorise once. The existing
whole-HUF rounding convention is provisional, not verified historical payroll
rounding. The detailed trace displays each base and deduction separately.
No independently reviewed payment confirmation is generated, and the
simplified comparison rejects the new marker.

Example: 2011, 240,000 HUF company base and 360,000 HUF mandate base:
42,000 + 57,600 HUF assumed deductions, 500,400 HUF contribution-reduced
earnings rather than the baseline 495,000 HUF; annual tax is then recalculated.
2012 same bases: 44,400 + 61,200 HUF deductions, 494,400 HUF reduced earnings
rather than 489,000 HUF. These are synthetic illustrations, not official
pension amounts.

Standard insurance, same taxable/pension/health bases, absent exemptions,
old-law payment transitions, minimum contribution bases, cap settlement
and payment within the year remain assumptions, not facts inferred from
source dates. Local tests check both years against the existing explicitly
reviewed synthetic reference, aggregate rounding across multiple rows,
partial periods and gaps, 2012 tax supplementation, mismatch/overlap and
engine guards, unchanged simplified calculation and MÁK export. No new
independent legal or numeric validation; evidence D and release gates
unchanged. Other historical mixed regimes and concurrent cap allocation
remain future work.

## Phase 134 — standard insured mandate, 2005–2009 (ORD-43, D)

**Scope:** 2026 pension commencement under the existing award-date scope;
standard insured mandate under historical Tbj §5(1)(g), distinct from
employment and entrepreneurship, common taxable pension-eligible reported
base, no special regime, exemption, overlapping occupation or unresolved
payment transition. Each listed window is January 1–December 31 inclusive
of the payment year. These are pension-specific deductions, not a payroll
rate schedule; in particular 2006 uses the statutory annual override.

| Payment year | Pension | Health for pension netting | Employee / entrepreneur levy | Total |
|---|---:|---:|---:|---:|
| 2005 | 8.5% | 4% | 0% | 12.5% |
| 2006 | 8.5% | 4.6% | 0% | 13.1% |
| 2007 | 8.5% | 7% | 0% | 15.5% |
| 2008 | 9.5% | 6% | 0% | 15.5% |
| 2009 | 9.5% | 6% | 0% | 15.5% |

Evidence checked 2026-11-27:

- [Tny §22(6)(a), (7)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
  explicitly overrides the 2006 health and employee rates (4.6% and 1.1%)
  for pension netting. Apply the 4.6% health deduction to the eligible mandate
  base; the standard mandate is outside the employment levy, so the 1.1%
  employee rate is not added. The historical payroll health rate was 4%
  through August and 6% from September; do not time-prorate those rates for
  pension netting. This is a category-specific reading, not an independently
  validated MÁK award example.
- 2005 continues the standard pension rate from [2002 XLII §193](https://mkogy.jogtar.hu/jogszabaly?docid=A0200042.TV&pagenum=3)
  and health rate from [2003 XCI §153](https://mkogy.jogtar.hu/jogszabaly?docid=A0300091.TV&pagenum=3).
  [2006 LXI §§137,139,159](https://mkogy.jogtar.hu/jogszabaly?docid=a0600061.TV&pagenum=2)
  amends health rates from 2006-09-01 and 2007-01-01 and retains the
  employment-based Flt §41. [2006 CXXI](https://mkogy.jogtar.hu/jogszabaly?docid=a0600121.TV)
  amendment to Tbj §19(2) confirms the standard 8.5% pension rate for 2007.
  [2007 CXXVI §224](https://mkogy.jogtar.hu/jogszabaly?docid=a0700126.TV&pagenum=4)
  establishes 9.5% pension and 6% health from 2008-01-01.
- [1995 CXXIV §13](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV),
  Flt §41, confines the employee levy to employment. [2004 CI §250](https://mkogy.jogtar.hu/jogszabaly?docid=a0400101.TV&pagenum=3)
  introduces Flt §46/B for entrepreneurs; [2005 XXVI §47](https://mkogy.jogtar.hu/jogszabaly?docid=a0500026.TV)
  amends that rule with retroactive application. Neither levy applies to a
  standard insured mandate. [2009 XXXV §§25,33,38](https://mkogy.jogtar.hu/jogszabaly?docid=a0900035.TV)
  changes employer contributions and the entrepreneur levy from July 1,
  not the standard mandate personal deduction. The existing conservative
  2010 January 1–10 exclusion remains unchanged (2009 LXXVII §223).
- [MÁK annex 2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Flevonando-jarulekok-szazalekos-kulcsai),
  page 1, image and extracted table checked. The pension and health columns
  corroborate the components for all five years; do not use the combined
  employee or entrepreneur totals for the mandate category.

`ordinaryRegimesForYear`/`ordinaryInsuredContribution` share the new windows
with the development form, draft and existing isolated historical detailed
PDF preparation. When the year has multiple available regimes the manual
form must explicitly choose a kind; drafts retain the existing unconfirmed
status and do not infer payment dates. The PDF path uses the existing
`assumedHistoricalRegime` only for complete matched isolated non-clipped
bases, with the same ceiling, divisor and service-time checks, and adds a
specific 2006 explanation. One annual notional tax calculation follows the
contribution stage. No extension of sequential mixed-rate or concurrent
cases in this patch, no change to the 2006 entrepreneur fallback or July
2009 entrepreneur transition. The simplified earnings inputs and MÁK export
remain unchanged. Synthetic tests cover full and partial years, both sides
and crossing of the 2006 and 2009 transitions, exact ceiling and refusals,
explicit regime selection and unconfirmed drafts. Full historical amendment
audit, special exemptions, actual payment dates, common bases, intermediate
rounding and independent legal/numerical validation remain open. No public
release gate change.


## Phase 136 — standard isolated entrepreneur in 2006 (ORD-45, D)

For the 2026 award development model, extend the standard entrepreneur
common-base window to payments from 2006-01-01 through 2006-12-31,
inclusive. The pension-specific total is 17.1% (8.5% pension + 4.6% health
+ 4% entrepreneur levy); this is not the historical payroll total.

- [Tny §22(6)–(7)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.99)
  prescribes the historical contribution deduction and specifically overrides
  the 2006 health rate to 4.6%. This is a year-specific rule, not an
  estimate based on eight months at 4% and four months at 6%. The same
  override was used for mandate income in ORD-43.
- [2005 XXVI §47](https://mkogy.jogtar.hu/jogszabaly?docid=a0500026.TV)
  establishes Flt §46/B(1)'s 4% entrepreneur levy on the health-insurance
  base, retroactive to 2005-01-01. [2005 CV §15](https://njt.jog.gov.hu/jogszabaly/2005-105-00-00)
  and [2005 CXIX](https://mkogy.jogtar.hu/jogszabaly?docid=a0500119.TV&pagenum=3)
  amend payment/base provisions for 2006, not the 4% rate.
  [2006 LXI §137](https://njt.jog.gov.hu/jogszabaly/2006-61-00-00.0)
  changes the payroll health rate from September 1. The contemporary
  [October 2006 explanation](https://www.onadozo.hu/hirek/vallalkozoi-jarulek--5)
  confirms that the entrepreneur levy continued at 4% after that date.
- [MÁK annex 2, 2026 edition](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/2.-sz.-melleklet---levonando-jarulekok-szazalekos-kulcsai),
  page 1 (text and rendered table checked 2026-11-27), explicitly lists
  8.5% pension, 4.6% health, 4% entrepreneur levy and the 17.1% total.
  This is corroboration of the legislation, not independent final-amount
  validation.

Only the existing standard regime is supported: eligible taxable base
common to the personal contributions, no exemptions or other occupations,
no EVA or other differing/minimum bases, no unresolved cap settlement.
The levy has exceptions for pensioners, qualifying concurrent 36-hour
employment, full-time students and multiple business relationships.
Neither the source label nor actual paid contribution proves the regime.
The existing isolated PDF path retains its explicit assumptions about
payment year, common bases, full coverage and non-clipped ceiling. The
UI now explains the 2006 health override for entrepreneurs as well as
mandates. No allocation across the September payroll transition is needed
under these assumptions. The manual reviewed path and unconfirmed draft
share the same rate window; the latter now explicitly identifies either
2006 category. No sequential or concurrent entrepreneur case is broadened.

Synthetic tests cover both entrepreneur categories, full/partial years
including the August/September boundary, exact cap and excess, annual
notional taxation and valorisation, unchanged simplified calculation and
representable MÁK export, and unconfirmed draft selection. The remaining
2009 H2 and early 2010 transitions are unchanged. Independent legal and
award validation, exact historical exemptions/base equivalence, actual
payment dates and intermediate rounding remain open. No release gate change.

## Phase 137 — different-rate sequential company-member and mandate, 2005–2008 (ORD-46, D)

Extend ORD-40's existing two-component sequential assumption to the full
calendar payment years 2005-01-01–2008-12-31 (2026 award preview). No new
statutory rate or payment window. The standard rates are inherited from
ORD-05/14/37/43/45 and the Flt §46/B, historical Tbj §§5,19,24,27,29,
Tny §22(6)–(7) and Vhr §15 source chains documented above, including the
2005 XXVI §47 and 2006 LXI §137 changes in phase 136.

| Payment year | Company entrepreneur | Insured mandate |
|---|---:|---:|
| 2005 | 16.5% | 12.5% |
| 2006 | 17.1% | 13.1% |
| 2007 | 19.5% | 15.5% |
| 2008 | 19.5% | 15.5% |

The 4 percentage-point difference is the separate standard entrepreneur
levy. In 2006 the pension-specific 4.6% health deduction applies to both
components; no monthly payroll allocation. The existing
`sequentialHistoricalDifferentRateRegimes` allowlist, source matching and
`assumedSequentialHistoricalMandateBase` calculation are reused unchanged
apart from the additional years and 2006 explanation. Both positive bases
must be completely matched, disjoint, unchanged by the aggregate cap and
cover the exact divisor days. Aggregate each category before rounding its
reduced amount and then calculate one annual notional PIT and valorisation.
Gaps outside insured intervals are permitted. Neither actual payment dates
nor independently reviewed eligibility is inferred. No clipped, concurrent,
mixed sole-proprietor or transitional 2009/2010 case is added.

Synthetic example: 2006 company 240,000 HUF and mandate 360,000 HUF:
41,040 + 47,160 HUF deductions; 511,800 HUF reduced earnings versus the
simplified 514,800 HUF. The detailed estimate may decrease. Tests reuse the
reviewed-component arithmetic reference and cover each added year, invalid
sources, overlap, mixed sole proprietor, reversed/repeated records and the
2006 September boundary. Simplified inputs, MÁK export, days and service
remain unchanged. Common bases, historical exemptions, cap settlement,
intermediate rounding and independent legal/award validation remain open.
No release gate change.

## Phase 212 — JEL/JENYI historical field semantics (D for format, U for mapping)

Original ONYF `reporting/TBJAR96-rekordleiras.pdf` (private archive,
verified source catalogue, pp. 1–7; record pages 4–5 visually checked) and
`reporting/TBJAR96-felhasznaloi.pdf` §2.4–2.4.1 (pp. 12–13) document
retrospective reporting for 1992–96. The historical JEL form predates the
program (from 1989-07-01; see above); do not assume the same electronic
layout was used before 1992.

| Record/field | Historical meaning |
| --- | --- |
| 25.06 (JEL) | Distributed income for the accounting period |
| 25.07 (JEL) | Aggregate minimum social insurance, health and pension contribution base |
| 25.08 (JEL) | Maximum health and pension contribution base |
| 25.09 / 25.10 (JEL) | Payable social insurance contribution / combined payable health and pension contribution |
| 27.06–08 (JENYI) | Social-insurance-base remuneration (wage, fee, premium etc.), bonus, and paid year-end profit distribution, separately |
| 27.09 (JENYI) | Aggregate maximum health and pension contribution base |
| 27.10 (JENYI) | Combined payable health and pension contribution |
| 26 (both) | Dated absence intervals, with form-specific reason code tables (p. 7) |
| 28 (JENYI) | Dated PIT-exempt payment, amount and textual legal title |
| 29 (JENYI) | Paid sick-leave interval, full average earnings and actual reduced payment separately |
| 30 (JENYI) | Voluntary 6% pension contribution election intervals for pension recipients |

Implications:

- A maximum base is not an additional income amount, nor necessarily the
  actual capped base. A minimum base is distinct from distributed income.
  The old combined payable contribution is not the employee levy, not a
  pension-only contribution and not necessarily a record of payment.
- Today's extract names `Járulékalapot képező összeg` and `Befizetett
  nyugdíjcélú járulék` do not establish which original fields were migrated,
  transformed or split. Never reverse-engineer a pension or health rate
  from their ratio on this evidence alone. The paper TENYI/JENYI/JEL or
  subsequent database may contain additional evidence.
- Annual totals were preferred, but arbitrary within-year periods were
  permitted. The employer-assigned relationship serial is not a subtype
  code; the specification p. 2 describes replacement of existing records
  sharing that serial (even different periods), rather than append-only
  accumulation. Do not equate that serial with a modern extract row number.
- Required numeric fields permitted zero. The manual also describes negative
  contribution entries in the interactive editor; the TXT numeric format
  specifies digits only. Neither implies a modern missing cell is zero or
  that negative modern entries can be automatically netted.
- The original sick-leave and tax-exempt records contained distinctions the
  modern aggregate table may not expose. Do not add full and reduced sick
  pay or assume the absent legal title is irrelevant.

`blockedYearProbe` now adds `legacyReportingChecks` for historical explicit
JENYI/JEL labels in unavailable years. The descriptor uses the documented
form intervals, not a claim that the record came from TBJAR96. It reports
matching/different/remuneration-only/base-only/no-positive-income shapes,
contribution and separate exempt-field presence and separate descriptive
calendar-span daily-ceiling comparisons for 1994–96 only. It returns an
unverified-interval status for cross-year/out-of-window rows, invalid-field
status for malformed/negative amounts, and never derives a rate. Where
legacy remuneration/exempt fields and a base are both positive, the old
combined `earningsDailyAggregateWithinLimit` becomes null rather than
adding potentially redundant fields. Separate comparisons do not prove
cap eligibility or payment dates; they omit separate exempt amounts.

No change to the actual calculation, `reportedBaseBaseline`, `jenyiBaseline`,
conditional scenarios, default probe, official export or public release
gates. Existing simplified JEL-base assumptions remain assumptions, not
newly verified field mappings. Tests in `pdf-probe-details.test.mjs` cover
both labels, equal and differing fields, early ceilings, zero/negative
contributions, exemption presence, transition boundaries, post-1996 exclusion,
privacy and unchanged review input. No independent authority result.

## Phase 213 — Original 8892 record semantics

Original ONYF `reporting/8892-felhasznaloi.pdf`, SHA256 verified against the
private catalogue; PDF pp. 7–10, 13–16, with record tables pp. 13–14 visually
checked. §§2.3.1, 2.4.1, 2.5.1 and 3.1.6–12 document retrospective reporting
for 1988-01-01–1992-02-29, not all of calendar 1992. This manual is technical
source evidence, not a new tax or contribution enactment.

| Record | Original field semantics |
| --- | --- |
| 44 | Relationship serial and separate application-quality code |
| 45 | Reference year, start/end, wages received that year, taxable bonus, tax-exempt bonus, profit distribution received that year, accepted ten-hour workday units |
| 46 / 47 | Mandate (code 41): amount received in the reference year and at least one separate dated interval; split across calendar years |
| 48 | Paid sick-leave dates and average earnings; only 1992, limited relationship codes |
| 49 / 50 | Absence dates and reason, or absence day count and reason, depending on employer records |
| 51 | Relationship-level textual remarks |

Record 45 has no distinct contribution-base, paid pension-contribution or
separate tax-exempt regular-wage field. Its distribution field does not
separately mark the tax treatment of the distribution. This supports the
existence of distinct wage, bonus and profit-distribution source amounts
but cannot verify modern PDF column mapping, historical pension eligibility
or actual tax treatment of every distribution. The assumptions and narrow
cutoffs in EXEMPT-BONUSES and PROFIT-SHARING remain unchanged. No rate or
ceiling can be reconstructed from this record layout; JEL and later JENYI
have different fields (phase 212). In particular, do not treat all early
positive contribution cells as additional earnings or missing contributions
as zero. The manual's codes 10, 52 and 54 are limited to Jan–Jun 1989.

Codes 11 and 12 require accepted ten-hour workday units; code 12 is a
working family member, not the member. Cooperative absence reason codes
33, 66, 81–83 are conditional on no credited workday. Calendar membership,
credited units, absence counts, service and divisor are not interchangeable.
The original absence records may only supply day counts, not dates. Code
41 has a separate annual amount record, not an amount for each linked
interval; do not duplicate or proportionally allocate that amount from
modern interval rows without a verified mapping. The existence of code 99
also explains a possible payment-only relationship without insured days
(see MISSING-EARNINGS phase 213).

No new source mapping, legal formula, deduction schedule, automatic or
conditional calculation, independent validation or release-gate change.
