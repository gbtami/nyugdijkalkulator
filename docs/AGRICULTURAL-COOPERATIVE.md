# Historical agricultural cooperative membership

## Phase 200 — Source evidence and guarded import

Do not confuse a historical mezőgazdasági (termelő)szövetkezeti tag with a
modern insured őstermelő, an employee, or an ordinary company member.

For new 2026 awards, [Vhr (168/1997 Korm.) §§17,40,43, version effective
2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101) (checked
2026-11-29; subsequent boundary not audited) establishes special treatment:

- §17(1) concerns pre-1993 cooperative earnings and excludes specified
  periods from the earnings divisor, including the §40(6) cases.
- §17(2) uses monthly earnings and a corresponding notional PIT period
  calculated with 30 days per month. Do not substitute the general annual
  netting formula or assume that recognised service days equal divisor days.
- §17(3) separately addresses earnings from other insured relationships
  during membership. Mixed ordinary/cooperative earnings cannot simply be
  merged into a general employee calculation.
- §40(4) defines historical ten-hour workday units through 1992-12-31;
  §§40(6)–(7),42–43 address qualifying membership and exclusions. §43 also
  covers certain paid-contribution periods and further divisor exclusions.
  The number of workday units is neither an ordinary calendar-day count
  nor a substitute for the authority's recognised service-time total.

Historical research checkpoints, not an audited executable schedule:
[89/1990 (V. 1.) MT rendelet §305](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
addresses historical cooperative pension earnings;
[48/1992 (III. 13.) Korm. rendelet §24](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
amends §99 of that regulation and identifies a post-1992-02-29 contribution
basis transition. Exact effective text, exceptions and transitional scope
need verification before implementing historical income treatment. Do not
apply historical award-date rules to a new 2026 award. The field's presence,
even after 1992, is not proof of the applicability of the historical workday
rule. The relationship between reported earnings, contribution bases,
credited units, excluded periods and notional tax remains unresolved.

### Implementation and evidence status

The layout adapter recognises the two explicit cooperative membership labels
and retains independent category evidence when a label is ambiguous or split
across pages. The optional `tenHourWorkdays` field is read separately from the
core insurance grid only when the exact semantic heading and enclosing vertical
borders are identified; printed zero, empty and unrecognised are distinct.
Probe output reports presence only, never the number of workday units.

`agricultural-cooperative-unresolved` prevents ordinary and divisor drafts,
both estimate modes, unsafe partial candidates and manual omission of the
unresolved component. Positive workday evidence independently triggers review,
not an automatic legal classification. No new income, deduction, service or
valorisation formula; no change to the statutory engine or release gates.
The authority's recognised service statement remains the service-time input.

Synthetic tests cover labels in both tables, split labels, optional cell
geometry, positive/zero/blank distinctions and fail-closed preparation.
Evidence is D for documented source recognition/guarding, U for unresolved
historical source semantics, netting and divisor treatment. Independent
authority calculation validation is pending. No authentic data in fixtures.

## Phase 201 — Historical reporting semantics and two date boundaries

Primary sources inspected 2026-11-29:

- [89/1990 MT original (.0)](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65.0),
  user-exported 70-page PDF, pp. 14 (§99) and 40 (§305), original text
  effective 1990-05-01 (see NJT-01 in the local archive for a separate export).
  §99 describes the then-applicable averaging/divisor and 30-day tax-period
  rules; §305(1)–(2) includes monetary and nonmonetary distributions and
  imputed earnings for credited workdays, using the cooperative's previous
  year's average distribution per workday. §305(3)–(5) contains exclusions,
  family-member and optional-contribution rules. The original does not prove
  the effective text for all of 1988–92; the intervening versions are not
  audited here. Do not reconstruct the imputed earnings from a national wage.
- [48/1992 (III. 13.) Korm.](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22),
  original 1992-03-13 text: §71(1) provides promulgation-day entry into force
  with application from 1992-03-01 and repeals §§304–314 of the old regulation.
  §24 changes §99(1)'s reference and adds §99(6): for post-February 1992
  personal work in an employment-like or enterprise-like cooperative
  relationship, the earnings basis is the amount on which pension contributions
  were paid. §40 relocates the credited-workday imputation rule to §291.
  §29 retains the ten-hour unit through 1992-12-31; §30 and §71(8) preserve
  certain paid-contribution leave periods through that date. §71(16)–(18)
  differentiates employment-like and enterprise-like insurance; §71(19)
  contains a specific historical deemed-income tax exclusion, not a blanket
  exemption for all cooperative earnings. §71(5) has a distinct award-date
  transition for §§96–97. Later amendments and modern award applicability
  of the historic tax exception require separate review.
- The same amendment's Annex IV, I.9, describes the annual aggregate of
  ten-hour workday units (worked **and** credited), including §151(5)–(6)
  equivalents. The field also applies to specified family members and workers
  under share-work or livestock-care agreements. A positive value therefore
  cannot identify membership or actual work dates on its own. Annex IV, I.10
  records some suspensions and absences but excludes several benefit periods
  from the absence column; missing absence entries do not establish that
  none occurred. Modern PDF field mapping to these original records remains
  to be verified; do not assume the annual workday count belongs to a single
  payment period or split it proportionately.
- For a new award under [Vhr .101](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
  (2026-07-01 version, subsequent boundary not audited), §40(9) recognises
  insured cooperative time from 1992-03-01, whereas §17(1)–(2) retains special
  averaging and tax-period rules for pre-1993 years. §17(2) caps the recognised
  calendar service days, divisor and coverage days at membership duration.
  §40(7) uses different qualifying workday thresholds for men and women;
  §42 covers a distinct subtype. Do not apply a threshold to an unidentified
  subtype or recalculate the authority's recognised service statement.
  [Tny §22(1)(a)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00) refers
  pre-1997 earnings selection to the 1996-12-31 rules: the original 1990 text
  and 1992 amendment alone are insufficient to complete that selection audit.

### Diagnostic, not calculation

The amount-free blocked-year probe adds `cooperativeSourcePeriods` to
explicit cooperative evidence rows (and insurance rows with positive workday
units). It reports the entire source interval's intersected coarse regimes:
`before-march-1992`, `march-december-1992`, `1993-onward`. A cross-boundary
row lists multiple regimes; no allocation of annual sums, days or tax is
implied. Ambiguous categories are preserved. No new raw dates, counts or
amounts are exported. Synthetic tests cover both boundary dates, multi-year
rows, positive workday evidence and separate ambiguous earnings evidence.
The existing calculation guards and all release gates remain unchanged.
Evidence D for the documented diagnostic, U for source-to-earnings mapping,
netting and divisor; independent authority validation remains outstanding.

Next audit: the 1996-12-31 consolidated 1975 II and R. text for §99 and the
applicable pension earnings definitions, including the scope of the historical
imputed-income exception. Then investigate a single unambiguous membership
row with recognised service and qualifying earnings, keeping the tax-period
and divisor inputs separate. Do not require the applicant to reconstruct
historical cooperative payroll or absence details.
