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

## Phase 202 — Reconstruction of R. §99 and award-date distinction

Primary texts inspected 2026-11-29:

- [106/1992 (VI. 26.) Korm. §§4,17(1)](https://njt.jog.gov.hu/jogszabaly/1992-106-20-22),
  effective 1992-07-01, inserts R. §99(2): paid sick leave days counted in
  the historical divisor, with earnings defined by old T. §44(1). It
  renumbers former §99(2)–(6) to (3)–(7); in particular the post-February
  1992 contribution-basis rule from 48/1992 §24 is now §99(7).
- [39/1993 (II. 27.) Korm. §§19,26,50(1)](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22),
  effective 1993-03-01, replaces R. §99(1) and (3), expressly confines
  special averaging to pre-1993 calendar years and the special income-tax
  period to 1988–92, adds GYES and unpaid sickness without sickness benefit
  to the specified exclusions, and refers to §151(6). Section 99(3) also
  cross-refers to the ordinary partial-period computation when §99(1)
  determines the divisor. Section 26 inserts R. §151(9), recognising insured
  membership from 1992-03-01. The 1993 enactment date is distinct from the
  earnings and service periods named by the provisions.
- The [annotated later consolidation](https://www.kodb.hu/jsz/1990_89_mt_rendelet_4824856),
  §99(1)–(7) and notes 205–211, corroborates the above amendment sequence,
  with no later §99 replacement indicated in these notes. It is not the
  requested authoritative 1996-12-31 snapshot; it also contains 1997 rules.
  Treat the reconstructed §99 as a research lead rather than a certified
  end-of-1996 earnings-selection schedule. Old T. §44 and R. §§93–97,
  151 and the contribution definitions still need checking in that snapshot.
- [48/1992 §71(19)](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
  expressly excludes notional PIT on specified statutory deemed earnings and
  income bases under the pre-March-1992 T. chapter X, independently of
  the historic award date. This is not a general exemption for actual
  cooperative distributions. Its continued relevance under new Tny §22
  and the mapping of individual PDF amounts to those categories remain open.
- [Vhr §§17,40(6)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101),
  version effective 2026-07-01: modern pre-1993 cooperative averaging refers
  to §40(6), including paid sick leave. Do not copy the historical R.
  §99(2) sick-leave divisor exception into the modern award calculation.
  [248/2003 (XII. 23.) Korm. §§6,25(1),(3)](https://njt.jog.gov.hu/jogszabaly/2003-248-20-22)
  replaces Vhr §17(2) for awards from 2004-01-01, with the cap on service,
  divisor and required coverage days by membership duration. The cap is
  not proof that all three day counts are equal.

### Exact snapshot request (resolved in phase 203 below)

The public NJT link for the historical consolidated 1975 II text was not
retrievable. The local catalogue records .46 for 1997-01-01–1997-01-24;
resolve 1996-12-31 using the authenticated local version index rather than
assuming that version .45 covers the date (suffixes need not be consecutive).
The NJT combined historical T./R. export is preferable to the original
89/1990 publication alone. Capture the displayed validity interval and
retain the PDF locally; do not commit it. The original 1993 and 1992
amendments above are independently available without the consolidated export.

No new runtime code or formula in this phase: the existing guarded import,
recognised-service input, both estimation blocks and release gates are
unchanged. Evidence remains D for the documented amendments and U for the
unverified source mapping, notional PIT and divisor preparation. Independent
validation is still pending. Do not assume annual ten-hour units can be
converted into earnings days or allocate an unidentified statutory deemed
amount across a transition.


## Phase 203 — Authoritative 1996-12-31 selection snapshot

[NJT-21, 1975 II with 89/1990 MT, version .45](https://njt.jog.gov.hu/jogszabaly/1975-2-00-00.45)
was supplied as an 89-page export on 2026-11-29. The separate NJT validity
capture confirms 1996-10-22–1996-12-31. See the local source catalogue and
checksums. This closes the missing snapshot identified in phase 202; it
is not an audit of every historical payment-date contribution rule.

- T. §44(1), p. 22: primary occupation earnings, contribution-liable earnings
  under the payment-date rules, and statutory deemed bases when contributions
  were payable on such bases. Its old sickness/unemployment substitutions,
  award-date valorisation and coverage provisions are not automatically modern
  rules. Tny §22 and applicable Vhr determine the new award.
- R. §§93–95, p. 23: primary/secondary occupation rules confirmed; see
  PRIMARY-OCCUPATION. Do not equate employment-like and enterprise-like
  cooperative work or assume all concurrent income is primary.
- R. §§96–97, pp. 23–24: historical deemed income, tax exemptions, annual
  and partial-year notional tax, separate taxable rewards and non-taxable
  contribution-liable earnings. These were rules for historical awards;
  compare against modern Vhr §§14–17 before implementing netting.
- R. §99(1)–(7), pp. 24–25: the phase 202 reconstruction is confirmed.
  Paragraph (4) includes eligible other insured earnings and their calendar
  days, (5) covers specified dual membership/joint specialist employment,
  (6) treats profit-dependent distributions as year-end distributions, and
  (7) selects pension-contribution-paid personal-work income after February
  1992 for employment-like or enterprise-like cooperative relationships.
  Neither the PDF label nor a positive generic contribution base proves the
  qualifying income or relationship subtype.
- R. §99(3) literally refers to R. §151(4), which in this snapshot defines
  ten-hour workday units, not the actual recognised-day formula. R. §151(7)
  provides the whole-year thresholds (150/100 units) and 30-day blocks
  (13/8 units), with a membership-duration cap for part-year membership;
  §151(9) recognises insured membership after 1992-02-29. T. §44(7) separately
  sets historical coverage rules. Do not silently repair the cross-reference
  or equate coverage, tax, divisor and service days. For modern awards Vhr
  §17(2) expressly refers to service time, with a separate cap on all three
  day counts; Vhr §40(7),(9) provides the service rules. R. §151, pp. 35–36.
- T. §§10(1)(b),103/A–B, pp. 1–2,56–59: by year-end 1996 a personally
  working cooperative member falls under the general insured category, with
  specified exceptions, base definitions and daily ceiling (2,500 HUF in
  T. §103/B(2)). This does not certify the basis or paid days of a modern
  legacy PDF row. R. §305 no longer appears as an operative provision in
  this consolidation; use the historical payment-date rules when needed.

Modern comparison: [Vhr .101 §§17,40,43](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
rechecked 2026-11-29. A restricted pre-1993 scenario would require separately
established eligible income, actual cooperative service within the year,
excluded days/crediting evidence, absence of ambiguous concurrent income,
and the correct modern tax period. A total service statement alone or a
positive workday count cannot supply those quantities. A later-year
cooperative scenario can be investigated independently of special pre-1993
averaging, but still needs verified income and relationship mapping.

D for snapshot provenance and rule text, U for PDF mapping and executable
cooperative earnings preparation. No calculation, runtime, independent
validation or release-gate change.

## Phase 204 — Post-1992 source-shape screen

The special modern Vhr §17 averaging period ends with 1992. The remaining
cooperative label is not a payroll regime. The verified 1996 year-end T.
§10(1)(b), §103/B and R. §99(7) cover personal work under employment-like or
enterprise-like relationships. The original [1997 LXXX §5(1)(b)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
likewise covers personal participation in employment or enterprise-like work;
§§19–24 describe the general insured contribution system, with exceptions.
Its general entry into force is 1998-01-01. The original is not an audited
schedule for subsequent years. [2019 CXXII §6(1)(b), version .42](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.42)
explicitly refers to the underlying personal-work relationship and lists
excluded cooperative categories. These are source-mapping checkpoints
(checked 2026-11-29), not proof of uniform rates or of an executable regime;
intervening amendments and payment-date application remain unaudited.

The local amount-free blocked-year probe now adds `cooperativeChecks`.
Pre-1993 years are kept separate. Later years require a single explicitly
classified insurance and earnings row, exact same-year intervals within
verified document coverage, full recognised calendar days, and no competing
special evidence, positive ten-hour units, or special earnings/absence
fields. Other rows receive descriptive rejection categories. For isolated
sources the probe distinguishes salary-only, base-only, matching/different
columns and no positive income. It reports positive regular earnings and
paid-contribution presence and checks the salary and base independently
against the existing daily aggregate reference, never adding them together.
The 1993 hybrid ceiling and years with no daily cap return null for this
screen. Neither column equality nor an aggregate comparison proves actual
eligibility, payment dates, primary occupation, or cap allocation. Missing
bonus/regular cells are treated as zero only for this descriptive comparison,
not for pension preparation. No dates, counts, amounts, or identifiers are
added to the probe. No automatic estimate, netting, or service formula is
introduced; both modes and the release gates remain guarded. D for the
source-shape screen; U for its legal mapping and independent validation.

## Phase 205 — restricted 1994–1996 conditional ordinary scenario

For the 2026 award research preview only, a corroborated, isolated regular
income row can now be used in an explicitly selected conditional calculation.
This does not change automatic preparation or certify the underlying relationship.

Primary sources rechecked 2026-11-29:

- [1992 I §§63–65](https://mkogy.jogtar.hu/jogszabaly?docid=99200001.TV)
  distinguishes employment-like and enterprise-like cooperative relationships.
  [48/1992 Korm. §§24,71(16)–(18)](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
  distinguishes their insurance treatment at the March 1992 transition and
  selects the income on which pension contributions were paid.
- [1993 VIII §29](https://mkogy.jogtar.hu/jogszabaly?docid=99300008.TV)
  replaces T. §103/B with the general personal contribution base for
  T. §10(1)(a)–(b) insured workers, daily 2,500 HUF annualised ceiling,
  income-free days and concurrency/exemption rules. §103/B(7)–(9)
  references 4% health and 6% pension contributions. The 1996 year-end
  snapshot and [1995 CXVIII §11](https://njt.jog.gov.hu/jogszabaly/1995-118-00-00)
  confirm the 4%/6% rates for 1996. See ORDINARY-INSURED-INCOME for the
  existing rate and ceiling research; this phase does not independently audit
  every intervening amendment, exception or payment-date rule.
- [1993 CXI §62(2)](https://mkogy.jogtar.hu/jogszabaly?docid=99300111.TV)
  sets the 1.5% Flt §41 employee levy on primary employment earnings from
  1994; [1995 CXXIV §§13,30](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV)
  changes this from 1996-01-01 to earnings from employment relationship(s),
  with pensioner exceptions. Neither the generic cooperative category nor
  the reported pension contribution identifies the applicable employment
  subtype or establishes the employee levy. The precise historical Flt §58
  definition and its intervening amendments remain to be checked. The
  existing 11.5% simplified deduction is an assumption, not a finding that
  the employee levy applied. Do not select a 10% detailed rate just because
  the pension contribution is consistent with 6%.

`cooperativeScenario` requires 1994–1996, a single explicitly cooperative
insurance row and a single explicitly cooperative earnings row, identical
same-year intervals within document coverage and before commencement,
full calendar-day recognition, no other special category/absence flags,
no nonzero historical workday units, no bonus/profit share/exempt income
or unpaid days. Positive integer regular income must equal the reported
contribution base and fit the daily aggregate limit unchanged. Reported
pension contribution must match 6% rounded at aggregate level, solely as
an arithmetic corroboration screen; legitimate payment-level rounding
may cause rejection. It does not establish actual payment dates, absence
of exceptions or the employee levy. No amounts are derived from that ratio.

Only after explicit opt-in, use the regular amount once with the matching
calendar days, under the assumption that all were eligible earnings days
and that the reported year is the payment year. Apply existing simplified
11.5% deductions and annual notional PIT. Do not reconstruct missing
income or infer cap allocation. The detailed year explicitly retains the
same simplified assumption because the underlying subtype is unresolved.
Recognised service time is unchanged; no proportional service rule is
introduced for these pre-1997 periods. All other cases remain blocked.

`--blocked-years` emits only `cooperativeScenarioAvailable` (boolean) in
addition to the existing cooperative diagnostics. The UI labels the
conditional scenario and its annual fallback. The private comparison
accepts explicit confirmations; the private MÁK export rejects this
unverified scenario. No change to ordinary import candidates, automatic
estimates, statutory engine, or public release gates. Synthetic tests cover
both year boundaries, exact and excessive daily cap, a partial leap-year
interval, inconsistent or missing fields, special evidence, competing
relationships, conditional fallback and export refusal. D for the
conditional development assumption and its source checks; U for exact
relationship classification, actual payroll and independent award validation.

## Phase 206 — historical employee levy and employment definition

Research rechecked 2026-11-29, for the existing 2026 award research preview.
The following promulgated amendments establish the origin of the distinction;
not all intervening consolidated Flt versions have yet been inspected.

- [Original 1991 IV §58(5)(a)–(b)](https://mkogy.jogtar.hu/jogszabaly?docid=99100004.TV)
  initially included cooperative membership involving an obligation to work.
  [1991 LXXXIX §§27(1),28](https://mkogy.jogtar.hu/jogszabaly?docid=99100089.TV)
  replaced point (a) on promulgation, 1991-12-29, with the narrower
  employment-like cooperative work relationship. Its commencement provision
  separately addresses benefits determined after commencement. Do not apply
  the original broad definition to the 1994–96 scenario.
- [1992 LXXX §78](https://mkogy.jogtar.hu/jogszabaly?docid=99200080.TV)
  adds Flt §58(6), not a new cooperative definition in §58(5)(a).
  [1994 XLVII §§2–5](https://mkogy.jogtar.hu/jogszabaly?docid=99400047.TV)
  changes the employer levy and adds §58(5)(f), but does not replace
  §41 or §58(5)(a). [1994 CV §§6–9](https://mkogy.jogtar.hu/jogszabaly?docid=99400105.TV)
  changes the financing/employer levy and §58(3), not these two provisions.
  [1995 LII §§18–19](https://mkogy.jogtar.hu/jogszabaly?docid=99500052.TV)
  changes other definition points and §58(6) from 1995-07-01; it does not
  replace §58(5)(a).
- [1993 CXI §62(2)](https://mkogy.jogtar.hu/jogszabaly?docid=99300111.TV)
  establishes the 1.5% levy on primary employment remuneration for 1994.
  [1995 CXXIV §§13,30](https://mkogy.jogtar.hu/jogszabaly?docid=99500124.TV)
  applies the same percentage to employment relationship(s) from 1996-01-01,
  exempting persons receiving or entitled to the specified old-age or
  disability pensions. Employer levy percentages are not personal deductions.
- [1996 CVII §§36(1),37(1)](https://mkogy.jogtar.hu/jogszabaly?docid=99600107.TV)
  again explicitly includes employment-like cooperative work, but the
  replacement takes effect on **1997-01-01**, not on its November 1996
  promulgation date. It cannot alone establish the earlier consolidated text.

These sources support the distinction between ordinary employment-like
cooperative work (standard 11.5% under the existing rate model if the levy
applies) and enterprise-like cooperative work (potential 10% if no employee
levy applies), subject to actual applicable bases, exceptions, primary status
and payment dates. The reported pension contribution can agree with 6% in
both cases. Neither identical regular/base columns nor an isolated insured
interval proves the employment subtype, primary occupation, or exemption
status. Do not infer the 10% rate or choose it to maximise the result.

Obtain the authenticated Flt consolidated versions covering 1994-01-01,
1995-12-31 and 1996-12-31, using `scripts/njt/njt.py resolve 1991-4-00-00`
with these dates and inspecting §§41 and 58(5)(a)–(b), their footnotes and any
intervening amendments identified by those footnotes. If the date index is
unavailable locally, export/import it with the existing NJT utility. Retain
only distinct required versions. Even a complete legal chain cannot identify
an ambiguous generic PDF category; independent evidence of the underlying
relationship or pension-specific authority calculation is still needed.

No change to the phase 205 scenario, fallback, export guard or public gates.
D for the documented amendment evidence; U for the complete effective-date
chain, exact PDF classification and independent award validation.


## Phase 208 — consolidated Flt checkpoint audit

The three NJT print exports and validity screenshots were reviewed on
2026-11-29. See [local catalogue NJT-22–24](legal-sources/SOURCES.md).
These directly confirm the phase 206 amendment evidence at the requested
checkpoints:

| Version and displayed interval | Employee levy provision | Employment definition |
|---|---|---|
| [`.10`](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.10), 1994-01-01–1994-01-31 | §41(1), p. 9: 1.5% of gross primary employment earnings; note 42, p. 13 | §58(5)(a)–(b), p. 12; note 60, p. 14 |
| [`.14`](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.14), 1995-07-01–1995-12-31 | §41(1), pp. 10–11: same; note 77, p. 16 | §58(5)(a)–(b), p. 14; note 108, p. 17 |
| [`.16`](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.16), 1996-07-01–1996-12-31 | §41, p. 12: 1.5% of gross wages/salary from employment relationship(s); note 95, p. 18 | §58(5)(a)–(b), p. 16; note 130, p. 19 |

All three exclude persons receiving or entitled to the specified old-age,
disability or accident-disability pensions from the employee levy. In all
three snapshots §58(5)(a) includes employment-like cooperative work, not
cooperative membership alone; (b) ties employee status to that definition.
The footnotes identify 1991 LXXXIX §27(1) as the source of the definition in
all three versions. Notes 42/77 identify 1993 CXI §62(2) as the source of
§41(1)'s first sentence, and note 95 identifies 1995 CXXIV §13 as the source
of the replacement §41. These agree with the previously traced commencement
of that amendment on 1996-01-01. The screenshots establish the stated
intervals, not a continuous inspection of every intermediate version.

For phase 205's 2026 award research scenario the 11.5% simplified deduction
remains an explicitly conditional assumption; no automatic inference of
10% or 11.5% from the pension contribution or generic cooperative label.
The snapshot evidence resolves the requested legal-text checkpoints, not the
actual payroll subtype, primary status, levy base, exemptions or modern
pension-specific treatment. Next investigate contemporaneous reporting codes
and descriptions that distinguish employment-like from enterprise-like
cooperative work and whether those distinctions survive in the modern PDF.
Do not require applicants to reconstruct missing payroll evidence. D for the
verified historical texts and existing assumption; U for subtype mapping,
exact detailed preparation and independent award validation. No runtime,
export-guard or public-release change.

## Phase 209 — historical reporting systems and subtype evidence

Research rechecked 2026-11-29. For the 1994–96 conditional scenario the
contemporaneous records were TENYI (service) and JENYI/JEL (earnings), not
NYENYI. [203/1996 Korm. §72(4), (8)](https://njt.jog.gov.hu/jogszabaly/1996-203-20-22)
requires closing the old annex IV–VI records and their collection in
1997–98, and provides for the new annual register in 1997. The historical
reporting account linked in PRIMARY-OCCUPATION confirms this distinction.

[39/1993 Korm. annex 2 (old R. annex IV), I.4, 6–9](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22)
records the actual occupation and FEOR, part-time weekly hours below 36,
insurance intervals and interruptions. Cooperative members' interruptions of
personal work exceeding 30 days are recorded under point 9. FEOR identifies
an occupation, not a payroll/legal subtype. Missing hours in a modern PDF
are not evidence of full-time or primary employment.

Annex 4 (old R. annex VI), points 5–11, gives the JENYI instructions:
monthly absence intervals, remuneration grouped by payment type, cumulative
contribution bases, ceilings, health/pension contributions and certain tax-free
or sick-leave information. Regular remuneration groups wages and work fees
in the same field. The recorded 4% health and 6% pension deductions do not
include the Flt employee levy. These instructions do not establish a distinct
cooperative employment-like versus enterprise-like subtype code. This is a
finding about the inspected instructions, not proof that no source form,
internal registry code or original contract ever contained the distinction.
Annex 4's historic ceiling must not be extrapolated to all later years.

Further source lead: the [Treasury retrospective reporting guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fnyugdijbiztositasi-nyilvantartas%2Fnyugdijbiztositasi-nyilvantartas%2Fadatszolgaltatasi-kotelezettseg-teljesitese-a-nyugdijbiztositasi-igazgatasi-szervek-reszere%2Fjobb%2Fkapcsolodo-anyagok%2Ftajekoztato-a-visszamenoleges-adatszolgaltatas-papiralapon-vagy-szamitastechnikai-adathordozon-torteno-teljesiteserol)
identifies the legacy DOS programs 8892, TBJAR96 and NYENYI97–05 in the
NYENYI Keretrendszer. The [Treasury download page](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-nyilvantartas/adatszolgaltatasi-kotelezettseg-teljesitese-a-nyugdijbiztositasi-igazgatasi-szervek-reszere)
provides that package. Inspect its documentation and static lookup data
(TBJAR96 first, then NYENYI97), without running the installer or using actual
records. The executable download could not be inspected with the web reader.
Even a code in a retrospective reporting tool would need a verified date
range and mapping to the labels in the modern registry PDF before use.

The current `categoryHint` recognises two generic agricultural cooperative
labels; `hasAgriculturalCooperative` retains special evidence for longer
labels. No numeric relationship-code mapping is verified. Do not equate
modern NAV codes, FEOR or a NAV relationship serial number with historical
TENYI/JENYI classification. Retain the phase 205 conditional fallback and
all existing guards. D for the inspected reporting rules; U for subtype
codes, mapping, precise deductions and independent award validation. No
runtime change or public release change.

## Phase 210 — original ONYF software and record layouts

Static extraction of the supplied official MÁK `NyenyiKeretrendszer.exe`
(NSIS 2.46, SHA256
`ea364cb271207409ae757058bd4940a8f0d790db2d7fdca24cf079d2ffef67eb`)
recovered `NYNYFRMW.cab`, including the DOS programs and original PDF
manuals. No installer or contained executable was run. See the
[reporting archive catalogue](legal-sources/SOURCES.md#legacy-reporting-manuals).

The reporting formats have different code namespaces:

| Format | Field | Verified meaning |
|---|---|---|
| 8892 earnings reporting | Record 44, application quality (two digits) | 11 agricultural cooperative member; 12 family member working under a work agreement; 51 family member working without such an agreement. Codes 13, 14 and 17 concern other cooperative categories. |
| TBJAR96 retrospective reporting, 1992–96 | Record 24, field 24.03 (one digit) | 1 primary insured company member (JEL); 2 employment and other insurance (JENYI). Neither establishes the cooperative employment subtype. |
| 1997 register paper instructions | Alkalmazás minősége | Separate labels `szöv.tag, mviszony` and `szöv.tag, váll.jell.jogv.` |
| NYENYI record specification dated 1998-12-18; NYENYI98, 99 and 05 annual specifications | Record 06, application quality code | 15 cooperative member in employment; 16 cooperative member in an enterprise-like relationship. |

8892 user manual §§2.3.2.2, 3.1.6.2 and 3.1.8 (PDF pp. 8, 13–14)
confirms that the annual earnings record 45 includes accepted ten-hour
workday units; its day field is required for codes 11 and 12 only. It also
separates regular wages, taxable and tax-free bonuses, and year-end
profit distributions. Do not equate code 12 with membership, or the workday
units with calendar days. These are constraints of this particular data
format, not a universal interpretation of every modern registry field.

TBJAR96 user manual §2.3.1 (p. 11) and record specification pp. 3–5
confirm that the retrospective relationship field does not distinguish
employment-like from enterprise-like cooperative work. Record 27 groups
wages, fees and premiums; it includes a maximum health/pension contribution
base and combined payable health/pension contributions, but no dedicated
Flt employee levy field. Record 25 is a separate JEL company-member income
record. The manual prefers annual totals rather than monthly breakdowns;
its record 24 serial number is assigned by the employer, not a subtype
identifier. This is positive evidence of a lossy reporting path, not proof
that every original TENYI record or authority database has lost the subtype.
Do not treat a maximum contribution-base field as an actual contribution
base without establishing its mapping to the modern extract.

The 1997 paper guide (p. 6) distinguishes both cooperative subtypes.
NYIMPREK (dated 1998-12-18, pp. 4–5, 7) specifies separate relationship
serial, application-quality code, service days, regular/nonregular earnings,
health and pension amounts. Same-serial periods cannot overlap and must
retain the same quality code; different serials may overlap and are not
checked by that import program. The record instructions explicitly require
separate GYES and ordinary earnings periods when both occur in one year.
NYENYI98/99/05 code tables independently confirm 15/16 (pp. 10/10/11).
Do not extrapolate these codes to 1994–96 or modern NAV serial numbers.

Next: look for explicit subtype labels in authentic *anonymised* post-1996
registry extracts and verify their mapping, including non-agricultural
cooperatives. Consider a separate conservative source-category diagnostic
for explicit subtype wording; no automatic 10% or 11.5% deduction for
1994–96. Retain the phase 205 conditional fallback, recognised service time,
export guard and release gates. D for the inspected manual code tables and
record formats; U for the mapping to modern PDFs and exact historical
payroll treatment. No runtime change.

## Phase 211 — explicit subtype wording, diagnostic only

The archived NYENYI97 paper guide (p. 6), NYENYI98 record description
(p. 10), and NYENYI99/05 record descriptions (pp. 10/11) provide the
full and abbreviated Hungarian labels for cooperative employment and
enterprise-like work (see phase 210). Recognise those exact lexical forms,
including the expanded wording and historical `û` glyph in the manuals,
in closed, unambiguous rows starting in 1997 or later. This is a conservative
parser boundary based on the earliest inspected subtype instructions, not a
claim that the same code namespace existed in all later reporting systems.
No numeric code, NAV serial, employer identity or free text is retained.

`cooperativeEvidence` identifies generic cooperative wording without
asserting agricultural membership; the existing agricultural flag remains
separate. `cooperativeSubtype` (`employment` or `enterprise-like`) is only
an exact wording hint, also shown in the source dialog and amount-free
probe. Unruled or ambiguous ownership, qualified/conflicting labels and
pre-1997 periods do not receive a subtype. Page continuations revoke the
exact hint rather than infer one; possible generic evidence is retained
for both potential owners. Synthetic agricultural-prefix variants are
recognised as agricultural evidence with a lexical subtype, not as an
attested modern registry spelling.

Both kinds of cooperative evidence trigger the existing
`agricultural-cooperative-unresolved` internal review code (now with a
broader UI explanation). The generic subtype is not a new ordinary
employee or company-member category, and cannot activate the phase 205
fallback. No earnings, divisor or contribution rule has been enabled;
no change to service time, export guard or public release gates. Synthetic
regressions cover full/abbreviated wording, the date boundary, numeric
non-mapping, agricultural distinction, uncertainty and both table types.
The original manuals do not prove that these exact strings occur in
modern registry extracts. D for the historical labels; U for modern
mapping and legal/numeric preparation. Independent validation remains open.

## Phase 320 — pre-retirement compatibility audit

Audit the Phase 205 conditional fallback against the preparation architecture
at Phase 319. This is a source/code and synthetic regression audit, not a
fresh primary-law or authentic-document audit. The existing D/U evidence
status and the narrow 1994–1996 implementation interval remain unchanged.
Neither 1993 nor post-1996 is inferred to have the same treatment.

`tests/pdf-estimate-cooperative-audit.test.mjs` records the following
235 labelled variations (not a count of distinct inputs or authentic
histories):

| Group | Cases | Legacy available, valid references | Legacy available, invalid references | Neither |
|---|---:|---:|---:|---:|
| Matched dates and base boundaries | 96 | 48 | 0 | 48 |
| Source/evidence shapes | 105 | 12 | 0 | 93 |
| Outside enabled income years | 4 | 0 | 0 | 4 |
| Multiple source records | 12 | 0 | 0 | 12 |
| Malformed page/serial references | 18 | 0 | 18 | 0 |
| Total | 235 | 60 | 18 | 157 |

All inputs retain the original cooperative category or explicit cooperative
source evidence. No ordinary candidate, tested alternative annual preparer,
or unconfirmed estimate replaces the legacy branch. Both year-only and
issued full-year legacy scopes give the same row for the 60 supported
observations. The old year-only route and `legacyYears` accept 18 synthetic
histories with zero, negative or fractional page/serial references although
`preparationScopeValid` rejects the scopes. The annual diagnostic advertises
those proposals too. A duplicate earnings reference with an extra record is
already rejected. Preserve table identity: the same serial in the two
separate tables is not a duplicate. The malformed cases are documented
weaknesses, not acceptance requirements for the new component.

The date/money matrix includes full years, February (including leap 1996),
one-day periods, partial multi-month periods and the exact 2,500 HUF/day
limit plus/minus one HUF. Under the existing positive contribution and
rounded 6% screen, 8 HUF yields zero contribution and is withheld, while
9 HUF yields 1 HUF and passes. These are arithmetic stress boundaries,
not plausible historical payroll claims. The corroboration is not evidence
of the separate Flt levy or actual contribution settlement. Bonus-inclusive
bases, base-only reports, mixed ordinary/cooperative relationships, multiple
cooperative owners and split payments remain unresolved.

The original full-year fixtures have the following fixed 2026-award
observations (each includes the independently invented 2006–2025 ordinary
career, not the same career with all three cooperative years added):

| Year | Regular and matching base | Days | Ceiling | Annual net | Valorised | Career entitlement/amount days | Final simplified/detailed |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1994 | 240000 | 365 | 912500 | 194110 | 4119014 | 7670 | 280555 |
| 1995 | 240000 | 365 | 912500 | 194110 | 3657615 | 7670 | 279750 |
| 1996 | 240000 | 366 | 915000 | 166800 | 2676973 | 7671 | 278010 |

Both modes retain the conditional 11.5% deduction, 212400 HUF after
contributions and the same annual net and final amount. The detailed year
is explicitly simplified. The private comparison remains available with
legacy acceptance; the private MÁK form export remains blocked. Tests
also require both table references for the legacy scoped assumption and
check that unrelated assumptions cannot authorise it.

Next implement a narrow cooperative monetary/day component using the existing
source-record, preparation scope, and monetary accounting contracts: recognise
regular earnings once, classify the equal reported base and rounded reported
pension contribution as corroboration, and preserve all remaining null/zero
cells explicitly. Use actual matched interval days only under the documented
Phase 205 assumption, keep recognised service unchanged, and do not route
through an ordinary-employee classification. Require valid source references
and a new dedicated issued scope. Keep the existing conditional 11.5% netting
and disclosure (no new subtype or levy inference). Test legacy numerical
parity, prevent obsolete acceptance and preserve export restrictions before
retirement. Research broader cooperative reporting separately; none of the
157 unsupported matrix observations justifies a new historical formula.

## Phase 321 — scoped cooperative monetary preparation

Replace the Phase 205 year-gated adapter with `composedCooperativePreparation`
(in `src/pdf/cooperative-scenario.ts`). Preserve its 1994–1996 income interval,
matched single insurance/earnings pair, exact calendar recognition, 2,500
HUF/day aggregate ceiling, positive rounded 6% corroboration and existing
conditional 11.5% simplified deduction in both estimate modes. No new legal
rule or award-date applicability is inferred. The source remains cooperative,
not ordinary employment. The authority's service statement is unchanged.

For the 240,000 HUF fixture the shared cell ledger assigns `regular` to
regular earnings, `corroborating` to the equal contribution base and the
14,400 HUF paid contribution, and `absent` or `zero` to each of bonus, profit
share, exempt regular and exempt bonus. The ledger totals are 240,000 HUF
regular, zero bonus, zero exempt and zero source deductions. The separate
pension netting still uses the conditional 11.5% deduction, not the reported
6%. A null cell is explicitly accounted for, not assumed to be another payment.
The matched dates independently support divisor days under the same hypothesis.

Require `composed-cooperative-netting` with both valid table references and an
issued token for the exact review. Year arrays, `legacyYears` and the obsolete
`cooperative` scope cannot authorize preparation. UI individual and combined
scenario actions now issue the dedicated scope. The structural probe advertises
only valid proposals; the hypothetical coverage audit issues the scope locally.
Private mode comparison accepts the new exact scoped token, rejecting unused or
duplicate tokens. The existing CLI `--confirm-years` is not translated into
component scopes; use the scoped developer API for cooperative mode comparison.
The private MÁK form export remains blocked.

Replay the 235 Phase 320 observations: all 60 supported cases retain their
annual rows and assumptions, all 157 previously unavailable cases stay blocked,
and all 18 malformed reference cases now stay blocked. Check all seven ledger
cells, the three frozen 2026-award net/valorisation and pension observations,
missing/forged/stale/partial scopes and independent acceptance of three
cooperative years. The existing distinct-year whole-career composition matrix
uses the new scope without changing service or annual rows. These remain
synthetic software observations only; D/U evidence, unresolved subtype/levy,
pre-1993 workday rules, unsupported 1993/post-1996 and mixed/multiple-owner
cases, independent validation and public release gates are unchanged.

## Phase 354 — isolated pre-March-1992 source evidence screen

Start the pre-1993 investigation with an isolated membership year. Rechecked
[Vhr version .101, effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101),
§17(1)–(3) and §40(4),(6)–(9), on 2026-12-03. No subsequent award-date version
is certified here. The following distinctions are essential:

- §40(7) has two different full-year workday thresholds (150 and 100),
  and 30-calendar-day blocks per 13 or 8 workdays for the other cases,
  capped at membership duration. §40(4) defines the historical ten-hour
  units. Compare these references separately without inferring sex or
  recalculating the authority's recognised service. §40(9) changes the
  service basis after February 1992. Do not apply a pre-March threshold to
  the post-February period or allocate an annual workday count across it.
- Under §40(6) some credited days count towards service; §17(1) excludes
  those listed periods from the earnings divisor and provides further
  exclusions where workday credit was not granted. Full recognition and
  a positive workday count cannot establish the absence of these periods.
- §17(2) uses the earnings corresponding to 30 service days as monthly
  earnings, including for notional PIT on post-1987 earnings, subject to
  the stated membership-duration limits. This is separate from the
  divisor. The ordinary `annualNotionalTax` annualises regular income
  using calendar-year days and the divisor; it does not represent the
  special cooperative tax period. A distinct tax input and independently
  justified scaling and rounding will be needed. Do not replace every
  calendar-year length by 360, round service months arbitrarily, or use
  workday units as the divisor. §17(3) also distinguishes eligible
  earnings from other insured relationships during membership.

The local source catalogue already records the dated 1975 II / 89/1990 MT
consolidations NJT-02 (1991-01-28–03-28), NJT-04 (1991-09-12–12-31) and
NJT-05 (1992-01-20–02-29). The existing historical-benefits research records
R. §307(1)'s general 10% pension contribution at the latter two checkpoints.
Those files were not re-inspected in this phase; no complete 1988–92
cooperative payment-date contribution schedule is claimed. For the next
legal check use these exact archived texts, particularly R. §§305–307 and
applicable amendments, to distinguish actual distributions from statutory
deemed credited-workday income and the special notional tax exception
previously documented in Phase 202. The general reference is not proof of
the correct cooperative base or of applicable additional contributions.

The new `historicalCooperativeResidualChecks` opt-in projection in
`--residual-blockers` handles 1988–92 source shapes. It requires valid unique
source references, confirmed statement coverage, independently available
service geometry and a single explicit cooperative insurance/earnings pair
with identical dates before March 1992. It rejects conflicting hints,
invalid calendar dates, workday metadata, recognised-day counts or financial
fields. Multiple or cross-year source shapes and the 1992 transition are
reported as unresolved research boundaries, not ordinary wage cases.

For an isolated valid pair it compares the authority's recognised-day
count against both §40(7) arithmetic references (including part-year caps)
and reports how many match. Full-year threshold support is separate. This
is not a reconstruction of actual qualifying workdays. It reports the
regular/base monetary shape, whether the regular amount has no other
reported income components, positive pension-contribution presence and
rounded 10% comparisons against regular-only income and/or a positive base.
The 10% comparisons in years outside the documented checkpoints are only
arithmetic references, not verified historical rates. No positive monetary
cells are combined or assumed tax-exempt, and the divisor is explicitly
`not-established`. No raw counts, amounts, dates or source refs are
returned. No preparation, ledger, tax/netting formula, proposal, consent,
private export or coverage eligibility changes. D for the statutory rule
text and descriptive diagnostics; U for the unresolved mapping, actual
excluded periods, deduction and special tax treatment. No independent
award validation and no public release-gate change.

Synthetic tests cover isolated years, both full-year reference boundaries,
part-year caps, leap February, malformed source evidence, split-era and
mixed cases, monetary shape and privacy. No authentic observations are
embedded in the tests or documentation.

## Phase 355 — research-only 30-day tax reference and isolated 1991 draft

Rechecked [Vhr .101 (2026-07-01) §§14(7)–(8),15(1)–(5),16,17](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
and [Tny §22(6)–(7)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00)
on 2026-12-03. Under §17(2), 30 days of pre-1993 cooperative service
correspond to one month's earnings, also for the notional tax period. The
ordinary Vhr §15(3) annualisation uses 365/366 calendar days and earning
(divisor) days; substituting the cooperative service period for both service
and divisor is not justified. The special rule also concerns monthly earnings;
its composition with other employment and the final career-average rule
needs separate verification. The annual membership-duration bounds on service,
divisor and coverage remain separate. Do not change global yearDays or the
ordinary netting function.

The original [1991 IV §§41,58(1),(5)](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0)
defines membership involving an obligation to work as employment for this Act;
the levy began with July 1991 earnings. Tny §22(7) specifies the special 0.2%
1991 notional worker-contribution rate. This strengthens the lead for a
10.2% pension calculation hypothesis, not proof that the member or the entire
reported income was subject to it. A 10% reported pension contribution is
compatible with a separate worker levy. Keep both components distinct from
historical payroll; do not infer payment dates or obligation from the ratio.

The 1990 original R. §305 and the later 129/1990 amendment (secondary annotated
source [129/1990 Korm.](https://www.kodb.hu/jsz/1990_129_korm_rendelet_4965796))
distinguish actual distributions and credited-workday income. The original
1990 text alone is insufficient for 1991. The authoritative NJT .2 and .6
consolidations were not accessible online in this phase and a Library lookup
did not recover the named archives. The local NJT-02 and NJT-04 catalogue
entries are not a substitute for re-reading those files. In particular,
48/1992 §71(19)'s historical deemed-income exception and modern Vhr §14(7)–(8)
require checking the specific income basis, not a blanket exemption. A
positive regular amount with a matching pension contribution cannot establish
that all income was actually distributed, wholly taxable, or complete. No
promotion of D/U evidence levels.

`historicalCooperativeTaxReference` is an isolated research function, not a
new ordinary AnnualEarnings mode. Explicit candidate `thirty-day-proportional`
uses already contribution-reduced taxable regular earnings R and independently
supplied membership M, recognised service S and divisor D (restricted to
1 <= D <= S <= M <= calendar-year days; no general claim for other shapes).
The candidate treats S/30 as the number of tax months, including fractions,
annualises R by 360/S, applies existing historical annual tax brackets and
§15(4)–(5) reductions, then scales the nonnegative annual tax back by S/360.
Use existing whole-HUF roundProduct stages, not independently rounded monthly
income. The full-year 365/30 and leap-year 366/30 treatment, proportional
credit allocation and rounding are explicit research interpretations; no
independent award example establishes them. The 360 reference is not a
replacement for calendar service, coverage or divisor days. D can vary
without altering the candidate tax stage. No bonus, exempt or mixed income
is supported by this restricted reference.

`isolated1991CooperativeNettingDraft` reuses the Phase 354 screen for a full
calendar-year, single matched pair with full recognised service, both workday
references, regular-only income, absent/zero reported base and exact 10%
corroboration. It accounts for every reported monetary cell using the shared
ledger. Explicit caller-supplied research hypotheses are required: all regular
income is complete eligible taxable income, a number of assumed excluded
divisor days, and one of the 10% or 10.2% deduction references. There is no
default and no automatic derivation of excluded days. This is a sensitivity
exercise, not a statutory interval or a lower/upper bound. A complete cell
ledger does not establish missing evidence. The result is a research-only
trace, never a PensionRow, and the proposed scope is not registered in the
inventory. Issuing that scope does not authorize either calculation mode.
No change to the CLI projection, private helpers, service statement,
calculation eligibility or release gates. Synthetic fixtures only.

Next research: re-read NJT-04 (and NJT-02 for the earlier period), in particular
R. §§305–307 and §151, and establish how the original workday/credited-income
fields map to the modern extract. Then decide whether a clearly qualified
no-exclusions hypothesis is justified and how to represent special tax and
monthly-averaging semantics throughout the whole career. Do not ask the
applicant to invent historic excluded days or payroll amounts.

### Phase 356 — dated 1991 sources and reporting provenance

Re-inspected NJT-02 and NJT-04 and their effective-date screenshots; all four
SHA-256 digests match the local source catalogue. These are two dated
checkpoints (28 January–28 March and 12 September–31 December 1991),
not verification of every intervening version. In both, R. §305(1)(a)–(d),
(2) (p. 58) includes both paid remuneration and income attributed to specified
credited workdays in the pension contribution base. The latter is based on
the cooperative's previous-year average distribution per workday. R. §307(1)
confirms the general 10% rate; the exceptions in §§305(3), 307(2) are not
eliminated by that reference. A matching reported contribution cannot
identify the paid/deemed split. R. §151(3)–(4) (pp. 31–32) and §64(1)–(4)
(p. 12) distinguish worked and credited days; neither establishes the modern
annual divisor from an aggregate ten-hour-workday count.

R. §99(2) (p. 21) historically used 30 recognised service days for a tax
month but referred back to R. §97(2)–(3) when the divisor had to be determined
under §99(1). R. §99(3) separately covers earnings and calendar days from
other insured work. The current Vhr .101 §17(2) does not repeat the old
§99(2) proviso. Do not transplant the historical award rule into a new
award, or assume the Phase 355 fractional-month interpretation is verified.
Nor does R. §305(1)(c)–(d) prove that credited-workday income falls into the
specific statutory deemed-income exemptions in historical R. §96(4) or
current Vhr §14(7)–(8). The actual reporting mapping remains unresolved.

The research draft now exposes `taxPeriodComparison`: the existing 360-day
service-based reference and an ordinary calendar-year reference using the
explicit assumed divisor, with neither selected as law. The ordinary
reference is a sensitivity comparator using current engine rules, not a
reimplementation of the historical R. §97 award calculation. Its different
valorised output must not be interpreted as a proven bound. Existing draft
`netting` retains its Phase 355 meaning; neither reference is a PensionRow.

Reporting-provenance lead (secondary, not a recovered original): Dr Kiss
Sándor, [A nyugdíjbiztosítási adatszolgáltatás](https://ado.hu/tb-nyugdij/a-nyugdijbiztositasi-adatszolgaltatas/),
section 3.1, identifies ONYF 3516–30, *mezőgazdasági szövetkezeti tagok
keresetigazolása*, for 1 January 1988–29 February 1992, and separate reporting
of ten-hour workday units and days without work. It identifies the June 1996
special issue of Társadalombiztosítási Közlöny as the publication containing
forms, completion instructions and the 8892 program description. Locate that
original before asserting that modern regular income includes or excludes
specific deemed amounts or that omitted days are zero. No original form or
instructions have been recovered in this phase. Do not request invented
historic payroll inputs from the applicant.

No inventory registration, eligibility or release gate changes. No authentic
PDF or personal monetary values included in tests or repository.

## Phase 365 — isolated 1991 whole-career sensitivity

Reuse the Phase 355–356 isolated full-year 1991 source gate and the
complete monetary ledger. No new historical rate or legal interpretation
is established. The four combinations are the existing 10% pension-only
and 10.2% pension-plus-worker deduction references, crossed with the
360-day service-based tax reference and the ordinary calendar/divisor-based
reference. All four assume the reported regular amount is the entire
eligible taxable income. They are numerical hypotheses, not a verified
interval or a favourable statutory selection. The actual composition of
paid/deemed income, tax exclusions and divisor exclusions remains unknown.

The `isolated1991CooperativeReferences` helper compares those four annual
valorised amounts for an explicitly chosen assumed excluded-day count.
`isolated1991CooperativeCareerReferences` requires a new exact review- and
source-scoped confirmation for the entire four-way matrix and the chosen
count. It is not in the active proposal inventory. All other years must
be prepared using existing rules and confirmations. The internal geometry
carrier is used only for the existing preparation/service/coverage checks;
its ordinary employee netting is never evaluated. In each mode the
unaffected annual rows are netted with existing arithmetic, the cooperative
valorised reference and divisor are included once, half-coverage and actual
service consistency are checked, and the same final pension amount function
is applied. No pre-1988/minimum-wage supplementation, favourable selection,
forecast, exportable row or active estimate is introduced. Existing deferred
benefit and incomplete-evidence qualifications remain explicit.

For the explicit private local CLI experiment:

```sh
npm run --silent pdf:probe -- --cooperative-sensitivity /path/to/local.pdf
```

This compares zero and 30 hypothetical excluded days as sensitivity points,
not findings about the person or a proposed range of possible days. The
private output contains annual valorised references and, only when 1991 is
the sole remaining blocked year, monthly whole-career amounts in both
modes. `wholeCareer: null` means no complete career comparison; it is not
permission to omit the other blocked years. Output is sensitive: keep local,
do not share/log/commit. The amount-free residual diagnostic adds
`isolatedNettingReferencesAvailable` for 1991; ordinary coverage status and
release gates do not change. No authentic values are included in tests.

Synthetic independently aggregated checkpoints (invented 200,000 HUF annual
gross, 20 later invented wage years): zero assumed excluded days yields
283815/283785 HUF (pension-only, thirty-day/calendar), 283795/283765 HUF
(pension-plus-worker); 30 assumed excluded days yields 284755/284545 and
284740/284530 HUF. These are engineering checks only, not authentic or
independently verified statutory outcomes. The mixed 1990 year, March 1992
transition and 1993 JENYI composition remain separate research tasks.

## Phase 366 — disjoint mixed pre-1991 annual sensitivity

Rechecked [Vhr .101 §§15–17](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
(2026-07-01 checkpoint). Section 17(2) addresses the special cooperative
30-day tax period; §17(3) separately addresses other insured work. The
statute does not establish the proposed combined annual tax fraction below
or resolve the paid/deemed reporting split. Reuse earlier historical
source research, not a newly verified 1988–90 cooperative rate schedule.
No independent award example or original ONYF reporting instructions recovered.

`mixedEarlyCooperativeTaxReferences` compares two explicitly hypothetical
annual calculations for disjoint pre-1991 income periods (1988–90, including
leap years). Under the cooperative 10% deduction hypothesis, reduce the
cooperative regular amount separately as in Phase 355; reduce ordinary
annual regular, bonus and exempt components with the ordinary pre-1991
10% convention. Combine reduced taxable regular income R and taxable
bonus B once; E is the independently reduced explicitly exempt ordinary
component. The matching cooperative base, if present, and paid pension
contribution are arithmetic corroboration, not additional earnings.

Let S be authority-recognised cooperative days, D the same less explicit
hypothetical divisor exclusions, W the independent ordinary earning days,
and Y the calendar year length. Compare:

- Ordinary calendar reference: tax fraction (D+W)/Y.
- Mixed 30-day reference: tax fraction S/360+W/Y (exact rational, not
  rounded separately; may exceed one for a full calendar year). This is
  an engineering hypothesis extending Phase 355, NOT a verified Vhr formula.

For both references annualise R by the inverse tax fraction, add B once,
apply the 12,000 HUF annual tax-base reduction and progressive tax once,
scale the tax by the same fraction and subtract it from R+B+E. Apply the
existing annual valorisation and exact whole-HUF rounding. Both carry
D+W divisor days, never the tax-fraction numerator. No independent tax
allowance per relationship, no service inflation, no legal bounds.

The PDF draft requires complete calendar-year document coverage, valid
unique sources, disjoint insurance/earnings geometry and service
reconciliation, one explicit cooperative pair and one or more exact
ordinary employee pairs. It requires positive cooperative workday units,
positive recognised cooperative service, regular-only cooperative income,
absent/zero or exactly matching base and matching positive 10% contribution.
Ordinary records use existing gross-cell accounting and full recognised
calendar service. No unresolved absences, concurrent relationships,
cooperative bonus/exempt income, different reported base, ambiguous
category or unsupported year. Positive workday units are not a service
formula. All gross cells are accounted once; income eligibility, reported
completeness, divisor and ordinary primary-employment selection remain
hypotheses; this is not a preparer and no active confirmation can enable it.
The ordinary minimum-wage/actual paid-day checks are not proven by this
research draft. No historical rate/evidence or release-gate promotion.

The existing opt-in `--cooperative-sensitivity` CLI gains optional
`mixedAnnualScenarios` (zero/30 hypothetical cooperative excluded days,
where feasible), even if the 1991 references are unavailable. Each has
`wholeCareer: null`; mixed-career integration is deferred. The amount-free
residual probe adds `mixedNettingReferencesAvailable` for non-isolated
1988–90 cases. Keep annual amounts local; do not share/commit/log them.
The isolated 1991 comparison remains unchanged for existing supported
inputs; missing isolated stress points no longer suppress available ones.

Synthetic 1990 example: 120000 cooperative gross, 180000 ordinary regular,
10000 bonus, 5000 exempt; 181/184 disjoint recognised days. With zero
assumed excluded days, mixed/calendar net amounts are 225306/225150 HUF;
with 30, 225306/223288 HUF. These are annual net amounts, not monthly
pensions. No authentic income or day counts included. Remaining boundaries:
check actual mixed source shape locally; research the March 1992 transition
and 1993 JENYI mapping before combining all four years into a career matrix.

## Phase 367 — separately reported March 1992 transition sensitivity

Rechecked 2026-12-03: [1992 IX §§21,49](https://mkogy.jogtar.hu/jogszabaly?docid=99200009.TV)
introduces T. §103/B with the standard 6% pension and 4% healthcare
contributions from 1992-03-01, and annual/monthly/daily ceiling references
(900,000/75,000/2,500 HUF). [48/1992 Korm. §§24,41–42,71](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
amends R. §99, distinguishes employment-like and enterprise-like cooperative
insurance, and includes the 750,000 HUF transitional ten-month ceiling
(§71(11), application of R. §295). This is not a universal per-payment cap.
The earlier 10% pension reference is based on the archived February 1992
checkpoint described in Phases 354–356; that archive was not re-inspected
here. The existing 11% ordinary employee annual rate is the alternative
including the worker levy, not a finding of the applicable cooperative
subtype or a newly audited historical levy schedule.
[Vhr .101 §§17,40(9)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
(2026-07-01 checkpoint) preserves the pre-1993 special averaging treatment
and distinguishes post-February insured service. The statutory deemed-income
exception and source reporting semantics identified in Phases 201–203
remain unresolved; no new verified pension-specific formula.

`cooperative1992TransitionDraft` accepts exact disjoint cooperative insurance
and earnings pairs, within 1992 and the reviewed statement coverage. It
requires at least one post-February pair, independent service reconciliation,
complete source refs and a complete monetary ledger. Pre-March regular
income must be positive with a rounded 10% pension contribution match and
positive workday evidence; an equal contribution base is corroboration only.
Post-February records require an explicit positive base, a matching rounded
6% pension amount, and absent/zero or identical regular earnings. The base
is counted once as assumed eligible taxable gross, never added to regular.
Full recognised post-February calendar months only: 75,000 HUF times the
number of months is a conservative aggregate plausibility screen, **not**
proof of monthly ceiling allocation, payment timing, annual settlement or
actual contribution liability. No cap is calculated from divisor days and
no reported amount is truncated. Relationship dates are not payment dates.
The reported base is explicitly assumed to be already eligible and capped;
no inference of a common health/levy/PIT base is promoted as law.

`cooperative1992TaxReferences` compares 10% and 11% annual aggregate
contribution-deduction references, using whole-HUF rounding and one annual
notional tax calculation in each alternative. For both, reuse the existing
360-day service-based tax fraction and ordinary calendar/divisor comparator.
Zero and thirty hypothetical excluded days are diagnostic reference points,
not findings or proven bounds; workdays are not converted to divisor or
service days. The leap-year geometry remains 366 days (60 before March,
306 afterward). The annual-only result is not a PensionRow. No split of a
cross-boundary source amount or annual workday count, and no separate annual
tax per contribution regime. Mixed categories, mismatched base/gross,
additional monetary components, partial post-March months, absences,
conflicting evidence and non-disjoint records remain withheld.

`--cooperative-sensitivity` adds private `transitionAnnualScenarios` only
when the research gate succeeds; `wholeCareer` is null until multi-year
composition is implemented. `--residual-blockers` adds only the boolean
`transitionNettingReferencesAvailable` for the relevant transition status.
No source references, raw amounts or exact personal days in residual output.
No proposal inventory registration, active acceptance, independent award
validation, evidence promotion or release gate changes. D/U unchanged.
The 28 new synthetic tests cover the leap-day boundary, separate base-only
and matching-base records, monthly ceiling equality/excess, annual tax
aggregation, exclusions, source identity, service, and fail-closed paths.
Actual document compatibility remains to be checked locally; a single
unsplit transition record is deliberately not supported. Next: 1993 JENYI
mapping, then combined career research without skipping unresolved years.

## Phase 368 — 1993 cooperative and JENYI composition sensitivity

Rechecked [Vhr .101 §17](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
(2026-07-01 checkpoint): the special 30-day averaging period ends before
1993. [1993 VIII §§29–30,39(1)](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
introduces the daily 2,500 HUF reference from March 1993. Reuse the earlier
Jan–Feb 75,000 HUF/month and 6% pension + 4% health contribution research,
including the unresolved worker-levy classification. The earlier inspection
of [39/1993 Korm. annex 4](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22)
explains the JENYI reporting columns; no verified cooperative subtype code
or original individual reporting mapping was recovered. No new independently
verified statutory deduction rule or award observation.

`cooperative1993JenyiDraft` requires complete year statement coverage,
unique source references, independently reconciled service, exactly matched
disjoint insurance/earnings periods and full recognised service per pair.
At least one insurance pair must explicitly identify agricultural cooperative
membership. Salary-shaped `mixed-insured` earnings can be paired to either
an employee or cooperative insurance interval under the explicit ownership
hypothesis. Ordinary employee and explicit cooperative earnings labels are
also supported with matching insurance categories. A generic JENYI label
alone proves neither subtype nor primary employment. No matching by serial
number across tables. Positive ten-hour units, ambiguous categories, absences,
concurrent work and partially recognised insurance remain withheld.

Regular and bonus earnings enter the ledger once; an equal total contribution
base is corroboration, not another payment. Explicit cooperative base-only
records without bonus are a separate assumed eligible gross reference, not
inferred for JENYI alone. All pairs require a positive matching rounded 6%
pension contribution. This deliberately strict arithmetic screen can reject
authentic payment-level rounding. Use `earlyAggregateCeiling` per matched pair
(full Jan/Feb months only, calendar days March onward); do not borrow unused
capacity from another pair, allocate an unsplit source to a month, or clip
money. A crossing pair is assessed in aggregate; passing does not prove
payment-date allocation, actual paid days or a legally correct cap.

`cooperative1993TaxReferences` compares 10% and 11% aggregate cooperative
deduction hypotheses; ordinary employee income uses the existing 11%
reference. Reduce regular and bonus components separately with the ordinary
whole-HUF reduced-component rounding convention; combine them before one
ordinary annual progressive tax calculation. No 360-day tax convention.
Compare zero and thirty assumed cooperative divisor exclusions (not changes
to service or ceiling capacity). No assertion these are actual days or legal
bounds. Eligible taxable gross, no omitted earnings, applicable health/levy
bases, primary employment and dividend exclusions remain assumptions.

Synthetic example, 100000 cooperative regular + 10000 bonus over 59 days,
200000 ordinary regular + 20000 bonus over 306 days: with zero hypothetical
excluded days, net annual 239020/238305 HUF; with thirty, 235895/235177 HUF.
No authentic figures. The private `--cooperative-sensitivity` output adds
`jenyiAnnualScenarios`, each with `wholeCareer: null`; `--residual-blockers`
adds `historicalCooperativeChecks` status `1993-jenyi-or-cooperative` and
boolean `jenyiNettingReferencesAvailable`. Keep private amounts local.
No proposal inventory entry, active preparation, evidence promotion or release
gate change. Authentic compatibility still requires a local check. Next:
combine available 1990–93 references with all other prepared years without
omitting blocked years or treating hypothetical endpoints as legal bounds.

## Phase 369 — Combined whole-career reference matrix

Reuse the Phase 365–368 annual research arithmetic and its existing source
checks; no additional interpretation or effective-date claim is made. The
private combined research requires at least two remaining blocked years and
an available zero-exclusion annual reference for **every** remaining blocked
year. It covers the existing mixed 1988–90, isolated 1991, 1992 transition
and 1993 JENYI draft scopes, not arbitrary cooperative histories. Existing
conditional proposals for other years still require their own confirmations.
Every available annual matrix requires exact, review-identity-bound consent
for its year, complete source set and assumed excluded days. The local
explicit sensitivity command issues hypothetical tokens only for that run.
No inventory entry, active preparation or public estimate is enabled.

Each year independently varies the existing tax-period and deduction models
and zero/30 hypothetical excluded cooperative days. If thirty is not valid
for a particular year, only zero is compared and the option list says so.
This is a Cartesian experiment, not a claim that all combinations represent
consistent historical legal regimes. Zero-exclusion private geometry carriers
obtain the existing service and coverage preparation, but are never passed
to annual netting or the detailed-plan dispatch. Both modes reuse unaffected
annual netting and amount-service decisions; the cooperative annual valorised
amounts and divisor days replace the carriers exactly once. Each combination
is checked against half-coverage and unscaled recognised service. No
supplementation or new favourable-benefit decision is introduced; excluded
coverage combinations are counted, not silently reported as a complete range.
An unsupported remaining year, invalid review, or failed detailed plan
withholds the combined comparison. Benefits, incomplete earnings and other
conditional assumptions remain explicitly qualified.

`pdf:probe -- --cooperative-sensitivity` adds `combinedWholeCareer` when
multiple cooperative years remain blocked, with null if the combined run
cannot proceed. Existing annual outputs are preserved. Each mode reports
minimum/maximum tested monthly pension, spread and one reproducible set of
annual hypotheses for each endpoint (first encountered in case of ties),
number of tested/rejected combinations and the divisor range. No preferred
or legal bound is implied. Private output includes financial amounts; do not
share it or commit it. The default and residual diagnostics remain unchanged.

Independent synthetic combination of the four previous annual examples
with twenty ordinary wage years: 4 × 8 × 8 × 4 = 1,024 combinations;
8,766 recognised service days, divisor 8,646–8,766; both modes 321,910 to
325,795 HUF/month, spread 3,885 HUF. An independent Cartesian test reproduces
both endpoints. Additional tests cover distinct detailed refinements,
short cooperative periods, the half-coverage boundary (64 of 1,024 admissible),
source-scoped acceptance, unrelated blockers and service mismatch. These
examples are synthetic software checks only. Authentic applicability still
requires local verification; actual excluded days, eligibility, subtype,
ceilings, and legal tax conventions remain unresolved. No evidence status or
release gate changes.

## Phase 370 — Local compatibility checkpoint

Run `npm run --silent pdf:probe -- --cooperative-compatibility /absolute/path/to/document.pdf`
locally before further rule changes. This uses exactly the existing coverage
scenario selection and combined annual reference discovery. For each remaining
blocked year it reports fixed issue codes and availability of the zero- and
thirty-exclusion research references, not actual excluded days. It does not
serialize annual money, pension amounts, extrema, service or divisor lengths,
scopes, identifiers or raw records. `ordinaryCoverage` is the unchanged
coverage summary; it remains independent of the research result.

`combinedStatus` is `available` only if the existing combined career function
returns a result, `fewer-than-two-blocked-years` if outside its multi-year
scope, `annual-reference-unavailable` if any remaining blocked year lacks a
zero-exclusion reference, `matrix-unavailable` if the complete matrix cannot
be issued, or `career-reference-unavailable` if evaluation cannot complete.
These are stage-level classifications, not first-failed-guard diagnoses.
Thirty-exclusion unavailability alone does not prevent the combined result.
A report with no blocked years does not guarantee ordinary calculation success.
Check `ordinaryCoverage.allExistingScenarios` independently.

If available, inspect the existing `--cooperative-sensitivity` output locally
for the actual monthly spread; do not share financial output or infer legal
bounds from it. No arbitrary threshold for materiality is imposed. The
compatibility report still reveals calendar years and issue categories; keep
it local and share only voluntarily selected non-identifying summaries.
Synthetic regression checks are not observations on authentic statements.
No legal evidence level, active preparation or release gate changes.

## Phase 371 — Full-recognition cross-year employee geometry

Amount-free local residual feedback establishes that a mixed pre-1991 year
can have a fully recognised cross-year ordinary insurance record and a
separate annual wage record with historical taxable profit sharing. The
cooperative insurance and earnings dates can be disjoint from the ordinary
relationship. The earlier exact within-year source requirement is too narrow
for this reporting structure.

The mixed-early research draft opts in to clipping fully recognised employee
insurance to the reviewed calendar year. The original source interval must
be valid, within document coverage and before the award; no partial service
or cooperative workday units are clipped. Earnings must remain independently
reported within the year, and match the clipped interval exactly. Existing
category, service, coverage, disjointness and monetary checks still apply.
The original review and source references are retained; no earnings allocation
or new recognised service is inferred. Other callers of `completeYearSources`
retain their previous strict within-year policy. The existing ordinary gross
ledger consumes taxable profit sharing once as nonregular earnings (Phase 84).

Synthetic cross-year regression checks verify the same numerical references
as equivalent within-year coverage, unchanged source identity, diagnostic
availability, and rejection of partial service, cross-year earnings, mismatched
intervals, cross-year cooperative insurance and ordinary workday units.
Actual reference availability still requires a local re-run; the authentic
contribution figures were not provided. No new active preparation or legal
approval. Separately, the amount-free 2010 following-year research results
confirm an available hypothetical career comparison but do not establish
payment date, income year or ceiling attribution; leave that guard intact.

Further research: an annual cooperative insurance record with two separately
reported earnings intervals (one broad JENYI) in 1992, and a single aggregate
JENYI earnings record covering distinct insurance relationships in 1993.
Neither structure is accepted by the existing research drafts yet.

## Phase 372 — Annual insurance with separately reported 1992 JENYI earnings

An anonymized authentic document confirms a single fully recognised annual
cooperative insurance interval, separately reported January–February
cooperative remuneration and March–December JENYI remuneration. The two
monetary records are disjoint and align with the contribution transition.
The pension amounts corroborate the respective 10% and 6% references. The
later contribution-base column is zero, not an additional income amount.

The transition draft now matches each separately reported earnings interval
to a unique containing cooperative insurance row. Non-exact containment
requires full recognition of the original insurance interval. Coverage
must be disjoint and exhaustive on both sides. Workday units stay on the
original row and are not apportioned or used as divisor days. A monetary
record crossing March remains unsupported. Post-March JENYI salary-shaped
regular remuneration with no conflicting base or extra components can be
used under the research hypothesis of eligible already-capped gross, with
the 6% contribution match and full-month aggregate ceiling screen. This
is not proof of employment subtype, payment allocation or a monthly cap.
Explicit cooperative base records retain the previous checks.

Synthetic tests use invented amounts only. Local execution against the
anonymized authentic document confirms both zero- and thirty-exclusion
references for 1990, 1991 and 1992; 1993 still lacks an annual reference.
The ordinary coverage result remains unchanged. No authentic financial
records are included in tests or version control. No legal evidence level,
active preparation or release gate changes.

## Phase 373 — Aggregate 1993 JENYI remuneration across relationships

An authentic anonymized statement has one annual regular-remuneration JENYI
record covering consecutive fully recognised cooperative and employee
insurance intervals, with the employee interval extending into later years.
The recorded contribution corroborates the 6% pension reference. There is
no separate monetary allocation to each relationship. The new research
path clips only fully recognised cross-year employee geometry, requires
complete disjoint coverage, a single salary-shaped JENYI earnings record,
matching contribution and no conflicting base or extra monetary components.
The cooperative ten-hour workday units remain unused in 1993 arithmetic.
Existing exact-pair research is unchanged.

Let G be the aggregate eligible already-capped gross hypothesis and C its
unknown cooperative share. Under uniform 11% deductions the reduced regular
income is 0.89G. Under a 10% cooperative and 11% employee hypothesis it is
0.89G + 0.01C, rounded once at aggregate level. The tested allocation endpoints
are max(0,G-employee aggregate ceiling) and min(G,cooperative aggregate
ceiling). Both endpoints are hypothetical; a zero allocation is not evidence
of unpaid work. The screens require complete capped January/February months
and use calendar days from March. Actual monthly/daily payment allocation,
levy liability, eligible gross and rounding are not established. No salary
split, extra source row, or divisor reconstruction is performed. Tax is
calculated once on the contribution-reduced aggregate per tested divisor.
These are tested hypotheses, not a guarantee of legal or numerical bounds
for every possible payroll interpretation.

The private diagnostic identifies all three alternatives explicitly. The
career matrix uses them for each available exclusion reference; existing
exact-pair years still use their two models. All four years in the authentic
anonymized document now have both exclusion references, and the combined
career evaluates 1,536 combinations. Ordinary coverage remains unchanged.
Other conditional benefit and EFO qualifications remain fixed; the comparison
is not a full uncertainty analysis. No authentic financial data is committed.
No legal evidence level, active preparation or release gate changes.

## Phase 374 — Evidence assessment and preparation policy

Rechecked the 2026-07-01 award-date checkpoint of [Vhr §§16–17,40,43](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
and [Tny §22(1)(a),(6)–(10)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.97)
on 2026-12-03. No claim is made about a different award-date pack. The
following separates established statutory requirements from evidence about
individual records and from numerical experiments.

| Question | Evidence and policy |
| --- | --- |
| Pre-1993 tax period | Vhr 17(2) prescribes a 30-day service month for cooperative earnings and notional tax. The fractional-month implementation, mixed-year composition, rounding and interaction with the final career average still require verification. The ordinary calendar comparator is a counterfactual, not an equally authorised alternative under this provision. |
| Divisor | Vhr 17(1), 40(6) and 43(2) require specific exclusions, including certain credited periods. From 1993 the ordinary earning-day requirements apply instead. Neither full service nor aggregate ten-hour units identifies excluded calendar days. Zero is an explicit no-exclusion hypothesis, not a finding; thirty is a stress point, not a statutory allowance or upper bound. |
| Income selection | Tny 22(1)(a) requires the end-of-1996 primary-occupation earnings rules. Historical R. 305 and the March 1992 change (Phase 201/356) distinguish actual and imputed remuneration. The source ledger and pension contribution ratio corroborate reported amounts but cannot settle deemed income, taxability or completeness. |
| Contribution deductions | Tny 22(6) uses historically applicable rates, and 22(7) specifies the special 1991 0.2% worker rate. The generic membership label does not establish worker-levy liability or a separate health contribution base. Keep the existing hypotheses, not a selected rate. |
| Ceiling and 1993 allocation | The 1992/1993 aggregate screens and 1993 JENYI allocation endpoints remain conditional on eligible already-capped gross and the assumed rate structure. No proof of payment dates, monthly ceiling allocation, or actual remuneration per relationship. |
| Service | Preserve the authority statement and the independently reconciled service geometry. Ten-hour workday units can include credited work; never subtract units from recognised service to derive divisor exclusions. |

Authentic compatibility now supports the four tested record shapes, not
statutory correctness or completeness of the career. Original ONYF 3516-30
instructions and underlying credited-day/monetary semantics remain missing.
No authoritative individual award calculation has validated the special
averaging and mixed-tax treatment. The absence of an explicit absence row
cannot be promoted to proof of zero excluded days. The applicant must not be
asked to reconstruct historical payroll or select a legal formula. If the
applicant independently has relevant records, the future preparation path may
use the facts they establish, but agreement with a research assumption is
not evidence of an unknown fact or permission to apply unverified law.

The preparation decision for the four historical research paths remains
**withhold both ordinary estimates** until the applicable formula and
source interpretation are supported, or a separately justified and disclosed
fallback is designed and tested. A small numerical spread cannot validate a
fallback, and no amount/spread threshold overrides this decision. Any future
conditional component must use exact assumption-and-record-scoped acceptance
and preserve the separate monetary/day decisions. No inventory registration,
MÁK export, evidence promotion or public release gate change.

### Separating the existing sensitivity experiment

Keep the original Cartesian experiment and its extrema unchanged. The private
`combinedWholeCareer.researchSubsets` adds three nested/comparable projections
of the very same combinations (no new assumption tokens or calculation paths):

- `zeroExclusions`: all existing tax and deduction models with zero assumed
  excluded days in every year.
- `specialPeriodZeroExclusions`: only the pre-1993 special-period numerical
  candidates and ordinary 1993 references, with zero exclusions throughout.
  This is more directly motivated by Vhr 17(2), but the arithmetic and inputs
  remain hypothetical. It is not a recommended or supported estimate.
- `specialPeriodPre1993Stress`: the same period candidates, varying only the
  pre-1993 zero/30 stress points and holding 1993 exclusions at zero. This
  separates the special-period divisor stress from the ordinary post-1992
  absence question; zero 1993 exclusions is still an assumption.

For each projection count tested and rejected combinations, return both modes'
minimum/maximum witnesses and spread, or null ranges when no combination
passes the existing coverage check. Do not compare the ranges as additive
uncertainty components or claim they bound missing historical evidence.
The original all-model matrix still includes the 1993 ordinary absence stress;
none of the stress points has become a legal divisor estimate. Synthetic
four-year example counts are respectively 64, 8 and 64 (96, 12 and 96 for the
aggregate JENYI variant); coverage rejections are counted per projection.
The compatibility audit remains amount-free and unchanged. Financial output
is private; no real records or amounts in regression fixtures or the repo.

## Phase 375 — Original reporting-source retrieval and monthly arithmetic audit

The original ONYF 3516-30 completion instructions are still not in hand.
The 2026-12-03 search for the exact form number, title and 8892 program
reconfirmed the secondary [Kiss article, section 3.1](https://ado.hu/tb-nyugdij/a-nyugdijbiztositasi-adatszolgaltatas/).
The legal provenance is [1995 XII §22](https://mkogy.jogtar.hu/jogszabaly?docid=99500012.TV)
(inserting T. 120/A), and [174/1995 Korm. §§38,39(1)](https://njt.jog.gov.hu/jogszabaly/1995-174-20-22)
(inserting R. 464(4), applicable from 1996-01-01). The latter delegates the
form and magnetic-media specifications to ONYF; the statute/decree do not
supply the field instructions. The reporting obligation concerns retrospective
1988-01-01 through 1992-02-29 data, not a new earnings regime in 1996.

A physical-source lead is the [Antikvárium listing, item 508734](https://www.antikvarium.hu/konyv/dr-bartucz-sandor-tarsadalombiztositasi-kozlony-1996-januar-december-kulonszam-508734-0),
Társadalombiztosítási Közlöny 1996, XXXIII, Infoprint, 354 pages, described
as the year's issues plus an ONYF special issue. Its special issue's month
and contents have NOT been inspected. Confirm the June issue and form before
buying or requesting a scan. Alternatively [OSZK reproduction service](https://oszk.hu/masolatkeszites)
and [interlibrary document supply](https://oszk.hu/konyvtarkozi_dokumentumellatas)
are retrieval routes, not verified holdings of this exact issue. Request the
June 1996 special issue, ONYF 3516-30, the completion instructions and relevant
8892 field descriptions. Record the cover, issue date, page numbers and
provenance; do not commit scans or any person's historical records.

Questions for the original source: does reported regular remuneration include
credited-workday imputation, what is the separation of taxable and exempt
components, are no-work days recorded in calendar days or workday units,
which absence categories are omitted, and does a blank field mean zero or
unknown? Even original form instructions alone cannot prove how the modern
extract maps or omits those fields for an individual. No source recovery or
legal evidence promotion is claimed.

### Monthly arithmetic and limits of the current experiment

Rechecked the original [Vhr .0 §17(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.0),
[248/2003 Korm. §6](https://njt.jog.gov.hu/jogszabaly/2003-248-20-22)
(effective 2004-01-01, see Phase 202), and [Vhr .101 §§15–17](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101).
The original provision specified tax calculation; the replacement expressly
addresses monthly earnings too and limits the service, divisor and coverage
day counts to membership duration. It does not specify intermediate rounding,
a cap of twelve tax months, or a mixed-career weighting formula. Under the
existing fractional-month hypothesis, with contribution-reduced income R and
recognised service S, monthly income is 30R/S and annualised income 360R/S.
Scaling annual tax back by S/360 is algebraically equivalent (before rounding)
to applying the annual bracket thresholds and fixed reductions scaled by S/360
to the reported period income. The ordinary calendar comparator and mixed-year
fraction are still research hypotheses. For 365 and 366 days the candidate has
12+5/30 and 12+6/30 months respectively; do not silently cap these or replace
the actual divisor with 360. Vhr 16(1)'s general career average uses 365/12
rather than 30; the relation to the special monthly rule needs independent
validation, including mixed histories. The existing career matrix uses the
general engine; it does not establish that composition as the correct law.

New synthetic tests independently compute tax on scaled bracket thresholds
for the 1991 and 1992 candidates across the full service-day domain, including
fractional months and leap year. They compare with the current staged rounding
within one HUF for the tested amounts, and verify that changing divisor days
alone does not change the service-based candidate. These are arithmetic
checks of a hypothesis, not authority oracle results or a legal rounding rule.
The absence of original reporting/award evidence still prevents a defensible
zero-exclusion fallback. Full recognition is compatible with credited absences;
no unique excluded day count can be recovered from aggregate workday units.
No runtime code, preparation policy, release gate or sensitivity matrix changes.


## Phase 376 — Legislation-first monthly averaging comparison

The maintainer cannot obtain the 1996 periodical remotely. Phase 375's
physical retrieval proposal is superseded; do not make further retrieval a
prerequisite. Only legislation promulgated in Magyar Közlöny (including
applicable dated NJT texts) determines the statutory rules. Historical
administrative instructions, even if accessible, would be supporting evidence
only; missing instructions neither establish nor disprove a field meaning.
The existing uncertainty about credited remuneration and actual exclusions
remains. Do not invent payroll details or require applicants to recover them.

Rechecked [Vhr .101 §§16–17](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
for the 2026-07-01 checkpoint, including §17(2)'s amendment provenance in
[248/2003 Korm. §§6,25(3)](https://njt.jog.gov.hu/jogszabaly/2003-248-20-22).
The general §16(1) calculation converts a daily average using 365/12, whereas
§17(2) specifies 30 service days per monthly earnings reference before 1993.
The legislation does not expressly give a mixed-career weighting formula.
Consequently we test, but do not select, the following time-weighted monthly
conversion on identical earnings and zero assumed cooperative exclusions:

- T = total valorised earnings; D = existing actual divisor days under the
  tested hypothesis; C = recognised pre-1993 cooperative service among those
  days (only zero-exclusion cases); O = D - C.
- General reference = T * 365 / (12 * D).
- Candidate = T / (12 * O / 365 + C / 30), equivalently
  T * 10950 / (360 * O + 365 * C).

The candidate reduces to the general formula at C=0 and to 30*T/D at C=D.
Neither the recognised service nor actual day-based half-coverage check is
changed. The denominator is months, not an alternative calendar-day count.
No 1993 service, ordinary part of a mixed year, or ten-hour workday units are
included in C. The private career diagnostic reports paired differences of
rounded *monthly average earnings before degression*, not pension amounts,
in `combinedWholeCareer.monthlyAveragingComparison`. Only admissible choices
from `specialPeriodZeroExclusions` contribute; no comparison is provided if
there is no special service or no admissible zero-exclusion choice. Differences
are candidate minus calendar and use paired values for identical choices;
no favourable selection or comparison of unrelated extrema. The ordinary
pension amounts, annual tax arithmetic, and research matrix remain unchanged.
This comparison isolates a mathematical consequence of a possible
interpretation; it is not legal validation of mixed-career averaging, income
selection, historical tax rounding, or the absence of excluded days.

Next research should address the applicable statutory inclusion and exclusion
conditions and whether available fields corroborate them. Where a defensible
conditional preparation cannot be established, retain an explicit unsupported
scope rather than indefinitely seeking administrative publications. No active
preparation or release gate changes.

## Phase 377 — Statutory divisor evidence inventory

Rechecked [Vhr .101](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
(2026-07-01) §§16,17(1)–(3),40(4),(6),(7),(9),43(1)(b),(2) and the
[Tny](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00) 2026-09-27 text
§22(4),(5),(10). This is a dated award-method checkpoint, not a new audit of
all historical contribution or service rules. Earlier 2026 award dates retain
existing effective-date qualifications. Tny 22(10) itself specifies 365/12
for the final monthly conversion: the Phase 376 weighted-month comparison
has no demonstrated statutory basis as an alternative final-career rule.
Keep it a counterfactual, not a preferred statutory model.

Vhr 17(1) excludes the days listed by 40(6) and additionally the five listed
cases when no workday credit was given. The 40(6) list contains credited
absences (including sickness, child care and military service) and other
insured work; the latter also requires the separate income rule in 17(3).
Do not apply the no-credit condition indiscriminately to all 40(6) cases.
The 43(2) exclusion is narrower: it concerns the written-agreement suspension
in 43(1)(b) for specified care or housing purposes, with paid pension
contributions and no workday credit; service recognition there is limited to
1992-12-31. It is not a blanket rule for all unpaid leave. The special 17(1)
rule ends with 1992, even though 40(9) already changes service recognition
from March 1992. For 1993 apply the general earning-day conditions instead.
A retained ten-hour field in a 1993 record does not extend the special rule.

An aggregate workday total can contain actually worked and credited units.
A calendar membership interval, full recognised service, and a positive
annual earnings amount do not locate the excluded calendar days. A blank
absence cell does not establish zero exclusions; an explicit zero is a
stronger statement about that particular field, not evidence that every
statutory exclusion was absent. Even if a sickness indicator is present, its
ownership, exact excluded calendar days, and interaction with other income
may not be established. Do not equate any service deficit with excluded days.
As a non-identifiability example, consider two independently hypothetical
full-year histories with equal recognised service and 180 workday units,
one without an absence and another with some credited sickness among those
units, not separately recorded in the extract. The aggregate fields cannot
distinguish their eligible day counts. This is a logical counterexample,
not an independent validation of any particular modern field mapping.

`cooperativeDivisorEvidence` in the amount-free `--cooperative-compatibility`
annual report inventories source recognition, workday-field presence and
blank/zero/reported absence indicators overlapping cooperative periods. It
flags multiple insurance intervals touched by an earnings row, without
assigning ownership or amounts. Invalid or incomplete source references
remain distinct from observed fields. The policy is `withhold` and the
excluded day evidence is `not-established` for this unresolved cooperative
scope, including where numerical references are available. No assumption token,
preparer, day allocation, or rule changes; unrelated blockers return null.

Private authentic compatibility was checked with the local anonymized
extract, without committing it or its amounts: all four annual research
models and combined matrix remain available, all divisor decisions remain
unresolved. Regression fixtures contain independently invented values only.
No legal evidence level or release gate changes. Do not require applicants
to find historical payroll data, or reinterpret arbitrary stress points as
legal bounds. The next policy decision is whether to expose explicitly
research-only conditional projections (distinct from the withheld ordinary
estimates), with a clear record of what is and is not assumed. No automatic
zero-exclusion fallback is established by this audit.

## Phase 378 — Conditional research projection contract

`cooperativeConditionalProjection(review, acceptance)` is a separate private
research result, not a prepared pension row, an ordinary estimate or a
favourable-benefit calculation. It reuses the already computed
`specialPeriodZeroExclusions` subset of the combined career experiment, with
no new arithmetic or rate. The whole matrix still requires its existing
exact, review-bound, record-scoped research confirmations (including stress
references); the projection issues none of its own. All alternatives in the
selected subset must pass the existing coverage and career preparation checks.
If the complete subset cannot be evaluated, withhold the projection.

The contract states the assumed taxable eligible earnings, unverified special
pre-1993 tax-period candidate, zero cooperative exclusions (not evidence of
absence), unresolved contribution classification and ceiling allocation,
retained authority service for the cooperative years and general 365/12 final
conversion. See Phases 374, 376 and 377 for applicable law and effective-date
qualifications (no new statutory interpretation here). Retain the underlying
other-year preparation assumptions and all career qualifications, including
missing earnings, benefit continuity, incomplete benefit evidence, deferred
benefit comparison, EFO divisor uncertainty and incomplete reported history.
The tested 1993 allocation endpoints remain hypothetical.

The two modes each return the lowest and highest tested monthly amounts,
endpoint model names by year, and spread. No selected amount, legal bounds,
annual monetary data, source references or prepared inputs are exported. The
30-day stress and calendar counterfactuals remain in the separate sensitivity
experiment. Neither a small spread nor successful evaluation resolves the
missing legal or source facts. The ordinary estimate and MÁK export stay
withheld. Scope is the same multi-year cooperative research scope as before;
this is not a general single-year or unsupported-regime fallback.

`pdf:probe -- --cooperative-projection <local PDF>` invokes the existing local
hypothetical proposal selection and research token issuance, not applicant
consent. It prints private monthly amounts only on explicit request; ordinary
and compatibility diagnostics are unchanged. Keep output local. Public UI,
release and legal evidence status are unchanged. No request for historical
payroll reconstruction or administrative publications.

## Phase 379 — Local conditional projection panel

Reuse the Phase 378 projection in the existing PDF review UI. The offer
is available only if every other blocked year can be prepared through its
existing disclosed annual offer and the full cooperative projection passes
all existing gates. Hypothetical preflight confirmations are discarded;
explicit local acceptance issues fresh review-bound, source-scoped
confirmations. Disclose the special tax-period candidate, zero-exclusion
hypothesis, year-specific deduction alternatives, unverified ceiling and
JENYI allocation, internal stress references and other-year assumptions.
Preserve missing-earnings, benefit continuity, incomplete benefit evidence,
EFO divisor, deferred favourable calculation and statement-end qualifications.

Display the lowest and highest tested monthly amounts and spread separately
for both modes, with year/model descriptions of endpoint hypotheses. These
are not legal bounds, a selected pension or supported estimates. Ordinary
preparation remains withheld; no new prepared rows, later earnings or MÁK
export. Reset removes the research result and all confirmations, and a new
review cannot reuse old confirmations. The Phase 364 other-work panel is
unchanged. All calculation and evidence rules remain unchanged. The public
panel is local to the browser; it does not transmit the source or results.
