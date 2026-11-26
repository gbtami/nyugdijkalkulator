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
  deliberately blocked pending verification of the pension annualisation
  convention for mixed payment periods.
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
