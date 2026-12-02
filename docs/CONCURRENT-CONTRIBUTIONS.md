# Concurrent insured relationships: contribution exemptions

Research 2026-11-26. ORD-07: D for identified payroll provisions, U for
pension-specific application. Scope of intended award engine: 2026 only.
No new executable pension deduction is authorised by this record.

## Three independent payroll mechanisms

1. Personal health contribution exemption in a further insured relationship.
2. Separate entrepreneur levy exemption (Flt, from 2005 until the levy ended).
3. Entrepreneur minimum-base exception: actual eligible income rather than a
   prescribed minimum. This is a base rule, not a zero contribution rate.

A shared contribution ceiling is a fourth, independent issue. A day-count
union, relationship label, or pension contribution amount does not establish
weekly working hours or which other contributions were legally applicable.

## Payroll chronology (not a pension rate table)

| Ordinary period, inclusive | Health exemption for qualifying further relationship | Evidence / limitations |
|---|---|---|
| 1988–1996 | Unknown in this audit | Do not infer absence or extend 1997 backwards. |
| 1997-01-01–1997-12-31 | Whole personal health component | Old T. amendments; January contribution-period transition; 4% standard component. |
| 1998-01-01–2005-12-31 | Whole personal health component | Tbj 32; amendments include severance-related coverage; full intervening effective-version audit still required. |
| 2006-01-01–2006-08-31 | No 36-hour personal health exemption | Tbj 32 repealed; all relationships subject to health contribution in ordinary case. Other exemptions not excluded by this finding. |
| 2006-09-01–2011-12-31 | Cash-benefit health component only | Tbj 31(3); 2% at September 2006 introduction; later rates and precise eligibility wording require separate audit. |
| 2012-01-01 onward | No former Tbj 31(3) exemption | December 2011 transitional payments through January 10, 2012 must be treated separately in payroll. |
| 2020-07-01 onward | Unified contribution regime | Minimum-base exception remains distinct; not a blanket exemption. |

Primary sources (retrieved 2026-11-26):

- [1996 LXXXVII](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00): amendments to old T. personal contributions, sole proprietors and company members; §27(5) first applies §§10–15 to January 1997 contributions. One relationship reaching 36 hours is the stated condition; pension contributions remain subject to combined ceiling. The daily ceiling in these provisions is 3,300 HUF. Do not assume its allocation from total earnings alone.
- [Original 1997 LXXX](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0), §§24, 27–32; [1997 CLIII §40](https://njt.jog.gov.hu/jogszabaly/1997-153-00-00) substitutes §32; [1998 LXVII §11](https://mkogy.jogtar.hu/jogszabaly?docid=99800067.TV) substitutes §32 again and addresses severance-related insurance time. Check the latter's commencement and intervening amendments before implementing exceptional cases.
- [2005 CXIX §202(2)(a), (5)](https://mkogy.jogtar.hu/jogszabaly?docid=A0500119.TV&pagenum=3): repeal of Tbj 32 and transitional contribution-period rules. Contemporary supporting evidence: [University of Pécs 2006 bulletin](https://epa.oszk.hu/05400/05452/00052/pdf/EPA05452_oh_2006_01-02.pdf) describes payment in all relationships regardless of 36 hours. Only indexed text inspected, not PDF image; primary repeal is controlling.
- [2006 LXI §§137, 148, 251(1)–(2)](https://njt.jog.gov.hu/jogszabaly/2006-61-00-00.0): split personal health contribution from September 1 (4% in-kind, 2% cash); §31(3) exempts only cash component in further relationship. §31(4) separately addresses entrepreneur bases and aggregation of working hours. Do not automatically apply that aggregation to every earlier version of the health exemption. Later wording explicitly addresses aggregation in §31(3); see [historical Tbj version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.44); exact effective boundary of wording change not established here.
- [2011 CLVI §216, repeal list, subsection (2) point 18](https://mkogy.jogtar.hu/jogszabaly?docid=a1100156.TV&pagenum=3): adds Tbj 65(2) and repeals 31(3). Ordinary January 2012 income uses new rules; qualifying December income received by January 10 and reportable for December uses old rules for payroll. Pension-specific treatment of the bridge is unresolved.
- [2004 CI, insertion of Flt 46/B](https://mkogy.jogtar.hu/jogszabaly?docid=a0400101.TV&pagenum=3) and [2005 XXVI §47](https://mkogy.jogtar.hu/jogszabaly?docid=a0500026.TV): separate entrepreneur levy exemption for concurrent 36-hour employment. Do not add this levy to a mandate or assume that the 2006 health exemption repeal also repealed the levy exemption. Full 2005–09 effective chain and pension treatment remain to audit.
- [2019 CXXII](https://net.jogtar.hu/jogszabaly?docid=a1900122.tv): unified insurance contribution and concurrent entrepreneur base rules. Review historical effective versions before implementing base calculations.

## Pension-specific interpretation: unresolved

[Tny 22(6)(a)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV),
2026-09-27 effective consolidated version, specifies computed deductions
using rates in force at payment. [MÁK methodology](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
explains the statutory contribution and tax reduction stages. Neither source
as inspected supplies a worked example distinguishing a 36-hour exempt
secondary income from a standard income. The payroll exemption is established
in principle; its carryover to notional pension deductions is not. Nor is the
opposite (always applying full standard rates) established by these sources.
The existing standard regime confirmations continue to exclude these cases.

Illustrative discrimination case, not an official result: 2004 secondary
insured mandate, 100,000 HUF eligible common base, below shared ceiling,
qualifying 36-hour primary employment. Standard rate 8.5% pension + 4% health
produces 87,500 HUF before notional PIT. Payroll-exemption interpretation
produces 91,500 HUF. The 4,000 HUF difference is before annual tax and
valorisation, not a pension amount. Do not encode either as the expected
pension answer absent additional evidence.

## Implementation and validation plan

- Seek an anonymised official worked calculation, written MÁK methodology or
  expert interpretation explicitly addressing Tny 22(6) and Tbj 32/31(3).
  The ordinary MÁK calculator's annual gross/day input cannot by itself
  distinguish two otherwise identical records with different weekly hours.
- Model eligible gross separately from actual payroll bases and deductions,
  then pension-specific deduction components. Preserve payment date and
  earning/insurance period separately. Do not use an arbitrary rate override.
- Permit multiple slices of one relationship if its regime changes; reject
  duplicate earnings and unresolved cap allocations. Aggregate reduced
  taxable regular earnings before the single annual tax calculation.
- Test 35 versus 36 hours, missing hours, additional employment/mandate/
  entrepreneur, full vs partial overlap, combined hours only where supported,
  2005-12-31/2006-01-01, 2006-08-31/09-01, 2011-12-31/2012-01-01,
  January 10/11 bridge including wrong earning month, and separate levy/base
  rules. Test that PDFs without adequate evidence cannot confirm the regime.

No independent pension calculation located; no new numerical regression
expectations or user-facing regime choices. Baseline 465 tests and build
passed; documentation-only patch. Release gates unchanged.

## Phase 108 — conditional 1998 wage, mandate and GYES scenario

Research 2026-11-27, 1998 income only, 2026 award development only (ORD-34).
[Original Tbj, 1997 LXXX](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
§§5(1)(g), 24(2)–(4), 26(1), 31(1)–(3) and 32 distinguish insured mandate
eligibility, annual contribution ceiling, non-earning periods, shared ceilings,
refunds and possible health-contribution exemption. The original §31 explicitly
uses a combined calendar-year ceiling (with proportional insurance duration
where applicable), not a hard cap on an individual day's payment. The original
§24(3) excludes non-earning periods including GYES. [1997 CXLVI §47](https://njt.jog.gov.hu/jogszabaly/1997-146-00-00)
sets 1998 daily 4,290 HUF / full-year 1,565,850 HUF. Confirmed in [MÁK ceiling annex](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/1.--sz.-melleklet---jarulekfizetesi-felsohatar)
and [earnings guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez), p. 1, page images inspected.
Original legislation and 1997 CLIII §§57,60 inspected; not a complete 1998
amendment/exception audit. Tny §22(1)(b),(2),(6),(10), §39 and §43 govern the
2026 award treatment, conditional-benefit exclusion and separate service.
See FAV-06/07, ORD-07/14/15. Neither an annual reported base nor a positive paid
pension contribution proves insurance or final cap settlement; later refund,
private pension membership, payment date, contribution allocation, working
hours and detailed netting remain unresolved. The simplified MÁK method is not
proof of the actual payroll cap, especially for GYES and concurrent income.

`mixed1998Scenario` is an explicit opt-in synthetic development scenario, not
an automatic preparation rule. Require exactly one fully recognised full-year
employee insurance row and four unambiguous in-year earnings rows: two exact
GYES categories on opposite sides of one ordinary wage interval, which together
partition the year without gaps/overlap, and one mandate wholly inside the wage
interval. Require positive reported wage, mandate and benefit bases in their
respective columns, positive reported pension contributions, no extra amounts,
absences, competing relationship, layout or service issues. Assume the mandate
base is eligible regular earnings despite the missing separate service record;
assume both paid bases are regular taxable income, all wage days are cap days,
GYES is excluded from earnings and cap/divisor days and no proportional service
reduction applies in this year. Apply min(wage + mandate, 4290 × wage days) once
at the preparation layer, explicitly tracing any hypothetical reduction; no
allocation to sources, no per-mandate-day clip, no benefit days added to the
ceiling and no double cap in the engine. This is a hypothetical simplified
aggregate cap, not verified historical eligible gross; actual cap treatment
could differ. All 365 recognised days remain, no extra mandate days. The source
records remain unchanged. No detailed estimate, no automatic bypass, no public
release-gate change. The probe exposes availability and combined-within-limit
booleans, not amounts. Synthetic tests include cap boundaries, conflicts and
all three independent scenario selections. Authentic/official amount validation
and favourable included GYES netting are outstanding.

## Phase 114 — standard mandate deduction in the confirmed 1998 scenario (ORD-36)

For the 2026 award development comparison only, reuse the existing standard insured mandate rate (ORD-07): payment dates 1998-01-01–1998-12-31 inclusive, 7% pension and 3% health contributions under [original 1997 LXXX §§19(2)(a),(3),24(1),31](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0); §57(1) establishes commencement. [1995 CXXIV §13](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV) limits the 1.5% employee levy in Flt §41 to employment remuneration. [1997 CLIII §§40,57(1)](https://njt.jog.gov.hu/jogszabaly/1997-153-00-00) replaces Tbj §32 from 1998-01-01: where work in one insured relationship reaches 36 hours/week, the other relationship's contribution-base income is exempt from the insured person's health contribution. [1998 LXVII §22(1)](https://mkogy.jogtar.hu/jogszabaly?docid=99800067.TV) makes its subsequent amendments effective from 1999-01-01; do not project them backwards. Rechecked 2026-11-27. The intermediate historical consolidated versions were not retrievable; complete amendment and exception audit remains open.

For standard non-private-fund insured income on a common eligible base, the 1998 mandate has 10% personal deductions without the exemption, or 7% with it. The PDF does not establish weekly hours, payment dates, applicable exemption, final cap settlement or separate mandate insurance; positive pension contribution is not evidence of health contribution. Under the existing explicitly selected conditional scenario, assume standard 10% (do not assume the more favourable 7%); disclose the unknown hours and alternative rate, not a finding of actual liability. No payroll reconstruction or extra question. Tny §22(6)(a–b) ([2026 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)) requires historical payment-date contribution deductions followed by notional PIT. The existing annual credit convention, including the pension-linked credit, is unchanged; category-specific validation remains outstanding.

`prepareDetailedPlan` adds `assumedMandateBase` with `assumedMandatePeriod: '1998-standard'` only when the previously confirmed ORD-34 combined cap has excluded nothing and the separately reported positive wage and mandate amounts sum exactly to the eligible regular amount. At the exact cap this is still possible; one forint of clipping disables the refinement and leaves an explicit baseline fallback (no invented cap allocation). The netting engine accepts this marker only in 1998 with `capAlreadyApplied: true`, positive proper integer subset, eligible total within ceiling, no bonus/exempt income, no distinct cap days, no reviewed components, no entrepreneur assumption or synthetic supplement. Use the existing 10% rate table for the mandate subset, 11.5% for remaining wages; aggregate contribution-reduced income before the existing annual notional PIT, credit, valorisation and final stages. The 7% alternative is research only, not a selectable rule. Do not change simplified inputs/export, eligible gross, cap, divisor, service, GYES exclusion or confirmation requirements. No new reviewed regime or release approval.

Independent fictional regression based on the existing synthetic example: 300,000 HUF wages plus 80,000 HUF mandate over 153 wage days; combined eligible gross 380,000 HUF, hypothetical cap 656,370 HUF. After contributions: 336,300 HUF baseline versus 337,500 HUF detailed. Annual net 265,689 versus 266,442 HUF; valorised 2,902,652 versus 2,910,879 HUF using factor 10.925. Tests compare existing reviewed-component arithmetic (not independent official validation), exact cap and one-forint clipping, invalid marker/year/amount/components, baseline isolation, combined conditional refinements and identical private MÁK export. D evidence; actual exemption, private-fund status, historical payment and insurance eligibility, exact settlement and independent pension calculation remain unresolved.

## Phase 132 — standard concurrent wage and mandate assumption (ORD-41)

2026 award development only; ordinary payment years 2011-01-01–2011-12-31
and 2012-01-01–2012-12-31. Reuse ORD-05/07/14/36/40 and the existing full-year
standard insured-mandate windows; no new rate or verified regime. Historical
[old Tbj effective 2011-03-12](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.49)
§§5(1)(g),18(5),19(2)(3)(7),24,25/A(a),31(2)–(3) and
[effective 2012-11-30](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.64)
§§5(1)(g),19,24,25/A(a),31(2),65(2) rechecked. The labour-market levy exemption
for insured mandates is distinct from the 36-hour health contribution rule.
In 2011, standard personal rates are 17.5% wages (10 + 4 + 2 + 1.5)
and 16% mandate (10 + 4 + 2); the §31(3) payroll exemption would remove
2 percentage points of cash-benefit health contribution from a qualifying
secondary mandate. Do not infer working hours or assume the resulting 14%
rate for pension netting. [2011 CLVI §§216,218(2) point 18](https://mkogy.jogtar.hu/jogszabaly?docid=a1100156.TV&pagenum=3)
introduces Tbj §65(2) and repeals §31(3). Standard 2012 rates are 18.5% wages
(10 + 4 + 3 + 1.5) and 17% mandate (10 + 4 + 3); December 2011 income
acquired by January 10, 2012 and reportable for December retains old payroll
rules. No inference about this transition from a PDF's insurance dates.
Tny §22(6) and Vhr §15 govern pension-specific deductions followed by annual
notional tax. Application of the historical payroll exemption and transition
to pension-specific deductions, full amendment/exception chain and independent
worked pension examples remain unresolved.

`prepareDetailedPlan` uses only an already accepted `concurrent-baseline`
with positive wage and mandate amounts, no other nonemployee base, complete
matched paid periods, positive overlap, no excluded days and unique insured
and divisor days equal to the existing shared cap days. Combined reported
regular gross must be unchanged and at or below the cap. The new
`assumedMandatePeriod: '2011-2012-concurrent-standard'` requires a positive
proper mandate subset, an already applied cap, no separate cap days, no
bonus/exempt/synthetic/reviewed income or conflicting assumption. Deduct the
existing standard rate on each annual category aggregate and round once per
category; then combine for the single annual PIT (including the existing
2011/12 supplement), credit and valorisation. The UI discloses the 2011
unknown-hours exemption and 2012 payment transition. Actual payment dates,
common eligible bases, cap settlement, exemptions and amount-specific service
remain assumptions, not facts established by the registry. No cap allocation,
new concurrent eligibility, company-member/mandate or additional mixed
categories, same-family overlap, missing pay or unpaid-period support. No
change to simplified preparation or export, service, coverage, benefit
selection or release gates.

Synthetic example: 3,600,000 HUF wages plus 2,400,000 HUF mandate; full-year
unique days (365 in 2011, 366 in 2012) including 183 overlapping days. Standard
contribution-reduced earnings 4,986,000 HUF in 2011 and 4,926,000 HUF in 2012,
36,000 HUF above the baseline in each case, before annual tax. Tests cover
both years, repeated disjoint financial rows and reversed source order,
partial-year cap, exact cap and one-forint excess, inconsistent trace,
unsupported marker and company-member mixture, baseline and MÁK export
isolation, and internal arithmetic equivalence to reviewed-component netting.
This comparison is not independent legal/numerical validation; intermediate
rounding remains provisional. Evidence D; no public release approval.

## Phase 133 — standard concurrent wage and mandate, 1997–2004 (ORD-42)

2026 award development only. Extend ORD-41 to the already documented
standard full-calendar-year payment windows 1997–2004 (inclusive); reuse
ORD-05/07/14/36/39 and the rate table and amendment chain in
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), reviewed standard
entrepreneur and insured mandate, 1997–2004. No new contribution rate or
verified regime. Rechecked 2026-11-27: [1996 LXXXVII](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00)
concurrent insurance amendments and §27(5) (first apply relevant provisions
for January 1997 contributions); [original Tbj §§24,31,32](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
and [1998 LXVII §11](https://mkogy.jogtar.hu/jogszabaly?docid=99800067.TV)
confirm the historical 36-hour payroll health exemption in principle. The
full intervening effective-version, old-law payment and exception audit is
not complete. Application of payroll exemptions to Tny §22(6) pension
netting remains unresolved. Do not infer hours from source dates or labels.

| Payment year | Standard wage | Standard insured mandate | Illustrative mandate payroll rate if whole health component exempt |
|---|---:|---:|---:|
| 1997 | 11.5% | 10% | 6% |
| 1998 | 11.5% | 10% | 7% |
| 1999–2002 | 12.5% | 11% | 8% |
| 2003 | 12.5% | 11.5% | 8.5% |
| 2004 | 13.5% | 12.5% | 8.5% |

Only the standard rates enter the estimate. The last column is explanatory,
not a pension rate option or an exemption calculation. The UI discloses
unknown hours, exemption interpretation and the 1997 contribution-period
transition. Apply the existing ORD-41 checks to accepted concurrent-baseline
years, with a separate `1997-2004-concurrent-standard` marker; no expansion
of the independently reviewed regime contract. Reuse unchanged separately
reported wage and mandate amounts, shared ceiling and unique paid days.
Round each annual category aggregate once and combine for one annual PIT
and valorisation. The 1998 conditional benefit path retains its own marker.
No change to the simplified path, export, service, coverage, benefit grouping
or release gates. No company-member mixtures, missing pay, cap allocation,
additional special regimes or 2005–2010 extension. Common bases, payment
dates, exemptions, cap settlement, amount-specific service, intermediate
rounding and independent legal/numerical validation remain open.

Synthetic tests: 400,000 HUF annual wage plus 400,000 HUF overlapping mandate
in each of the eight years, annual contribution arithmetic, annual tax and
valorisation agreement with the existing standard-component engine (not an
independent oracle), unchanged simplified/export/service, exact cap and
one-forint excess, incomplete and inconsistent traces, company-member
mixture, and invalid engine markers. Evidence D; no public release approval.

## Phase 135 — standard concurrent wage and mandate, 2005–2009 (ORD-44)

2026 award development only. Extend ORD-41/42 using the existing ORD-43
standard full-calendar-year mandate payment windows (each January 1 through
December 31 inclusive). No new rate, entitlement or independently verified
regime. Historical component sources and Flt exclusions are documented in
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 134.

| Payment year | Standard wage | Standard insured mandate |
|---|---:|---:|
| 2005 | 13.5% | 12.5% |
| 2006 | 14.2% | 13.1% |
| 2007–2009 | 17% | 15.5% |

Rechecked 2026-11-27: [2005 CXIX §202](https://njt.jog.gov.hu/jogszabaly/2005-119-00-00)
repeals Tbj §32 for 2006; [2006 LXI §§137,148,251](https://njt.jog.gov.hu/jogszabaly/2006-61-00-00.0)
reintroduces a qualifying 36-hour exemption for the cash-benefit health
component from September 1. In 2005 the exemption concerned the full
personal health component; in January–August 2006 the former exemption
was absent; in September 2006–2009 the cash component exemption applies
in principle. The UI discloses these distinctions without calculating a
payroll exemption or inferring weekly hours. In 2006 the standard pension
calculation uses the annual statutory 4.6% health deduction in Tny §22(7),
not a time-weighted actual payroll deduction. Its interaction with historical
exemptions remains unresolved. The 1.1% employee levy stays on wages only
under ORD-43's conditional category-specific interpretation. The July 2009
entrepreneur levy change does not split the standard mandate rate.

Use a new `2005-2009-concurrent-standard` marker with the ORD-41 checks:
complete separately reported wage and mandate bases, unchanged common
ceiling, unique paid days, no unpaid periods or clipping. Aggregate each
category before rounding, then calculate one annual notional PIT and
valorisation. No change to simplified inputs/export, service, coverage,
benefit exclusions or release gates. Company-member mixtures and the
2010 transition remain on the existing fallback. Actual payment dates,
common eligible bases, cap settlement, exemptions, amount-specific service,
intermediate rounding and independent legal/numerical validation remain open.

Synthetic tests: five full-year cases, exact ceiling and one-forint excess,
invalid markers, incomplete and inconsistent trace, company-member mixture,
2010 fallback, source intervals on either side of and spanning the 2006
and 2009 payroll transitions. Compare annual arithmetic and reviewed-component
netting, unchanged simplified calculation/export and service. Internal engine
agreement is not independent validation. Evidence D; no public release approval.

## Phase 138 — disjoint historical wage and mandate (ORD-47)

2026 award preview, standard payment years 1997–2009 and 2011–2012.
No new rate, exemption or effective date: reuse the primary-law chains
and standard common-base assumptions in phases 132, 133 and 135 (ORD-41,
42, 44), and ORD-43's 2005–2009 mandate rates. In particular Tny §22(6)–(7),
Vhr §§15–16 and historical Tbj §§19, 24–25/A, 31–32 are applied as documented
there. The 2006 annual 4.6% pension-specific health deduction still applies.

The previously blocked mixed wage/mandate preparation now shares the
ordinary source matching and divisor union of the concurrent preparer, but
requires zero overlapping insured days, exactly these two categories, complete
positive separate financial bases, no absence/bonus/exempt amounts and no
unresolved issues except the existing ordinary coverage flags. An interval
outside insurance may be a gap; a missing record within insurance is not.
The sum must fit the daily aggregate pension ceiling; no clipping or
allocation. Retain the existing conservative annual review rejection of
wage-only mixed-ceiling flags and partial-document years. The simplified
mode uses the employee rate on the combined base; previously prepared
scenarios are unaffected. The MÁK export uses only this simplified input.

The distinct `sequential-wage-mandate-baseline` and
`1997-2012-sequential-standard` markers identify the assumed detailed
scenario. Separate rate reduction by category (aggregate before rounding),
then one annual notional PIT and valorisation. Nonoverlapping reported
periods avoid an observed concurrent-employment exemption question; payment
dates, other employment, actual common bases and exemption eligibility are
not established. The 1997/2012 early-year transitions remain disclosed;
2010 stays blocked for this new path. Amount-specific service for mixed
sequential occupations is not yet resolved: explicitly retain all recognised
days for the affected year in both estimates. No new service rule, no
benefit change, no change to independent review or release gates.

Synthetic tests cover each of the 15 years, reviewed-component arithmetic
comparison, reversed/split rows, 2006 transition, gaps, exact cap and excess,
missing/invalid amounts and unsupported 2010. Independent legal/numerical
validation, cap settlement, rounding and the proportional-service fallback
remain open. Evidence D, not public release approval.

## Phase 241 — composed ordinary employment and mandate, 2013–2019

2026 award preview only. Reuse the documented standard mandate regime in
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) (old Tbj §§19, 25/A,
Tny §22(6), Vhr §15): standard 17% mandate deduction, 18.5% employee
deduction, no ordinary ceiling in 2013–2019. This migration adds no verified
rate or legal exception. Assume eligible, distinct reported mandate bases,
standard deductions on the same base and payment in the reported income year;
actual insurance thresholds, payment dates and exemptions are not established.
A positive reported contribution is corroboration, not proof of eligibility.

Compose disjoint ordinary employment components with exact or unambiguously
owned absences and bonuses. Mandate intervals must be wholly within ordinary
paid coverage, with no overlapping mandate envelopes or ambiguous absence
ownership. Do not infer extra days from contractual earnings, or use mandate
money to establish ordinary full amount-specific service. The monetary ledger
accounts for each source cell; detailed netting separates mandate base before
one annual notional PIT. Simplified mode retains standard employee netting.
Record-scoped `composed-mandate-eligibility` acceptance is required. Historical
capped and modern unified regimes, independently recognised mandate days and
mixed special regimes remain for later migration. Legacy adapters retained.
Synthetic end-to-end tests across every supported year, ordering, unsupported
boundaries and missing evidence. Evidence D; independent validation and public
release remain outstanding.

## Phase 242 — modern composed ordinary employment and mandate, 2020–2026

For the 2026 award preview, extend phase 241 to ordinary (not separately
registered long-term) mandates with all periods inside ordinary paid coverage.
Rechecked 2026-11-30: [old Tbj §§19(2)–(3),25/A(a), 2020 text](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.100)
standard insured mandate 10% pension + 7% health, no 1.5% labour-market levy;
[new Tbj §§6(1)(f),25(1),27(2),99–100,104(7)](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.6)
standard unified 18.5% from July 2020; ordinary employment floor difference
waived July–August. The 30% threshold under §6(1)(f) concerns insurance
eligibility, not a mandatory uplift of ordinary mandate remuneration.
[2026-01-01 Tbj §§4,6(1)(f),(l),27(2)–(3)](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.37)
introduces the separately registered long-term category with a floor. See
SRV-25 in [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md); generic exact mandate
label is assumed ordinary, explicit long-term or other-work category is not
supported. No registration inferred from length or income.

Reuse existing standard rate references, including the explicitly assumed
2020 H1 rate, Tny §22(6) and Vhr §15 annual netting. In 2020 require each
mandate earnings envelope entirely within one side of July 1; keep each
cell once and aggregate only the pre-July subset for the detailed 17%
deduction (`2020-H1-composed-standard`, supports ordinary bonuses). The
remaining regular and bonus amounts use standard employee netting, including
all July–December mandate earnings. Source periods do not establish actual
payment dates or transitional attribution; `composed-mandate-2020-timing`
requires separate scoped acceptance for both halves. Reject a crossing row
rather than allocate its base; pandemic relief and other exceptions remain
outside the assumption. 2021–2026 standard rates coincide, so detailed plan
retains the simplified annual netting, not a separately rounded mandate base.

Apply ordinary floor checks only to the independently reconciled ordinary
employment components. A below-floor or reduced-service ordinary component
is not cured by mandate earnings. Preserve `composed-mandate-ordinary-floor`
scoped acceptance for multi-month no-uplift assumptions; checked single-month
floors need no additional floor token. Retain `composed-mandate-eligibility`
for the distinct base, standard regime, insurance and payment-year
assumptions. No independent mandate days, overlapping mandate envelopes,
benefits, unidentified absences, ceiling migration or service changes.
Existing adapters retained. Synthetic end-to-end histories in every year,
June 30/July 1 boundary and crossing rejection, separately required tokens,
low ordinary pay, long-term exclusion, UI and annual contribution arithmetic.
Evidence D, no new independent official amount or release approval.

## Phase 243 — historical composed ordinary employment and mandate, 1997–2012

2026 award preview only; reuse ORD-41/42/44 and the existing standard mandate
payment windows in ORDINARY-INSURED-INCOME (1997–2012 inclusive, except
January 1–10, 2010). No new verified rate or exemption. Rechecked
[1996 LXXXVII §§10–15,27(5)](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00),
[original old Tbj §§24,31,32](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0),
[historical Tbj §31(3)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.55)
and [2009 LXXVII §223(2)](https://njt.jog.gov.hu/jogszabaly/2009-77-00-00.0).
See the payroll chronology above for the 2006 and 2012 transitions and
unresolved pension-specific application under Tny §22(6). The standard
pension deduction (including statutory annual rate conventions) is assumed;
actual weekly hours, exemption applicability, payment dates, common bases,
private-fund and other exceptions remain unverified. In 2010 require mandate
source envelopes starting January 11 or later; dates do not prove payments.

Defer individual ordinary ceiling checks and aggregate all regular and bonus
cells plus separately reported mandate bases. All mandate envelopes must
lie within ordinary paid coverage, with no overlapping mandate envelopes
or ambiguous absence intersection. Use ordinaryDailyCeiling once on the
combined gross and reconciled nonoverlapping ordinary contribution days;
no extra cap/divisor/service days from mandate income. Require positive
reported pension contribution on each wage and mandate row (corroboration,
not proof). Reject above-cap amounts, unresolved ordinary proportional
service, other categories and unidentified or overlapping absences. Preserve
ordinary bonus and recognised service. No clipping or inferred cap settlement.

Require record-scoped `composed-mandate-eligibility`,
`composed-mandate-historical-ceiling` and `composed-mandate-historical-standard`
independently. The last two document legal/settlement uncertainty separately
from source eligibility. Simplified mode retains employee deductions;
detailed mode uses the existing historical standard mandate rates on the
aggregate separate mandate subset via `1997-2012-composed-standard`.
Engine checks capAlreadyApplied, explicit capDays equal to ordinary divisor
for this particular composition, proper positive mandate subset, combined
ceiling and no other special markers. Annual bonus deduction, tax credit,
notional PIT and valorisation unchanged. Old adapters retained. Explicit
assumptions are development controls, not applicant attestations.

Synthetic tests across all sixteen years, independent scope rejection,
cap equality/excess, January 2010 boundary, ordering, count-only absence
ownership, ledger, UI and engine guards. No independent official result;
evidence D, release gates unchanged. Independently recognised mandate days,
pre-1997 income and additional special regimes remain unmigrated.

## Phase 244 — independently recognised ordinary mandate periods, 1997–2026

For the 2026 award preview, rechecked [Tny §39(1), September 2026 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
and [Vhr §56(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101).
The proportional rule reaches post-1996 insurance and compares eligible base
with the minimum for the relationship/year; a full month uses its monthly
minimum and a partial month uses thirtieths, with final days rounded upward.
Reuse SRV-13/23/24/25 and phase 241–243 standard-rate evidence, not new rates.
The 30% aggregate plausibility screen is not proof of monthly eligibility
or a statutory 1997 threshold; historical sector exceptions, full effective
amendment chains, payer/payment identity and exemptions remain unresolved.

Require one exact fully recognised mandate counterpart for each mandate
outside ordinary paid periods, all insurance envelopes disjoint, no unmatched
recognition, absence overlap or other special category. Positive reported
contribution corroborates but does not establish eligibility. Independent
periods contribute their recognised earning days to the divisor and, through
2012, the shared ordinary ceiling. Do not add them again to the authority's
service total. The amount-specific service uses `proportionalPeriodService`
with the reported contribution base, not pooled wages. One sub-minimum
independent component per year is supported; multiple full-reference
components can compose. Shared calendar months and multiple sub-minimum
components remain deferred because relationship identity, reference and
rounding aggregation are not established. Ordinary low-pay components and
crossing/overlapping periods retain earlier guards. January 2010 and July
2020 payment windows, and explicit long-term mandate exclusion, remain.

Require `composed-mandate-independent-service` scoped to the matched pairs
in addition to the prior eligibility, ceiling, standard-rate, timing and
floor assumptions where applicable. Both estimate modes subtract only the
calculated service deficit from amount service. The detailed netting engine
accepts the entire regular gross as mandate base for the explicit composed
regimes; legacy markers retain their previous restrictions. Annual tax is
unchanged. Existing automatically prepared isolated and sequential mandate
paths remain available, including if scoped confirmation is not accepted.
The review and coverage audit continue offering scenarios for blocked years;
this is not a replacement of all legacy paths. No public release change.
Synthetic histories for every year, both mandate-only and between jobs,
full and half minimum, unmatched/partial recognition, cap equality/excess,
ordering, multiple components, scope and UI. Evidence D; no independent
award validation or new verified historical rate.

## Phase 245 — independent primary-occupation mandates, March 1992–1996 (D)

2026 award prototype; conditional development comparison only. Rechecked
2026-11-30: [1992 IX §§19–21,49](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00)
sets standard personal healthcare (4%) and pension (6%) contributions from
1992-03-01, with T. §103/B and its transitional ceilings. [1993 VIII §§29,39](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
sets the daily 2,500 HUF annualised ceiling from 1993-03-01, removes
non-earning days, and exempts secondary relationships from both personal
contributions where another relationship reaches 36 hours/week. The
[45/1995 AB decision, II](https://njt.jog.gov.hu/jogszabaly/1995-45-30-75)
corroborates the 4% + 6% standard insured rate, distinct mandate insurance
threshold (then 60% of the January minimum wage), and special intellectual
property/performance exceptions. [1995 CXVIII §§11,27](https://njt.jog.gov.hu/jogszabaly/1995-118-00-00)
restates the standard rate effective 1996-01-01. The original
[1991 IV §§41,58](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0) and
[1995 CXXIV §13](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV)
restrict the employee levy to employment, not an ordinary independent
mandate. These are standard-rule checkpoints, not a complete amendment or
exception audit. Assume the reported pension base is the same eligible
health/PIT base, no special regime, and payment within the indicated window.
No inference of actual liability from the paid pension contribution.

Tny §22(1)(a) requires pre-1997 main-occupation earnings under the
1996-12-31 social insurance rules; §39(1) limits proportional amount-service
reduction to post-1996 periods ([2026-09-27 checkpoint](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)).
See PRIMARY-OCCUPATION phase 203 for the previously inspected end-of-1996
consolidation; direct retrieval failed on this recheck. Do not select among
concurrent occupations, infer hours or apply the post-1996 minimum-wage
ratio. A mandate must be exactly paired to a fully recognised insurance
record. Every ordinary interval must be independently matched, recognised,
and disjoint, with no absence, special hint, additional or ambiguous money,
or shared-month allocation. Treat recognised mandate days as earning days
only under the separate record-scoped acceptance. Additional annual
`composed-mandate-pre1997-primary` confirmation explicitly assumes that all
these disjoint occupations were the eligible primary occupations. The
recognised entitlement and amount-service days remain identical for them.

For 1992 mandate envelopes beginning on or after March 1 and 1993, reuse
`ordinaryTransitionComposition` (phase 235) with the existing monthly/daily
convention. Check each component individually and all components together;
require complete capped months and the conservative possible-gross bounds.
From 1994 through 1996 screen each gross and the combined amount against
2,500 HUF per contributing day; do not move cap headroom or clip sources.
The monetary ledger consumes each source cell once. Preserve ordinary wages,
bonuses, mandate gross and divisor days in the simplified estimate. In the
detailed plan `1992-1996-independent-standard` applies the explicit assumed
10% mandate deduction, using `pre1997StandardMandateWindow`, followed by the
existing annual notional PIT (including the existing provisional 1995 credit).
The marker is not a new manually reviewed regime. No change to legacy
adapters, public release, or independent validation status.

Still blocked: 1988–1991 and January–February 1992 mandate payment windows
(older contribution/base rules and exceptions require further audit),
concurrent pre-1997 occupations, unpaid intervals, shared-month allocation,
ambiguous payment identity and unproven report semantics. Tests exercise
mandate-only and disjoint wage careers in all five years, cap boundaries,
1992 and 1993 transitions, missing or partial insurance, source ordering,
separate scoped acceptance, unchanged service, and netting. No authentic
PDF or independent authority award for this shape was validated.

## Phase 246 — independent primary-occupation mandates, 1988–February 1992 (D)

2026 award prototype only. The pre-March 1992 standard personal deduction
is 10% pension contribution (not 4% health plus 6% pension). Sources checked
2026-11-30, reproductions of the promulgated texts and amendment notes:

- [56/1987 (XI. 6.) MT §§26,28,42(1),(8)](https://www.kodb.hu/jsz/1987_56_mt_rendelet_3336696)
  replaces R. §§226,232 from 1988-01-01: remuneration from insured primary
  occupation, standard 10%, with pensioner and other exceptions. The
  transition retains old rules for specified 1987 remuneration paid in 1988.
- [116/1988 (XII. 31.) MT §§52,54,97(1)](https://www.kodb.hu/jsz/1988_116_mt_rendelet_5626234)
  from 1989-01-01 restates the primary-occupation base and uncapped standard
  10%. [52/1988 MT](https://www.kodb.hu/jsz/1988_52_mt_rendelet_9670719)
  changes distinct categories rather than that standard rate.
- [147/1989 (XII. 27.) MT §§26,57(1)](https://njt.jog.gov.hu/jogszabaly/1989-147-20-65)
  from 1990-01-01 restates the main-occupation remuneration rule without
  replacing the standard §232 rate. [89/1990 (V. 1.) MT §§126(1),295,307,487](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
  from 1990-05-01 replaces the earlier regulation, explicitly recognises
  insured personal regular mandate service and restates the 10% rate.
  The [annotated consolidated regulation](https://www.kodb.hu/jsz/1990_89_mt_rendelet_4824856)
  note 415 identifies repeal of §307 in March 1992 without identifying an
  intervening replacement (secondary amendment evidence); the complete
  amendment history of §295 is not established by its current note.
- [1991 XCIII §3(2)](https://mkogy.jogtar.hu/jogszabaly?docid=99100093.TV)
  preserves the 1991-12-31 base and rate until the 1975 II amendment;
  [1992 IX §§19–21,49(1),(3)](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00)
  establishes the March 1 transition. The earlier special entrepreneur and
  company-member caps must not be transferred to ordinary independent mandates.
- [1991 IV §41(1)](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0)
  limits the employee levy to main employment; the distinct agreement under
  §41(2) is excluded from the standard scenario. The existing pension-specific
  employee netting rates remain 10.2% (1991), 11% (1992), not mandate rates.

These are standard-rate and base checkpoints, not a fully inspected dated
consolidation of every amendment. In particular NJT did not return 56/1987;
its text and 116/1988 were inspected in the commercial reproduction. No
promotion to V. Tny §§22(1)(a),39(1) and the phase 245 primary-occupation
and source assumptions remain applicable. Assume a fully recognised ordinary
non-pensioner mandate, an eligible taxable reported base (not reconstructed
fees), standard contributions, no special regime, payment within its dated
envelope, and no delayed prior-year remuneration. No eligibility inference
from contribution ratios, contract dates or labels alone.

Extend the phase 245 composed path to 1988–1991 and January–February 1992.
No general contribution ceiling for the supported early standard mandates.
The 1992 transition helper screens individually and jointly only the capped
March–December buckets; January–February gross stays uncapped. A purely
uncapped 1992 row still carries `capAlreadyApplied` to certify the transition
check, not to assert an actual ceiling. Reject a single mandate envelope
crossing March 1 rather than invent a payment allocation. Separate dated
mandates on both sides may compose with no transfer of cap headroom. Keep the
full recognised days, one annual PIT calculation, exact scoped primary,
service, eligibility and historical standard confirmations, plus the separate
ceiling confirmation only if a ceiling applies. Earlier years do not acquire
an artificial cap or a cap confirmation. Reject exempt wage components until
the mixed detailed path supports them. No reviewed regime allowlist expansion.

The detailed plan uses `1988-1996-independent-standard` for the assumed
10% mandate deduction, separately from the ordinary wage deduction. Tests
cover mandate-only and disjoint wage careers 1988–91, February 1992 alone or
with later wages, distinct uncapped/capped mandate records, one-forint cap
excess, crossing envelopes, competing occupations, missing contribution,
exempt wages, separate acceptance, full service, and netting. Independent
validation, authentic source semantics, complete promulgated amendment
chain and actual payment dates remain open. No public release gate change.

## Phase 247 — pre-1997 secondary mandates (D)

For the 2026 award prototype, [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md)
phase 247 adds a separately confirmed **exclusion**, not a concurrent
mandate netting rate: Tny §22(1)(a), Vhr §14(2), end-of-1996 R. §§93–95.
When an ordinary wage is assumed to be full-statutory-time primary income,
a wholly covered, separately reported secondary mandate is excluded.
Its paid contribution is not used as a deduction or evidence of exemption.
Existing historical contribution and cap rules apply only to included
components. Part-time primary supplementation and unresolved 36-hour
exemptions remain blocked. No new historical rate or verified source mapping.

## Phase 264 — historical mandate reporting-window ceiling audit

Research 2026-12-01; 2026 award development only. Separate the shared annual
pension contribution ceiling, a payer's relationship-duration payroll
calculation and the dates of an individual earnings report. A daily ceiling
reference is not itself a maximum fee or a verified cap on each PDF row.

Primary sources inspected:

- [1996 LXXXVII](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00), §12
  (replacement of old T. §103/B(2)–(5)), §27(5): January 1997 contribution
  period onward, annualised 3,300 HUF daily reference, exclusion of no-income
  days, cumulative pension contributions across concurrent relationships.
- [Original 1997 LXXX, 1998-01-01 text](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0),
  §24(2)–(4) distinguishes annual ceiling, start/end and no-income periods
  and refunds; §31(1)–(3) establishes combined annual liability for
  concurrent insured relationships, reduced for actual insurance duration
  if none lasts the full year, with declaration/evidence and refund rules.
- [2006 LXI](https://njt.jog.gov.hu/jogszabaly/2006-61-00-00.0), §148
  (Tbj §31 replacement), §251: September 2006 version distinguishes
  combined pension ceiling, proportional duration, declaration and refund.
- [Historical Tbj, 2010-11-03](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.45)
  §24(2)–(4), §31(1)–(2), and [2011-12-01 version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.55)
  retain annual and relationship-duration rules with combined liability.
- [195/1997 (XI.5.) Korm., 2010-12-23 text](https://njt.jog.gov.hu/jogszabaly/1997-195-20-22.36),
  §4/A addresses timing and post-termination payments; §7/A(1)–(3)
  specifies declaration, overpayment settlement, and which continuing or
  higher-paying employer settles the excess. Only days with contribution
  income enter the annual amount. §7/A is not present in the original
  decree; do not project its later settlement procedure backwards.

The original and later texts support the shared-cap hypothesis in ORD-34
and phases 243/257. They do **not** establish that each registry earnings
window equals the full duration of that payer's insured relationship, or
that a positive reported contribution proves the finally settled pension
base. Some intervening NJT versions (including .1, .2, .20, .25) could not
be reopened; this is not a complete amendment/effective-interval audit.
Nor does the audit settle whether the relationship-specific limit was
applied by each payer before reconciliation, especially for exact matched
independent periods, or the separately hypothesised 2004/2010 absence cases.
Do not use the combined annual check as proof of the absence of individual
payroll restrictions. Independent service, payer identity, refunds, and
pension-specific eligibility remain distinct. Evidence stays D/U.

### Executable boundary (no new statutory formula)

For already-supported 1997–2012 ordinary mandate rows, compare the reported
base with `dailyCeiling(year) * inclusiveSpan(row)` solely as a diagnostic.
When any such row exceeds this reference, both general composition paths
require the new `mandate-reporting-window-ceiling` assumption, scoped to
exactly the affected earnings references, in addition to the existing
annual cap, eligibility and other requirements. The local trace records
reported base and window reference; the Hungarian offer and accepted
assumption label explain that individual payroll settlement is not proven.
No extra days, clipping, payment allocation, changes to tax rates or new
supported years are introduced. This is a more explicit condition for an
existing development hypothesis, not a new independent legal validation.
No new user input fields; the private development UI confirms the disclosed
hypothesis with its other required scopes. No use of authentic input data.

Preserve all legacy per-window guards, including reduced 2010 windows, as
conservative restrictions until their remaining legacy-only cases are
migrated. Do not equate the old rejection with a legal finding, broaden
legacy year-only acceptance, or weaken the minimum-wage guard. The original
1998 90,000 HUF one-day reproduction, equality and one-forint boundaries,
1997/2006 cases, mixed-regime 2006–2012 and 2013 transition, omitted scope,
annual excess, UI and official export are covered by synthetic tests.
Independent legal validation and authentic field semantics remain pending;
no evidence promotion or release gate changes.

## Phase 307 — successive ordinary owner ceiling evidence (D/U unchanged)

Research 2026-12-01; 2026 award development only. Revisit Phase 264 for
successive, nonoverlapping ordinary insurance owners in capped EKHO histories.
The distinction is between an annual personal ceiling, a relationship's
payroll ceiling, and the calendar envelope of a reported earnings record.

Primary sources, sampled effective versions (not a complete amendment audit):

- [Tbj 2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.48),
  [2011-12-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.55),
  [2012-09-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.63),
  §§24(2)–(4),31(1)–(2): annual daily-reference ceiling, proportionate
  relationship duration, non-contributory day exclusions, and shared
  concurrent liability/declaration/refund. The heading and subsection (1)
  of §31 address concurrent insurance. Do not infer unrestricted transfers
  of unused cap between successive independent employers from subsection (2).
- [Tbj implementing decree, 2010-12-23 version](https://njt.jog.gov.hu/jogszabaly/1997-195-20-22.36),
  §§4/A(1)–(5),7/A(1)–(3): payment-year/period and post-termination timing,
  concurrent settlement and refund by the continuing or higher-paying
  employer. The refund procedure does not establish a general successive
  owner pooling rule. This is a sampled pre-2011 checkpoint; do not extend
  the procedure to every later payment without checking its effective text.
- [EKHO Act 2011-12-31 text](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.12)
  and [2012-01-01 text](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.13),
  §4(2): the reduced 11.1% rate applied to the excess under the shared-cap
  conditions and also to the part exceeding the relationship-specific
  insured-day reference at payment. This is an EKHO rate rule, not an
  independent proof of an ordinary salary row's final settled base.
- Budget Acts 2010 CLXIX §58(1) and 2011 CLXXXVIII §55(1) (as already
  recorded in EKHO phases 176–177): daily 21,000 and 21,700 HUF respectively.

Supporting contemporary sources: NAV [1108 instructions, p. 96](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2011%2F1108%2F1108#page=96)
 and [1208 instructions, p. 95](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2012%2F1208%2F1208#page=95).
Both page images inspected: confirm the annual and proportional payroll
ceiling and reduction for no-income days. The 2011 manual also notes the
prior-year January payment transition. Neither manual establishes the
modern registry's mapping of settled contribution bases nor a worked
successive-owner allocation. No independent official pension example found.

Award-date distinction: [Tny 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103),
§22(1)(b),(g) and (6) require the applicable historical pension-bearing
earnings and subsequent statutory netting; §96/B-related registry data
are not a new payroll reconstruction mechanism. In particular, the
annual netting calculation cannot establish a relationship's eligible
base merely by summing reported gross and applying a shared cap.

Interpretation: a daily reference is not a daily wage maximum, and a
shared annual cap is not a sufficient check of every eligible gross base.
Retain existing owner-window screens for now, but describe them as
conservative preparation restrictions, not a statutory cap on every PDF
row. No clipping, redistribution, invented payment dates or inversion of
paid contribution amounts. A genuinely corroborated eligible-base field
or a verified settlement example may justify a narrower future rule.
See EKHO and LEGACY-RETIREMENT Phase 307 for the five synthetic conflicts.

## Phase 324 — mixed 1998 compatibility inventory before retirement

Audit only: retain the Phase 108/114 conditional adapter and all legal evidence
classifications. `tests/pdf-estimate-mixed-1998-audit.test.mjs` and the immutable
`phase-324-mixed-1998-observations.json` fixture capture 358 labelled synthetic
observations of the Phase 323 code. These are software observations, not
independent award validation or unique authentic histories. The fixture records
annual proposals, automatic/legacy outcomes, source-scope validity, three
potential concurrent-component alternatives, and (where the career calculates)
annual netting, final pension, detailed decisions, historical GYES references
and the annual favourable upper-bound status. No tested proposal has a
replacement among those three components. Preserve the observed data rather
than regenerating it from the migrated implementation.

| Observation class | Count |
| --- | ---: |
| Supported annual proposal | 102 |
| Accepted malformed source references | 30 |
| Accepted contradictory cooperative subtype hints | 5 |
| No legacy proposal | 221 |
| Total | 358 |

One supported annual proposal coexists with a separately unresolved year,
leaving 101 supported complete careers. Close the 35 defective acceptances in
Phase 325; they are not compatibility requirements. The old adapter already
rejects absent, zero, negative, fractional or over-10^12 positive-required
money fields, including reported pension contributions. Explicit zero in an
otherwise absent optional monetary field remains admissible. A positive
ordinary insurance ten-hour-workday count is rejected by annual review; an
explicit zero does not prevent the original proposal. Do not infer a rate
from the reported contribution amounts or assert that the hypothetical shared
ceiling is the actual payroll settlement.

The original fictional case has one fully recognised employee insurance row
and four earnings rows. The two GYES rows contain 60,000 and 45,000 HUF of
excluded benefit base (120 + 92 days); wages 300,000 HUF (153 days); the
80,000 HUF mandate is wholly contained in wages (5 days). All 365 recognised
service days remain; use only 153 wage days once as divisor and ceiling days.
The 28 monetary cells need complete accounting: wage regular and mandate base
as eligible regular income before the shared cap; benefit bases as exclusions;
paid contributions as corroboration; absent/zero cells explicitly represented.
Use one separate aggregate reduction, not a fictional allocation to wage or
mandate, and do not subtract excluded benefit money twice. The sum of the
eligible annual regular amount and aggregate reduction must equal the two
pre-cap eligible bases. Require an exact issued scope covering the insurance
and all four earnings records. Retain the current implementation boundary
(1998, original supported geometry), not a newly inferred legal restriction.

Frozen checks for the original geometry: recognised and amount service both
7,670 career days; divisor 7,458 career days (153 in 1998); 656,370 HUF ceiling.
Each mode continues to exclude GYES, which is deferred for favourable research.

| Mandate base | Eligible gross | Cap reduction | Simplified annual net / final | Detailed annual net / final | Hypothetical included GYES annual net |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 80,000 | 380,000 | 0 | 265,689 / 285,105 | 266,442 / 285,120 | 390,268 |
| 356,370 | 656,370 | 0 | 415,574 / 288,045 | 418,768 / 288,110 | 558,892 |
| 356,371 | 656,370 | 1 | 415,574 / 288,045 | 415,574 / 288,045 | unavailable |
| 500,000 | 656,370 | 143,630 | 415,574 / 288,045 | 415,574 / 288,045 | unavailable |

The existing conditional detailed 10% mandate refinement applies at equality
but not after even one forint of clipping; no supported cap allocation is
known. The included historical GYES reference is likewise withheld after
clipping, and the favourable upper-bound gross becomes unknown. Unclipped
cases may also fail the independent GYES research constraints; do not make
availability unconditional. Neither research reference nor upper bound is a
selected pension. Preserve the explicit detailed fallback, deferred benefit
list, upper-bound unknown state, and the original tax/valorisation arithmetic.

The existing private MÁK export accepts the exact legacy year list and not the
old scoped-only acceptance (although that scope authorizes preparation).
Preserve the supported private simplified export with the new exact issued
scope, not a silent legacy year-to-scope conversion. Hypothetical coverage
and an unrelated reconciled 2019 concurrent-service interval are also tested.
No runtime or legal change; no new authentic or independent validation, and no
public release gate change. Historical payment dates, insurance eligibility,
weekly-hours exemption, actual cap settlement and favourable GYES eligibility
remain unresolved as in ORD-34/36 and FAV-09.

## Phase 325 — source-scoped mixed 1998 monetary accounting

`composedMixed1998Preparation` replaces the legacy acceptance route. It retains
all source geometry and local service guards, and requires one issued
`composed-mixed-1998-netting` scope containing the insurance row and four
financial rows. The shared ledger accounts for all 28 monetary cells, with
GYES bases explicitly excluded, reported contributions corroborating only,
and wage/mandate money eligible before clipping. Explicit zero and absent
cells remain distinct. The `excludedByCeiling` trace remains a separate
aggregate adjustment, never attributed to an individual source. No GYES
money is included in that adjustment. The original implementation boundary
is unchanged; this is not a general rule for every 1998 income combination.

The immutable Phase 324 matrix now verifies all 102 supported annual proposals
(101 complete careers), rejects all 30 malformed-reference and five
contradictory-subtype acceptances, and preserves all 221 prior non-proposals.
For every supported complete career, compare the frozen annual calculation,
conditional detailed decision, both pension results, deferred benefit years,
GYES research references and favourable upper-bound diagnostics. In particular,
clipping by even one forint continues to disable the 10% mandate refinement
and included GYES reference. Both service measures remain independently
reconciled. The UI and private coverage audit select the new scope; the
private simplified MÁK and comparison helpers require issued consent and
reject unused/duplicate confirmations. The year-only CLI cannot authorize
this migrated family; no automatic conversion is provided. No new legal
eligibility, actual cap allocation, independent observation or release gate
change. ORD-34/36 and FAV-09 uncertainties remain.
