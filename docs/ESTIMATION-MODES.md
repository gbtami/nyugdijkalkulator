# Estimation modes and available information

## Product goal

Provide two transparent, reproducible estimates of a newly awarded domestic
old-age pension from information available to an applicant. Neither estimate
is the authority's official determination. The authority has richer historical
records than its PDF extract (historical NYENYI and later NAV reporting); a
complete historical payroll reconstruction is neither realistic nor our goal.
See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) for an example of
historical working-hour-dependent rules whose inputs and pension application
are not established from our supported PDF layout.

| Mode | Preparation | Validation target |
|---|---|---|
| Simplified (Egyszerűsített számítás) | Eligible annual regular/bonus/exempt earnings and divisor days, standard deductions | MÁK online calculator on matching inputs; retain documented statutory deviations |
| Detailed (Részletes számítás) | Refine the baseline with additional usable PDF evidence and supported historical rules | Applicable legislation, independent examples and synthetic regression tests |

Show both results side by side when available, with the signed difference and
explanations of the earnings, contribution or day changes. Identical amounts
are possible; a detailed estimate is not necessarily higher or more accurate.
A match with MÁK's online calculator is not proof of an official award amount.

The calculated PDF result exposes per-amount evidence qualifications and a separate
statement-coverage scope. A known-earnings-only research amount, a deferred
benefit decision and a conditional scenario are not complete supported
estimates. See [PDF-RESULT-QUALIFICATIONS](PDF-RESULT-QUALIFICATIONS.md).

## Data policy

The intended public workflow starts with the available pension PDF and a
proposed commencement date, not a questionnaire about historical payroll.
Use explicit data first, then reliably derived information. Present-day choices
(e.g. future employment or earnings assumptions) are distinct from missing
historical facts; future projections are not implemented in this phase.

- Never require users to recall weekly hours, historical payment dates,
  contribution exemptions, primary occupations or missing payroll records.
- Preserve absent values separately from explicit zeros. Prefer authoritative
  reported contribution bases where their meaning and applicability are verified;
  avoid recalculating a transformation that was already applied.
- Apply a documented, legally and mathematically defensible approximation or
  baseline fallback only when it preserves the required input meaning. Identify
  the affected year, component and reason. A fallback is not evidence that the
  detailed rule was applied, and no assumption becomes a verified legal fact.
- If no defensible input or fallback is available, withhold the affected estimate
  and explain why; keep any independently valid other estimate. Do not turn
  unknown earnings into zero or ignore a year to produce a number.
- Parser/layout failures are not missing historical facts. Fix the parser or
  report that the layout is unsupported; never silently bypass structural checks.
- Current synthetic review and confirmation controls are development tools, not
  requirements for future applicants. Explicitly incomplete developer test runs
  may omit items but must remain labelled as non-estimates; they are NOT the
  planned simplified method.

### Document-neutral estimates (Phase 297)

The available numerical statement is an estimation input whether supplied
in an ÉRTESÍTÉS, HATÁROZAT or supported registry extract. Administrative
finality may matter to the authority but is not a preparation prerequisite
for our estimator. Equal supported numerical inputs receive equal treatment.
Preserve the reported entitlement starting point and independently determine
amount-specific service, divisor and ceiling days. Disclose material
inconsistencies and any defensible estimation assumption; do not silently
repair official data or treat a document title as evidence of a payroll rule.
This does not waive the data policy, structural checks or release gates.

## Architecture and phase 45 implementation

Keep a single statutory calculation engine (`pension.ts`, `net-earnings.ts`,
existing historical helpers). Preparation is separate from the engine: a
normalized source record set will feed two independently prepared input paths.
Both use the same commencement, service-time and entitlement assumptions.
The simplified method is the reference baseline; the detailed method is a
progressive refinement, not a second unrelated engine.

`src/estimates.ts` introduces the pure `calculateEstimates(baseline, plan?)`
comparison API. The caller must provide a complete, independently prepared
ordinary annual `PensionInput`; the baseline cannot contain reviewed
nonemployee components or distinct ceiling days. The existing engine still
validates inputs and applies its existing statutory rules, including the
minimum-pension exceptions that differ from the observed official calculator.
It does not guarantee universal MÁK parity or certify preparation provenance.

Without a plan, the baseline is calculated and the detailed status is
`not-prepared`. With a plan, each baseline earnings year must have exactly one
explicit decision, a nonempty reason and, where applicable, a full replacement
row of the same year:

| Status | Planned Hungarian display | Meaning |
|---|---|---|
| `pdf-data` | PDF-adatok alapján | Prepared from usable additional PDF information |
| `estimated` | Becsült | Replacement based on a documented assumption |
| `simplified` | Egyszerűsített | Retain the unchanged baseline row for a stated reason |
| `unavailable` | Nem számítható | No defensible fallback, no detailed result |

A missing decision is a preparation error, not an implicit fallback. An
unavailable decision preserves the baseline and withholds the detailed amount.
Invalid replacements fail validation rather than silently falling back. The
entire engine runs again for valid detailed replacements, including coverage,
annual notional tax, valorisation and final rounding; divisor changes are not
merely applied to the final denominator. The signed difference is calculated
from the two final rounded amounts. Inputs are not mutated. All statuses are
preparation metadata, separate from legal evidence levels V/D/U.

Phase 45 comparison limitations: one decision per annual earnings row, no addition/removal
of baseline years, no component-level status or automatic favourable-benefit
branch construction. A valid simplified baseline is required by this initial
API; independent detailed-only availability and branch-specific service or
supplementation inputs remain future work. No PDF-to-two-input preparation was implemented in phase 45; see the phase 46 baseline below. In particular, do not automatically collapse reviewed nonemployee
income into employee wages just to obtain a baseline, or label a previously
refined divisor as a MÁK baseline without evidence. The existing manual and
PDF development form still executes its single reviewed calculation unchanged;
its incomplete debug mode has been relabelled to avoid confusion. The UI
explained the planned two estimates rather than showing two unearned numbers.

## Phase 46: automatic record-only simplified baseline

`src/pdf/simplified-estimate.ts` adds pure `prepareSimplifiedPdf(review)` and
`estimateSimplifiedPdf(review)` entry points. The supported-layout review is the
only data source; neither function reads, writes or requires the editable test
form or per-year confirmations. Preparation returns annual provenance and
assumption codes even when no result can be calculated. A prepared input goes
through `calculateEstimates()` without a detailed plan; the detailed result is
`not-prepared`, not a duplicated baseline. Existing manual review remains
unchanged and separate from the new synthetic-only automatic preview.

This is a **conditional, reported-history-only scenario**, not a claim that the
PDF contains all relevant history or that it reproduces the official award.
Its default assumptions, visible before any use of the test amount, are:

- No further earnings or service outside the statement's covered dates,
  including the gap between the document end and commencement. No extrapolation
  of future earnings or service. A statement may cover only a selected period;
  this scenario can then understate or otherwise distort the award.
- A year with neither insurance nor earnings records and no other unresolved
  flags contributes no additional earnings in the scenario; it is not a
  certified zero. Distinguish `outside-document` from `no-records` within the
  document. A year containing any unresolved record is not an empty year.
- Use the extracted entitlement-service statement also as amount-service time
  (no proportional reduction); the supported parser does not yet extract a
  separate amount-service statement. The scenario assumes ordinary domestic
  old-age entitlement, no delayed-retirement increase or special regime.
- Apply existing ordinary annual netting, including blank optional bonus and
  tax-exempt cells interpreted as no reported additional amounts, not missing
  required regular wages. Retain the existing statutory differences from the
  MÁK online calculator.

The full ordinary annual candidates are reused unchanged (`reported`). A
boundary year with **only** a partial-document-year issue may additionally
use `documentCandidate` (`reported-partial-year`): the complete aggregate of
all supported records inside the statement, not a partial wage subset. All
other review issues still block that year. In particular, `partialCandidate`
from the incomplete debugging path is never used. No new contribution or tax
rules, historical classifications, ceiling assumptions or benefit exclusions
are introduced. Actual paid pension contributions do not replace notional
netting. The technical engine flag `historyConfirmed: true` applies only to
this fully specified hypothetical scenario, not to factual completeness of
an applicant's history.

Structural issues, a missing/conflicting statement, overlapping insurance,
service-total mismatch, statement end on/after the award, fewer than 15 service
years, or any unresolved earnings year withhold the amount. The half-coverage
requirement is checked without assuming pre-1988 earnings exhausted or
inventing supplementation dates. Engine rejection also withholds the result.
At this phase, 1992–93, above-cap years, nonemployee bases, concurrent
earnings, ambiguous classification and conditional benefits remained blocked
where the existing review flagged them. Phase 47 below extends only the
1992–93 simplified path. No historical questionnaire is introduced. This is narrow
engineering support based on existing ORD-01/02/05/06 and FAV-01/02 evidence;
no new legal evidence level or public release approval is claimed.

The PDF panel automatically shows the synthetic test amount (or blockers),
coverage, assumptions and annual preparation trace above the separate manual
debug controls. Changing the manual form does not change that PDF-only result;
changing commencement requires a new import as before. Reset removes the
result with the review. No new storage or network access. Four generated
career layout variants verify automatic and existing manual 274,490 HUF
checkpoints; the concurrent fixture still produces an unconfirmed divisor
draft but no automatic amount. These are local synthetic tests, not new
independent MÁK observations. Browser verification and broader source coverage
remain release gates.

## Phase 47: early aggregate ceiling baseline

MÁK's [earnings entry guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-a-kereseti-adatok-rogzitesehez)
explicitly separates January–February 1992 from March–December 1992 and
publishes aggregate ceilings of 750,000 HUF for the latter period and 915,000
HUF for calendar 1993. The [ceiling annex, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2F1.--sz.-melleklet---jarulekfizetesi-felsohatar)
identifies the January–February 1993 monthly / March onward daily transition.
The historical legal basis is [Act IX of 1992](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00),
§21 (T. §103/B(3)–(5)), §49(3) (750,000 HUF for March–December), and
[Act VIII of 1993](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00), the
amendment of T. §103/B and its March 1 commencement. The legislation uses
aggregate limits as well as monthly/daily references; it is not evidence that
each month's excess was necessarily lost in final annual payroll settlement.
No full historical amendment or payment-date audit is claimed here. MÁK's
[current pension methodology](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
confirms that only earnings within the applicable contribution ceiling enter
the pension calculation.

`src/pdf/early-baseline.ts` implements a **simplified aggregate scenario** for
2026 awards, not verified monthly payroll allocation or a new rate table.
Only complete, nonoverlapping ordinary employee earnings accepted by all
other annual review checks can enter this path; `early-ceiling` and the
optional boundary-year coverage issue are the only allowed flags. No unpaid
rows or positive alternative bases, profit sharing or exempt earnings.

| Period | Aggregate scenario |
|---|---|
| 1992 January–February | Uncapped; partial months allowed |
| 1992 March–December | 75,000 HUF per fully paid calendar month, at most 750,000 HUF |
| 1993 January–February | 75,000 HUF per fully paid calendar month |
| 1993 March–December | 2,500 HUF per supported paid day |

For 1993 sum the monthly and daily capacity once before capping annual
regular earnings (full year 915,000). For 1992 preserve explicitly separate
uncapped earnings; cap only the March–December aggregate. An unsplit row
crossing March 1 may pass unchanged only if *all* potentially capped earnings
(including other capped rows) fit the capped capacity. Otherwise do not guess
the split. Partial capped months and above-cap mixed regular/bonus allocation
remain blocked. Below-cap bonuses remain separate. Do not infer historical
payment dates, individual monthly earnings, or bases from actual pension
contributions. The supported paid periods supply the scenario's ceiling days;
this is not a general equivalence between ceiling and divisor days.

`early-ceiling-baseline` annual trace reports original regular/bonus sums,
ceiling, full months, daily-limit days, whether an unsplit 1992 row passed,
and the eligible amounts. The assumption is displayed in Hungarian. The
annual engine receives the scenario-normalised row with `capAlreadyApplied`
so it is not capped again; this technical flag does not certify the PDF or
turn the assumption into a verified historical base. The manual monthly
normaliser, prefill restrictions and detailed preparation remain unchanged.
The existing live split-1992 match concerns below-cap, already eligible
inputs only. New above-cap behaviour has local synthetic evidence, not a
live MÁK differential result. Test separately before broader release.

The fictional `--early-ceilings` integration PDF includes 1992 (100,000 HUF
uncapped and 800,000 HUF potentially capped), 1993 (950,000 HUF regular), and
the existing 20 ordinary career years. Expected eligible totals: 850,000 and
915,000 HUF, 8,036 divisor days and 327,105 HUF monthly test amount. This
fixture is independently invented, deliberately probing the cap, not a
real person's records. Generate and verify:

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --early-ceilings /tmp/synthetic-pension-early-ceilings.pdf
npm run build
node scripts/test-early-ceilings-pdf.mjs /tmp/synthetic-pension-early-ceilings.pdf
```

The synthetic-only release gate remains in force. Browser and independent
above-cap checks remain outstanding.

## Phase 48: primary workflow

The automatic PDF panel now precedes the collapsed manual developer tools.
Successful and unavailable automatic results are rendered separately from
manual review and calculation status. The existing annual confirmation guard
remains strictly a manual test guard. No new historical inputs are required
and no calculation methodology changes in this phase. See [UI-PREVIEW](UI-PREVIEW.md).

## Phase 49: ordinary daily-ceiling aggregate scenario (1994–2012)

For 2026 commencement dates only, `src/pdf/daily-baseline.ts` extends the
simplified preparation to ordinary regular-only employee income above the
annual daily ceiling. MÁK's [earnings entry guide, pp. 1–2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez)
lists all daily and full-year limits from 1994-01-01 through 2012-12-31 and
confirms abolition from 2013-01-01. The existing `dailyCeiling()` values agree
with every listed annual limit (including leap years); no rate table change.
Historical statutory support: [1993 VIII §29](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
replaced 1975 II §103/B(2),(4)–(5) from March 1993 with the daily 2,500 HUF
annual aggregate and exclusion of unpaid periods, including part-year
insurance; [1996 LXXXVII §12](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00)
replaced it for 1997 with 3,300 HUF and a no-contributory-income exclusion;
[1997 LXXX §24(2),(4)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
provides the annual daily-limit framework from 1998; the
[later text](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.58) also records
annual budget-law references and exclusions. These sources support the
narrow scenario, not an exhaustive audit of the intervening amendments or
transitional payment-date rules.

Only `mixed-ceiling` (the legacy review code also used for regular-only
above-cap years) and optional `partial-document-year` may be present. All
referenced records must be ordinary employee income, nonoverlapping, with
positive regular wages, no other nonzero monetary fields except actual paid
pension contribution (unused), no unpaid days, and full recognised insurance
intervals. Assume the unique paid calendar days are also ceiling days in this
narrow scenario, not that divisor days always equal ceiling days. Clip the
annual regular total once to daily limit × days; retain original amount,
limit, day count and capped amount in trace and show the assumption in the
Hungarian PDF panel. Multiple sequential rows are aggregated, not capped
individually. This is the existing engine's ordinary annual clipping approach
made available in automatic PDF preparation; it does not establish a verified
historical contribution base. `capAlreadyApplied` prevents double clipping.
The 1992–93 path, manual review, below-cap candidates and 2013+ treatment are
unchanged. Mixed above-cap earnings, reported separate bases, conditional
benefits, concurrent occupations, unpaid intervals in above-cap years and
unresolved primary occupations remain outside this extension. No new historical
questionnaire or independent MÁK result; no public release approval.

Tests cover all 19 annual limits, exact versus one-forint-above cap,
partial years, sequential records and blocked cases. The new independently
invented `--daily-ceilings` PDF includes ordinary 1994, leap-year 1996,
partial 1999, capped 2012 and uncapped 2013; expected 8,220 divisor days,
348,045 HUF test amount. Run:

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --daily-ceilings /tmp/synthetic-pension-daily-ceilings.pdf
npm run build
node scripts/test-daily-ceilings-pdf.mjs /tmp/synthetic-pension-daily-ceilings.pdf
```

## Phase 50: reported nonemployee bases in the unified era (D)

Tny §22(1)(b–c) treats insured pension-contribution earnings and prescribed
bases as potentially eligible income; the [MÁK pension calculation explanation](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
explicitly describes statutory bases for entrepreneurs. [Tbj 2019 CXXII
§§23,25](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0) and the
[MÁK annex 2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/2.-sz.-melleklet---levonando-jarulekok-szazalekos-kulcsai)
(2026 edition, table and footnote visually rechecked 2026-11-26) establish
the standard unified 18.5% deduction from 2020-07-01. Vhr §16(1–4)
requires eligible earning days and excludes certain suspension periods.
Existing ORD-05 evidence and caveats still apply; no new rate is introduced.

`reported-base-baseline.ts` supports calendar years 2021–2026 only (2020
transition intentionally excluded), for recognised insured company members,
primary company members and mandate records with positive, unmixed reported
contribution bases. Every earning day must match a fully recognised insurance
day of a compatible category, with no gaps, additional earnings, overlaps,
absences or conditional benefits. Multiple sequential eligible records are
summed. Generic sole-proprietor labels remain blocked because they do not
resolve KATA and other special regimes. Mixed salary/base years and older
regimes remain unresolved. The original source records and stricter manual
review are unchanged.

This is an explicit **standard-regime scenario**, not proof that the PDF
contains a legally verified common taxable base or that no special payment,
contribution, tax or suspension rule applies. Assume the reported base is
the pension-eligible taxable base, all covered days are earning days and
standard annual notional netting applies. The 18.5% rates coincide in both
existing engine paths; a runtime guard checks equality and absence of a
ceiling. The annual `regular` bucket is used for the taxable base, not to
reclassify the source as employee salary, and no reviewed-regime confirmation
or payment date is manufactured. The trace retains original category,
source references and base amounts; Hungarian output identifies the
reported base and states the assumptions. Actual paid contributions are
not used to infer rates or bases. The existing proportional-service
assumption remains a limitation. No user questionnaire. Independent MÁK
comparison for these inputs, authentic field validation and the complete
historical legal audit remain open; the synthetic-only gate is unchanged.

The `--reported-bases` fictional PDF replaces two years of the ordinary
career with a 2021 company-member base of 4,800,000 HUF and a 2024 mandate
base of 6,000,000 HUF. Expected 7,305 days and 280,120 HUF; the integration
test compares the complete result with an independently constructed annual
input, not an authority award. Run:

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --reported-bases /tmp/synthetic-pension-reported-bases.pdf
npm run build
node scripts/test-reported-bases-pdf.mjs /tmp/synthetic-pension-reported-bases.pdf
```

## Phase 51: reported nonemployee bases, 2013–2019 (D)

Extends the phase 50 record-only scenario to uncapped calendar years
2013–2019, for the same company-member and mandate categories and the same
complete matching insurance/earnings-day checks. The MÁK earnings entry
[guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez),
pp. 1–2 (images rechecked 2026-11-26), describes annual regular earnings,
entrepreneur earnings and the end of the ceiling on 2013-01-01. The
[MÁK 2026 annex 2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/2.-sz.-melleklet---levonando-jarulekok-szazalekos-kulcsai),
p. 1 (image rechecked 2026-11-26), lists 7% health, 10% pension and 1.5%
labour-market contribution for those years. Existing ORD-05 evidence
(Tbj 1997 LXXX §§19,25/A,27,29; see ORDINARY-INSURED-INCOME for the
amendments and exclusions) documents standard entrepreneur 18.5% and
insured mandate 17% rates for those same full calendar years.

The **simplified** baseline explicitly uses the ordinary annual 18.5%
deduction and notional tax, as a regular taxable input bucket, even for
mandates. The trace retains each source category, reported base and the
corresponding documented standard regime rate for comparison; the latter
is NOT a confirmed rate for the individual. Hungarian UI identifies a
possible difference and does not apply the alternative rate. This is a
methodological scenario consistent with the annual input design, not an
independently verified MÁK calculator result for nonemployee income. No
payment dates or reviewed regime confirmations are inferred; the detailed
estimate is not prepared. For 2021–26, the phase 50 equal-rate assumption
remains unchanged. The 2020 transition, all capped years through 2012,
generic sole proprietors, mixed salary/base rows, conditional benefits,
unknown categories, unmatched insurance and overlaps are still blocked.
No new deduction, PIT or rounding rule; existing award-date scope (2026)
and proportional service assumptions unchanged. Full effective-version
audit, special-regime/field validation and independent comparisons remain
open. No mandatory historical inputs or release approval.

Synthetic tests cover each year/category, the 2012 and 2020 exclusions,
sequential distinct categories and blocked ambiguous records. The fictional
`--historical-bases` fixture replaces two years in the ordinary career:
2013 company member, 4,800,000 HUF; 2019 mandate, 6,000,000 HUF. Expected
7,305 divisor days and 284,935 HUF simplified test amount; the mandate's
17% standard rate is informational. Integration compares an independently
constructed annual input to the actual imported result, not an authority award.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --historical-bases /tmp/synthetic-pension-historical-bases.pdf
npm run build
node scripts/test-historical-bases-pdf.mjs /tmp/synthetic-pension-historical-bases.pdf
```

## Phase 52: first automatic detailed refinement (D)

Reuse ORD-05 and ORD-10 for 2013-01-01 through 2019-12-31 (inclusive),
2026 commencement dates only. [Tbj 1997 LXXX §25/A(a)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.81)
excludes the insured persons in §5(1)(g) from the labour-market contribution;
§19 supplies the standard health and pension rates. See ORDINARY-INSURED-INCOME
for the documented effective intervals, amendments and exclusions. Tny §22(6)(a)
requires contribution netting using payment-time legislation. We have not
established a separately validated pension-specific example for this category.
The 17% rate is already in the reviewed standard regime table; no new rate or
change to the simplified annual convention is introduced.

`estimatePdfComparison` builds on exactly the phase 51 baseline checks. Only
supported positive reported mandate bases in 2013–19 are refined, assuming
standard insured mandate treatment, the stated income year is the payment year,
and no special base, exemption or transition applies. These are assumptions,
not confirmation from the relationship label. Other reported bases (including
sequential company-member records in the same year) retain the ordinary 18.5%
deduction. `assumedMandateBase` is a subset of regular gross, not extra earnings;
`netEarnings` accepts it only in uncapped 2013–19, with no bonus, exempt income,
reviewed components, cap overrides or synthetic supplement. Aggregate by rate,
round each contribution-reduced subtotal once with existing rational rounding,
and run the shared annual notional PIT, valorisation and final pension pipeline.
The output separately traces the assumed mandate gross, rate and contributions.
No fabricated `regimeConfirmed` or payment dates; the existing reviewed regime
contract and manual form stay unchanged. `calculateEstimates` rejects this field
in the simplified baseline. This is a narrow estimated scenario, not an official
reconstruction. Actual contributions are not used to infer rates.

Every other baseline earnings year gets an explicit `simplified` decision. The
UI shows two amounts, monthly difference, estimated years and fallback count;
without an applicable refinement it shows no second amount rather than duplicating
an estimate. If the detailed calculation fails but the baseline is valid, retain
the latter and mark the detailed result unavailable. Unresolved baseline years
still block both. Independent detailed-only availability and branch-specific
service and favourable-benefit treatment remain open. No manual historical
questionnaire and no change to the synthetic-only release gate.

Reuse the `--historical-bases` fixture (phase 51). Expected 284,935 HUF simplified,
285,200 HUF detailed, +265 HUF/month; 7,305 days in both. The 2019 base of
6,000,000 HUF has 4,980,000 HUF after assumed contributions and 4,233,000 HUF
net after notional PIT. Integration cross-checks the existing reviewed regime
engine on these independently invented inputs. Tests cover each supported year,
2012/2020/2021 exclusions, sequential mixed regimes, no refinement, gross
conservation, tax recalculation and malformed scenario inputs. This is local
synthetic evidence only; authentic field and legal validation, independent MÁK
comparison and browser verification remain outstanding.

## Phase 53: concurrent ordinary income preparation (D)

For 2026 commencement only, extend the uncapped standard-regime scenario to
2013-01-01–2019-12-31 and 2021-01-01–2026-12-31 (inclusive, before the award).
The 2020 transition, capped years, generic sole proprietors, unknown/mixed
categories, same-family overlapping insurance, bonus/exempt/profit-sharing
amounts, cross-year records, partial-document-year concurrent records and
conditional benefits remain unsupported. Sources and evidence: ORD-06,
ORD-09–11; Vhr §16(3) as documented in DIVISOR-DAYS, Tny §43(1) (2026-07-01
version [NJT](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.101), checked
2026-11-26) counts each service period only once. Tny §39 amount-specific
service reduction is not resolved by the union. No new historical rate or
statutory engine rule is introduced.

`annual-review.ts` retains the raw insurance-day sum and all manual warnings.
A separate `concurrentService` diagnostic computes the union of complete
recognised calendar intervals over the *entire* extracted history, including
pre-1988 records, and lists calendar years with overlaps. This is possible
only if every insurance interval is fully recognised. Automatic preparation
requires the union to equal the authority's recognised service total, no
other service or layout error, and a successfully prepared concurrent year
for every overlap; no fallback to wage-only or zero income in such years.
The authority's total remains the actual input, not a replacement service
adjudication. The amount-service-equals-entitlement assumption is unchanged.
Manual review and prefill remain separate and retain their prior guards.

`concurrent-baseline.ts` reuses `divisorDraft` to establish unique category/
date association for each ordinary source record and full day coverage.
Only employee regular salary and unambiguous reported bases of insured company
members or mandates are accepted. Distinct supported category families can
overlap; no inference of same-family relationship identity. The day-only draft
must actually identify concurrent days. An explicit no-pay interval outside
all other active relationships may be assigned to its unique owner and excluded
from the divisor; an absence during overlap or missing income is not inferred.
The simplified regular bucket is the sum of all reported salary and bases,
with the existing annual standard deduction (18.5%); source categories remain
unchanged. Divisor days count each eligible calendar day once, not the sum of
relationship durations. Source payment year, standard regime, eligibility of
the reported base and no special rules/suspension remain assumptions, not facts
established by PDF labels. The detailed plan refines only the mandate subset
in 2013–19 at the existing 17% assumed rate, rerunning the whole engine; all
other years retain existing inputs unless independently refined. Separate
ceiling-day allocation and historical 36-hour exemptions remain deferred.

The new full-career `--concurrent-career` fixture contains 20 ordinary career
years plus a 2,400,000 HUF mandate April–September 2019 and five explicit
nonconcurrent unpaid days in February. Service row sum 7,488, union and
statement 7,305; 2019 has 365 unique insured days, 183 concurrent days and
360 divisor days. Career divisor 7,300; expected 280,455 HUF simplified,
280,560 HUF detailed, +105 HUF/month. The old one-year `--concurrent` draft
fixture remains withheld (unsupported sole proprietor and insufficient service).
Local tests cover the supported years, regime boundaries, malformed/ambiguous
records, missing earnings and service mismatch. PDF.js integration compares
both estimates with independently assembled fictional engine inputs. Independent
MÁK/pension-authority comparison, authentic layout/field validation and browser
checks remain open. No new release approval or historical questions for users.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --concurrent-career /tmp/synthetic-pension-concurrent-career.pdf
npm run build
node scripts/test-concurrent-career-pdf.mjs /tmp/synthetic-pension-concurrent-career.pdf
```

## Automatic isolated GYES comparison (2026-11-26)

MÁK earnings and divisor entry guides prescribe omission of contributory
benefits and zero divisor days for a whole GYES year. The automatic baseline
now explicitly excludes a fully identified isolated 2021–2025 GYES year
while retaining recognised service. This does not certify zero source
income. The detailed scenario compares the same common ordinary history
(including supported mandate refinements) with and without the benefit,
using benefit-specific assumed netting. It reports both alternatives and
selects the higher final amount; identical simplified/detailed values can
be meaningful when exclusion wins. Multiple isolated GYES years leave the
simplified result intact but withhold detailed comparison. Ambiguous,
mixed, partial, missing-base and other benefit records remain unsupported;
no user reconstruction or independently reviewed flags are inferred.
See [FAVOURABLE](FAVOURABLE.md) and FAV-03 for sources, evidence and tests.

## Phase 55: additional isolated modern benefits

The GYES-only automatic preparation is now a shared isolated-benefit path.
It accepts full-year GYET (2021–25), full-year GYED (2021–24), and one isolated
ordinary jobseeker allowance record (1–90 days, 2021–25). The latter uses only
its recognised period, not a fictional whole year. See [FAVOURABLE](FAVOURABLE.md)
and FAV-04 for source evidence, guards and synthetic comparisons. The baseline
excludes both benefit amount and divisor days and retains recognised service;
the detailed estimate compares inclusion and exclusion using the category's
existing benefit-specific netting. Multiple isolated benefit years still have
no automatic detailed grouping. Mixed years, partial childcare years, generic
labels and 2025+ GYED remain unsupported. No new rates or user questions.

## Phase 56: sequential benefit and wage years

Supported 2021–25 benefit categories (GYED through 2024) can now have
sequential fully matched ordinary regular-wage records in the same calendar
year. The simplified estimate retains the wages and their days; the detailed
comparison recalculates both complete annual nets while retaining recognised
service. No overlapping or multiple benefit grouping, ambiguous sources or
manual historical reconstruction. See FAVOURABLE phase 56 and FAV-05 for
assumptions, legal evidence and synthetic validation.

## Next milestones

1. Extend the narrow automatic baseline to more PDF record types and verify
   field meanings, especially historical ceilings and eligibility; distinguish
   unavailable estimates from the record-only assumptions. Extract amount-specific
   service statements where supported and validate actual document coverage.
2. Derive detailed replacements and component-level provenance automatically
   where evidence allows; start with supported ordinary records and concurrent
   day calculations. Preserve explicit unresolved classifications, and avoid
   asking applicants to supply information not present in their document.
3. Compare reported pension bases against shared historical ceilings without
   unnecessarily reconstructing employer-level payroll allocation. Evaluate
   the availability and semantics of NYENYI/NAV-derived fields before adding
   historical rate rules. Defer 36-hour exemptions unless their relevance to
   pension netting and necessary inputs (or a defensible fallback) are established.
4. Extend the isolated benefit comparisons to mixed/partial years and other
   established categories only where both alternatives can be
   defensibly prepared; retain independent unavailable-result handling.
5. Complete independent legal, oracle, browser, privacy and release checks.
   The existing synthetic-only gate remains unchanged.


## Phase 58: 2020 nonemployee transition (D)

For 2026 commencement only, extend the unmixed reported-base scenario
(ORD-09/10) to 2020. The ordinary annual rate remains 18.5%. The standard
payroll rates for the supported insured categories are:

| Applicable ordinary regime (inclusive) | Company member | Insured mandate |
|---|---:|---:|
| 2020-01-01–2020-06-30, old law | 18.5% | 17% |
| 2020-07-01–2020-12-31, new law | 18.5% | 18.5% |

Sources checked 2026-11-26: [1997 LXXX, effective 2020-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.100),
§§5(1)(g),18(5),19(2–3),25/A(a); [2019 CXXII](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.3),
§§24–25,97,99–100; [MÁK annex 2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/levonando-jarulekok-szazalekos-kulcsai),
p. 1, image checked, both 2020 rows. The new law takes effect 2020-07-01;
§99 retains old-law rules for specified June income acquired by July 10,
and §100 covers retrospective insurance assessment and certain earlier-period
income. Under Tny §22(6)(a) pension netting depends on the applicable rates,
not the actual deductions shown on a payslip. The pandemic-related sector
relief in [61/2020 (III.23.) Korm. rendelet](https://njt.jog.gov.hu/jogszabaly/2020-61-20-22.2)
and [2020 LVIII](https://njt.jog.gov.hu/jogszabaly/2020-58-00-00.1)
for March–June is another exception to ordinary payroll. Its pension-specific
application and individual eligibility are not established here.

The PDF dates are **record periods, not verified payment dates**. In the
simplified mode use the complete reported annual base and 18.5% for all
supported sequential or single records, including a full-year unsplit
mandate. In the detailed mode assume old-law 17% only on separately reported
mandate bases wholly before July 1; assume ordinary 18.5% on the rest.
When any mandate record straddles July 1, retain the whole annual baseline;
no time-proportional allocation or partial guessed refinement. Display the
unknown allocation and the standard-regime assumption, including the absence
of special transition or pandemic relief. The actual paid-contribution cell
is not used to resolve it. Company members retain the equal standard rate.

`reported-base-baseline.ts` retains source periods and standard-rate hints
(null for a crossing mandate); all original matching, completeness and
category guards remain. `prepareDetailedPlan` sets `assumedMandateBase` and
`assumedMandatePeriod: '2020-H1'` for the separated old-law subset. The shared
`netEarnings` stage accepts the new marker only in 2020 with a valid subset
and existing restrictions; `calculateEstimates` rejects it in baseline
inputs. Aggregate and round each rate subtotal once with existing rounding,
then recompute annual PIT. No reviewed payment window or manual confirmation
is added; the reviewed regime allowlist, concurrent-2020 guard, generic sole
proprietor, mixed wage/base, special benefit and unpaid-period restrictions
remain unchanged. No mandatory historical inputs, no release gate change.

Synthetic integration: 2020 mandate bases 2,100,000 HUF for Jan–Jun (182 days)
and 3,900,000 HUF for Jul–Dec (184 days), other years as the ordinary career.
Simplified annual net 4,156,500 HUF; detailed annual net 4,183,275 HUF;
7,305 total days, 279,775 vs 279,860 HUF (+85/month). Tests cover split and
unsplit records, crossing with a separate H1 record, equal-rate company
members, distinct sequential categories, missing or overlapping periods,
invalid markers and annual tax recalculation. Independent official examples,
complete effective-version and special-regime audit, authentic field
validation and browser verification remain outstanding. Evidence D for the
standard-rate scenario; not confirmation of individual payroll or pension
netting in transitional cases.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --transition-bases /tmp/synthetic-pension-2020-transition.pdf
npm run build
node scripts/test-transition-bases-pdf.mjs /tmp/synthetic-pension-2020-transition.pdf
```

## Phase 59: reported nonemployee bases in capped years (1997–2012)

For 2026 commencement only, extend the simplified reported-base scenario to
1997-01-01–2012-12-31. The [MÁK earnings entry guide, pp. 1–2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-a-kereseti-adatok-rogzitesehez)
and [annex 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2F1.--sz.-melleklet---jarulekfizetesi-felsohatar)
(checked 2026-11-26, including page images) establish the daily and annual
ceilings and the simplified annual earnings input; MÁK's [amount guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
excludes earnings beyond the historical pension contribution ceiling. See ORD-05
for dated regimes, ORD-07 for concurrent exemptions and the earlier daily-ceiling
scenario for the historical statute references (1996 LXXXVII §12 for 1997;
1997 LXXX §24 and entrepreneur provisions for 1998–2012).

The generic PDF `Járulékalapot` column does not establish whether the recorded
amount is already capped, or whether the pension, health and other contribution
bases coincide. MÁK's [reporting guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-nyilvantartas/adatszolgaltatasi-kotelezettseg-teljesitese-a-nyugdijbiztositasi-igazgatasi-szervek-reszere)
confirms the 2010 NYENYI/NAV transition but does not establish field semantics
for this layout. A historical [2008 NAV guide](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2008%2F0853%2F0853)
(section 0853-10) distinguishes capped pension and uncapped health bases;
this is not evidence that the exported PDF field is universally capped.

Use the already supported company-member/primary-company-member/insured-mandate
categories, positive unmixed contribution-base records and matching fully
recognised non-overlapping insurance days. Assume the reported base is eligible
regular taxable income, all matched paid days are also ceiling days, and no
special regime, delayed payment, private-fund exception or missing income alters
the scenario. Compare the **sum** of reported amounts with daily ceiling times
unique matched days. Accept the amount unchanged at or below the aggregate cap;
reject above-cap records rather than silently clipping an ambiguous reported base.
`capAlreadyApplied` tells the engine to verify the scenario's aggregate instead
of clipping; it is not independent confirmation of payroll treatment. Preserve
raw base and source category and show cap/day/rate provenance. Do not derive a
base or actual deductions from the paid contribution field.

The simplified annual employee rate and tax engine are unchanged. Where ORD-05
has a full-year category-specific standard window, retain its rate as a hint
only; otherwise show the rate as unresolved (including partially audited 2009
and 2010 windows). No pre-2013 detailed refinement, no fabricated payment dates,
no generic sole-proprietor or JENYI support, no pre-1997 occupation selection,
no mixed salary/base or shared concurrent ceiling allocation. The manual review
workflow and release gates are unchanged. The new synthetic PDF (`--capped-bases`)
contains a 2008 company-member base of 7,137,000 HUF and a 2012 mandate base of
4,800,000 HUF; simplified 292,285 HUF, detailed not prepared. Unit tests cover
all 16 cap boundaries and partial/sequential records. Authentic PDF semantics,
independent MÁK comparison and legal validation remain outstanding.


## Phase 60: shared historical ceiling check for concurrent ordinary income

For 2026 commencement only, extend phase 53 to 1997-01-01–2012-12-31.
[1996 LXXXVII](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00), §12
(replacing T. 103/B(2)–(5), effective 1997-01-01), establishes a combined
pension contribution ceiling of 3,300 HUF/day. The amended pension earnings
provision also refers to combined eligible earnings after 1996. The original
[1997 LXXX §31(1)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
(effective 1998-01-01) and [2012 historical version §§24,31(2)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.62)
confirm the combined limit; §24 excludes periods without contributory income.
Sources rechecked 2026-11-26. Daily amounts use the previously checked MÁK
schedule (ORD-08/14); full intervening amendment/exception audit outstanding.

`concurrent-baseline.ts` reuses phase 53's service union reconciliation and
conservative owner matching. Require fully recognised insurance periods and
fully paid days in every active relationship, distinct supported category
families, no absence rows, no mixed money fields, no bonuses or conditional
benefits. Calculate one aggregate ceiling = daily limit times unique insured
days. Under the explicit fully paid scenario these days also serve as cap
and divisor days, but they are not generally interchangeable. Accept combined
regular earnings and reported contribution bases unchanged only at or below
this ceiling. No clipping, allocation among employers, deduction reconstruction
from paid contributions, or claim that the generic exported base is already
capped. `capAlreadyApplied` asserts only the scenario aggregate check. Standard
simplified annual rate; no pre-2013 detailed deduction or 36-hour exemption.
Existing uncapped and manual paths unchanged. Retain the simplified annual
input in any later detailed comparison. Trace and Hungarian explanation
identify the single shared cap and assumptions.

Unit tests exercise all 16 annual boundaries, one HUF above each limit,
partial-year unique days, absence and ambiguous overlap rejection, and
coexistence with an uncapped detailed refinement. Synthetic `--capped-concurrent`
fixture contains 2012 salary 3,600,000 HUF and concurrent mandate base
4,342,200 HUF, total 7,942,200 HUF (21,700 × 366), 183 overlap days.
Service row sum 7,488, reconciled service and divisor days 7,305;
simplified 291,215 HUF, no detailed refinement. Evidence D, not independent
pension validation. Authentic field semantics, special regimes, above-cap
allocation, absences, same-family overlap and 2020 concurrent transition
remain unresolved; synthetic-only release gate unchanged.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --capped-concurrent /tmp/synthetic-pension-capped-concurrent.pdf
npm run build
node scripts/test-capped-concurrent-pdf.mjs /tmp/synthetic-pension-capped-concurrent.pdf
```

## Phase 61: explicit 1996 primary-company-member base

See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md) and ORD-16. `reportedBaseBaseline`
now also accepts an explicit JEL-labelled 1996 reported base with fully matched
nonoverlapping company-member insurance and an aggregate ceiling check.
The `primary-jel-base` assumption records 11.5% simplified deduction, not the
10% historical standard rate. Do not infer eligibility from a generic company
member or JENYI label, and never select among competing pre-1997 occupations.
The fictional `--primary-jel` fixture yields 288,010 HUF; independent validation
and authentic field semantics remain outstanding.

## Phase 62: matched JENYI salary records

See ORD-17 and [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md). Narrow 1994–96
salary-shaped JENYI assumption: all earnings days match disjoint fully
recognised employee insurance, with no extra income or absences, and the
reported regular/bonus total fits the aggregate daily ceiling. Keep source
classification and show the `jenyi-salary` assumption; no claim that
primary status or actual contribution treatment has been verified. No
manual historical questionnaire, new detailed rule or change to release
restrictions. Synthetic `--jenyi-career`: 287,475 HUF simplified.


## Phase 63: early matched JENYI

ORD-18 extends the phase 62 salary-shaped assumption to March 1992–1993,
using the same early aggregate ceiling helper as phase 47. Separate
uncapped January–February 1992 ordinary wages are accepted unchanged;
JENYI labels before March, partial capped months and above-cap totals
remain blocked. No allocation, manual questionnaire or new detailed
refinement. Fictional `--early-jenyi`: 327,400 HUF, 8,036 divisor days.
See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md) for limitations.


## Phase 64: early explicit JEL

ORD-19 extends the narrow reported-base assumption to 1992–95. A separate
company-member ceiling applied in January–February 1992 (20,000 HUF per
complete month), unlike ordinary wages. Require separate reported periods
around March 1 and independently check their aggregate limits. 1993 uses
the existing MÁK-style aggregate ceiling, 1994–95 the daily limit. No partial
capped months, invented allocations or clipping. The 1989–91 amendment audit
remains open. See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md) for evidence,
limits and fixture. Synthetic `--early-jel`: 356,900 HUF, 8,766 divisor days;
no new detailed refinement, user questionnaire or release approval.


## Phase 65: earliest explicit JEL

ORD-20 extends the narrow reported-base scenario to July 1989–1991.
Use the 20,000 HUF complete-month ceiling (240,000 for a full year),
only one fully matched company-member insurance interval per year.
No clipping, partial months, invented allocations or historical questionnaire.
Annual baseline deduction unchanged; no detailed rate refinement. See
[PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md) for the legal chain and limits.
Synthetic `--oldest-jel`: 300,490 HUF, 8,219 divisor days. Release gate unchanged.


## Phase 66: pre-KATA sole-proprietor reported bases

ORD-21 extends the capped reported-base scenario to exact `self-employed`
(egyéni vállalkozó) labels for 1997–2012 inclusive, for 2026 commencement only.
This supersedes earlier generic sole-proprietor exclusions only in this narrow
scenario. Both tables must identify sole proprietorship, with fully recognised,
disjoint insurance periods and positive base-only earnings covering exactly the
same days. No other category, benefit, absence, overlapping income or unaccounted
insurance day in that year. Use the existing daily pension ceiling times those
matched days as an aggregate scenario check (not a reconstruction of monthly
settlements); preserve reported bases at or below it, otherwise withhold. Use
existing simplified annual deductions; the source category is not reclassified
as wages and standard entrepreneur rates are informational only. The detailed
path retains the baseline for these years. No inference of actual contributions,
tax regime, or primary occupation, and no new historical questions for users.
See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), phase 66, for evidence
and unresolved questions. Synthetic `--sole-proprietor-bases`: 286,745 HUF,
7,305 divisor days; no release approval.

## Phase 68 — proportional service time

Both automatic methods now share a narrow assumed proportional-service preparation, with unchanged entitlement and divisor days. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) for the applicable 2017–19 and 2021–26 matched whole-month employee scenario, MÁK worked example, exceptions, fallback and release limitations. Other periods retain the earlier no-reduction assumption.

## Phase 69 — partial-month and sickness service

The shared amount-service preparation now covers matched ordinary employee periods in 2014–19 and 2021–26, using monthly minima for full paid months and 1/30 per partial paid day. Exact recognised ordinary sickness days are added back at full value; generic absence labels retain the previous fallback. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) for the MÁK 2014 worked example, scope and rational rounding decision. Entitlement and previously prepared divisor days are unchanged. No historical input is requested.

## Phase 71 — historical proportional service

The shared amount-service preparation now covers 1997–2019 and 2021–2026 in the existing narrow matched employee scenario. The 2026 award rule explicitly reaches back to 1997; historical minimum wages for 1997–2013 were checked against KSH. The same full-time exception uncertainty, recognised sickness, partial-month arithmetic and fallback rules remain. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 71. Synthetic historical-service fixture: 230,240 HUF, 7,670 entitlement/divisor days and 7,124 amount-days. No release approval.


## Phase 72: 2020 ordinary proportional service (D)

Both modes now apply the existing matched-wage proportional service assumption to ordinary employee periods ending no later than August 31, 2020. Pandemic payment relief preserves benefits under the cited primary legislation. September onward introduces a distinct contribution-floor complication; no monthly top-ups inferred, existing no-reduction fallback retained for 2020 periods crossing or following the boundary. The post-2020 wage-as-base assumption requires further audit. KSH is a supporting statistical cross-check only. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 72. No change to pension netting or release status.

## Phase 81: partially recognised insurance

See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md) for the narrow 2013–2019 ordinary unpaid-leave reconciliation scenario, separate service and divisor counts, safeguards and remaining evidence gaps. No automatic allocation of an unexplained service deficit. Synthetic-only gate unchanged.

Phase 82 extends the ordinary reported and reported-partial-year candidate paths to explicit 1988–90 exempt bonuses accompanying positive regular wages. The engine is unchanged; unresolved later or standalone awards still withhold the baseline. See [EXEMPT-BONUSES](EXEMPT-BONUSES.md).

Phase 83 withholds both estimates for unresolved same-family overlapping earnings, including equal-looking records; the incomplete manual review preview also cannot omit such a year. Existing independently supported distinct-family concurrent paths remain unchanged. See [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md).

## Phase 86 — recognised service without earnings

A complete ordinary sickness year in 2013–2019 can now be prepared as `full-year-sickness` with a separate trace, no earnings row and no divisor days, retaining the authority's recognised service in both methods and in the half-coverage test. Exact dated and counted absence rows must exhaust the year without overlaps or gaps; no nonzero monetary fields or other relationships. A matching explicit zero wage row is optional. This is a narrow record-only assumption, not a general missing-income fallback. See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md), SRV-07. No engine or release change.

Phase 88: `passive-sickness` and `mixed-passive-sickness` retain already recognised passive service, with zero earnings/divisor for the benefit and optional separate ordinary wage row. Only the exact disjoint, below-ceiling, no-proportional-reduction wage scenario is supported; see [PASSIVE-SICKNESS](PASSIVE-SICKNESS.md).

Phase 90: the existing `partial-insurance-baseline` uses the paid-period minimum wage and, under the disclosed Tny §39 applicability assumption, reduces only remunerated recognised days. Both modes use the same authority entitlement, adjusted amount-service, unchanged wages and divisor. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).

Phase 92: `reported-base-baseline` can now carry a shared proportional service trace for one exact matched, fully recognised ordinary mandate in 2013–2019. Both estimates retain the same base and divisor; the detailed 17% assumption affects only netting. Other prepared mandate years explicitly retain the unresolved no-reduction fallback. See SRV-13 and [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md).

Phase 93 identifies already supported nonoverlapping ordinary company-only reported-base years (2013–2019) as outside Tny §39(1), conditional on ordinary insured classification (`ordinary-company-service`). No numerical change; special regimes, contribution obligations and other years retain prior assumptions/guards. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), SRV-14.

Phase 94: for already prepared 1997–2012 sole-proprietor-only years, disclose the conditional statutory exclusion from Tny §39(1). No numerical change. Generic sole proprietorship from 2013 remains unresolved because KATA cannot be distinguished; block partial/incomplete-mode omission as well as automatic preparation. Explicitly reviewed synthetic manual drafts remain unchanged. See SRV-15 and ORDINARY-INSURED-INCOME.

Phase 95: explicit KATA evidence blocks automatic and incomplete review; published monthly base reference is diagnostic only. No ordinary netting or inferred paid months. See [KATA](KATA.md).

Phase 96: MÁK earnings-entry guidance supports KATA statutory benefit bases as regular gross for the simplified method. Diagnostic full-year netting reuses existing rates, with the unscaled divisor. No automatic import, detailed deduction validation or new rate. Pending oracle cases hold service fixed; see [KATA](KATA.md), ORD-29.

Phase 98: explicit agricultural producer evidence blocks both estimates and incomplete preparation; a separate research-only confirmed-base proportional reference is not connected to PDF preparation. See [AGRICULTURAL-PRODUCER](AGRICULTURAL-PRODUCER.md).

Phase 102: exact disjoint historical GYES and ordinary wages (1998–2000) may use the MÁK exclusion-only baseline with unchanged below-ceiling wages and wage-only divisor. Retain recognised service and existing disclosed mixed-benefit amount-service assumption. Included historical netting and thus the detailed favourable estimate remain unavailable (FAV-06). Unknown labels and missing ordinary earnings remain blocked. See [FAVOURABLE](FAVOURABLE.md).

Phase 103: `historical-benefit-only-exclusion` supports fully reconciled benefit-only service in 1990–1992 (historical unemployment allowance) and 1997–2000 (GYES/GYED); generic employment requires complete explicit benefit-row day coverage. Missing benefit amounts remain unknown and are not necessary for exclusion-only calculation. Preserve service, no earnings row or divisor, no included netting. The isolated 1994–1996 sole-proprietor path additionally accepts a single exact partial-month base within conservative monthly/daily aggregate guards. See FAV-07 and ORD-32.

Phase 105 adds an opt-in incomplete historical known-earnings-only **development scenario**, not an automatic fallback or a complete simplified estimate. Whole missing-earnings years in 1988–1996 can be explicitly confirmed only under narrow ordinary employee/service reconciliation guards. Retain the service statement; do not manufacture wages or divisor days. All other blockers and half-coverage remain in force. See [MISSING-EARNINGS](MISSING-EARNINGS.md); no legal validation or release-gate change.

Phase 106 recognises the broad historical unemployment-benefit service designation separately from the specific allowance. For the existing 1990–1992 exclusion-only window, exact broad service evidence is compatible with contained explicitly identified unemployment-allowance payments or absent benefit payment records. No ordinary wages are discarded and no actual benefit subtype, amount or included netting is inferred. See [FAVOURABLE](FAVOURABLE.md), FAV-08.

Phase 107 adds a separately confirmed 1996 sequential JENYI/JEL development scenario. Both reported amounts enter the annual taxable input; only their recorded disjoint earning spans enter the divisor, while all recognised service remains. The uncovered company days are unknown, not verified zero or legally excluded earnings. See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md), ORD-33. No default automatic fallback, new rate, or detailed comparison; half-coverage and remaining blockers still apply.

Phase 108: explicit `mixed-1998-scenario` for a narrowly matched full-year
employee with disjoint GYES/wages partition and contained mandate. Retain all
recognised service, exclude GYES, use wage divisor once and conditionally cap
combined regular gross using wage days. Not verified eligibility or settlement;
only the simplified development test with per-year confirmation is available.
See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md), ORD-34.


## Phase 111 — authentic conditional milestone and detailed development sequence

The first user-reported exact MÁK match using the phase-110 private helper is recorded without personal inputs or amounts in [ORACLE-TESTING](ORACLE-TESTING.md). It checks the final simplified result for the prepared inputs, not the statutory validity of the preparation. The conditional scenarios still require explicit acceptance and remain separate from automatic preparation. No detailed result has been validated for that history.

Prioritise the following next steps:

1. Establish a conditional ordinary-detailed development path. Currently the conditional UI uses `estimateSimplifiedPdf`, whereas `estimatePdfComparison` does not accept scenario confirmations. Reuse the same prepared input, accepted scenarios, service durations and baseline rows for a comparison; do not make a second independent preparation with different assumptions. Preserve the baseline result even when a detailed refinement is unavailable. Label any ordinary-only refined amount as conditional and incomplete with respect to historical benefits and unresolved income rules; never present it as the completed detailed estimate. Test combined confirmations, rejected/unused confirmations, baseline equality, and independent detailed failure.
2. Inventory the actual supported ordinary-income refinements and outstanding historical entrepreneur, JENYI/JEL and mandate rules. Apply only independently documented rates and bases; keep a per-year trace of retained baseline components and why. Do not infer the original taxable pay, payment dates or historical contribution settlement from paid pension contributions alone.
3. Research historical GYES/GYED and unemployment included netting, including the distinction between historical tax reduction and exemption; establish the legally required grouping of benefit and concurrent earnings/day alternatives. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md) and [FAVOURABLE](FAVOURABLE.md). Missing benefit amounts remain unknown; a known-earnings-only branch cannot establish that the omitted branch is less favourable.
4. Verify the missing ordinary wages, sequential historical mixed income and concurrent historical mandate/cap assumptions before promoting a conditional path to automatic preparation. Validate each new detailed rule with independently invented cases and seek independent official worked examples; the MÁK form does not represent every detailed rule.

The project remains a synthetic-only public development preview. No engine, UI or release-gate change in phase 111.

## Phase 112 — conditional ordinary-only comparison

`estimatePdfComparison(review, confirmedScenarioYears)` now uses the same successful preparation as the simplified-only path. The default empty selection does not unlock any scenario. Only an actually prepared conditional year selects the new `conditional-calculated` result; an unused selection does not establish evidence or change a normal comparison. All existing service/coverage/unsupported-year gates remain in force. The private MÁK export still invokes the unchanged simplified-only calculation.

Reuse `prepareDetailedPlan` and the existing 2013–2019 and separated 2020 H1 mandate assumptions (including their original limits); no new contribution rule, earnings, dates, rate, ceiling or service reduction. Every prepared earnings year receives a decision, with explicit reasons for retaining conditional sequential JENYI/JEL and mixed wage/mandate/GYES inputs. A known missing-wage year remains without an invented row. Both ordinary branches have the same baseline earnings/day selection and service parameters. A detailed engine rejection leaves the exact simplified amount intact and reports the detailed result as unavailable.

In this conditional checkpoint, defer **all** favourable-benefit alternatives, even a modern individually supported benefit, because this is an ordinary-only comparison and the whole-career grouping has not been resolved. `deferredBenefitYears` lists every benefit-baseline, mixed-benefit-baseline and mixed-1998-scenario year (including historical records without complete reported amounts). The separate Hungarian conditional heading and incomplete-result warning disclose this; the per-year decisions list both applied refinements and retained baseline fallbacks. If no refinement applies, the second result equals the baseline and the interface says why, rather than suggesting independent confirmation. The existing unconfirmed/ordinary comparison and its supported single-benefit alternative remain unchanged.

Synthetic regressions cover combined confirmations, shared service and divisor (including an existing proportional reduction), baseline/audit/export equality, multiple historical and modern deferred benefits, no-refinement equality, unused/insufficient confirmations, unresolved additional years, baseline failure and separately forced detailed failure. No private data or new evidence ID; authentic detailed output and interactive visual checks pending. This is not a full detailed pension estimate; legal evidence levels and synthetic-only release gates remain unchanged.

## Phase 113 — first historical entrepreneurial detailed refinement

The authentic conditional comparison was reported to display equal simplified and detailed amounts at phase 112; no private data recorded. The next comparison uses the documented standard 10% rate for the supported isolated 1995/96 entrepreneur bases and the JEL portion of the confirmed sequential 1996 scenario only. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md), ORD-35. The wage and bonus portions, annual PIT convention, selected scenarios, deferred favourable-benefit years, coverage, service, gross amounts, divisor and cap assumptions remain unchanged. Annual detailed decisions display the assumed deduction and amount. No independent detailed oracle result or release approval.

## Phase 114 — standard 1998 mandate refinement

The phase 113 authentic conditional comparison was reported to show a nonzero difference, with the simplified result unchanged; no private values recorded. The next refinement uses the existing 10% standard nonemployee rate for the distinct mandate subset in the selected mixed 1998 scenario only if its combined ceiling did not reduce the reported bases. Unknown working hours: assume no exemption under old Tbj §32 (7% alternative remains research only). See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md), ORD-36. If the combined cap clipped income, retain the baseline without inventing allocation. Both branches retain their shared original gross, days, service and benefit exclusions; the 1998 annual detailed decision identifies the assumption and contribution trace. Synthetic tests only; no independent legal/numerical validation or public release change.

Phase 115: the conditional detailed panel optionally exposes separate annual GYES research alternatives for fully reported, disjoint, below-ceiling 1998–2000 cases. The candidate reuses detailed wage netting and recalculates combined annual PIT under an explicit provisional historical credit convention. Both monthly amounts, all deferred benefit years, preparation, service and export remain unchanged; no benefit grouping or selection. See [FAVOURABLE](FAVOURABLE.md), FAV-09/BEN-05.

Phase 116 adds a read-only conservative benefit upper-bound diagnostic to the
conditional ordinary comparison, after the detailed excluded calculation. It
compares assumed full gross (without deductions) and disjoint extra days against
the excluded average; all-year bounds require complete inputs. No selection or
change to either amount, baseline export, deferred years, or release gates.
See [FAVOURABLE](FAVOURABLE.md) phase 116 for the proof and limitations.

## Phase 128 — roadmap reassessment and isolated historical reported bases

After phases 116–127, the benefit work has useful exclusion bounds, partial
financial coverage and evidence-recovery diagnostics, but it does not select
benefits or complete the detailed estimate. FAV-02 (legal grouping), actual
missing earnings and reliable gross/payment-day evidence are separate blockers.
Do not treat more sensitivity calculations as completion or automatically
promote a bound based on an unverified payment ceiling.

Review of the actual `prepareDetailedPlan` branches and existing ORD-05/14,
ORD-35/36 reveals a more tractable gap: the capped ordinary reported-base
preparer already retains the individual source category and standard-rate
window but most pre-2013 cases use the simplified employee rate in both modes.
Phase 128 reuses the already documented standard contribution regimes in a
strictly isolated reported-base year. It does not introduce a legal rate or
change the reviewed-regime allowlist.

| Priority | Remaining issue | Next action |
|---|---|---|
| 1 — implemented subset | Capped isolated nonemployee income with a documented differing standard rate | Apply the explicit standard assumption, keep the same eligible gross and days, rerun annual tax and the pension engine. |
| 2 | Part-year regime windows, notably 2009 and 2010; sequential and concurrent historical ordinary income | Audit payment-date transitions and distinct bases/cap allocation before extending. Do not prorate an unsplit source or infer a weekly-hours exemption. |
| 3 | Missing ordinary wages and incomplete sequential historical records | Obtain authority/evidence clarification; retain the explicit incomplete development scenario and distinguish it from a completed estimate. |
| 4 | Historical favourable benefits | Pursue actual missing financial evidence and authoritative grouping interpretation; reuse existing bounds only when all premises are established. |
| 5 | Broader deployment | Independent detailed examples, authentic layout/field validation, unsupported EKHO/KATA/producer/casual regimes, browser/accessibility/privacy and award-year audit; keep release gates. |

The priorities are engineering priorities, not a measured ranking of pension
impact for any individual. The currently supplied archive contains no private
registry PDF; no personal history is used in this change.

The new detailed `assumedHistoricalRegime` is available only for an existing
`reported-base-baseline`, 1997–2012, with a single source category (multiple
matched, disjoint rows of that category allowed), positive and unchanged
reported gross, no bonus/exempt income, unchanged aggregate ceiling, matching
ceiling/divisor days and a documented full-calendar-year standard regime whose
rate differs from the baseline. The source span need not cover the whole year;
all recognised days of that year must already be accounted for by the baseline.
No `regimeConfirmed` is manufactured. The source dates are not payment dates;
standard regime, common eligible base, payment year and absence of concurrent
occupation, exemptions or special bases are assumptions. Retain the existing
notional tax and credit convention and all original service assumptions.

The engine checks the marker, year, full-year regime, distinct rate, cap and
non-mixing constraints; the preparation layer checks source evidence. The
simplified comparison rejects the new marker, and its inputs, export and amount
are unchanged. The ordinary detailed result can rise or fall. Concurrent,
mixed, equal-rate, unsupported and transitional cases retain the prior path.
Conditional benefit exclusions, legal grouping, missing-wage confirmations,
coverage rules and the synthetic-only public gate remain unchanged. See ORD-37.

## Phase 129 — existing partial-year standard contribution windows

ORD-38 extends ORD-37 for fully matched isolated 2009 H1 entrepreneur and
2010 January 11–December 31 mandate source intervals only. See
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) for historical sources,
exact windows and assumptions. All source rows must lie inside one supported
window; the engine requires a separate partial-window marker and a feasible
number of divisor days. This is a conditional payment-window assumption,
not a verified payment date. A crossing row or a mixture of supported and
unsupported rows retains the entire annual baseline. No rate extrapolation,
pro rata allocation, change to reported gross, cap, service, divisor,
simplified inputs or MÁK export. The 2009 H2 levy threshold and 2010 old-law
payments remain unresolved; mixed/sequential category netting is not added.
No change to conditional benefit exclusions or release gates.

## Phase 130 — same-rate sequential historical relationships

ORD-39 extends ORD-37 only to an existing `reported-base-baseline` with
both company-member and mandate source rows in 1997–2004. Complete disjoint
matching coverage, positive unchanged gross, unchanged cap and identical
full-year documented standard rates are required. The detailed scenario
applies the common rate to the whole annual gross with one rounding; it
makes no allocation of contributions across rows. The assumption marker
is separate from independently reviewed income. See
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 130 for source
chain, rounding limitation and exclusions. Different-rate, partially
supported and concurrent cases retain their existing handling; no mixed
sole-proprietor baseline is introduced. No simplified preparation/export,
service, divisor, coverage or favourable-benefit change. Evidence D only;
independent legal/numeric validation and release gates remain outstanding.

## Phase 131 — different-rate sequential historical relationships

ORD-40 extends ORD-39's disjoint matching pattern to 2011 and 2012 only.
A separate assumption marker records the mandate subset of unchanged annual
reported gross; the remainder is company-member gross. Apply the existing
standard rates (17.5%/16% in 2011, 18.5%/17% in 2012), aggregating and rounding
once per regime before the existing shared annual PIT and valorisation.
Display both contribution traces. No independently reviewed income flags,
new payment dates, change to cap, gross, divisor, service, coverage, benefit
exclusions, simplified input or MÁK export. No concurrent, mixed sole-proprietor
or other unsupported transition case is enabled. See
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 131 for source
chain, rounding, assumption scope and tests. Evidence D; independent
validation and all release restrictions remain outstanding.

## Phase 132 — standard concurrent historical wage and mandate

ORD-41 extends only the existing capped `concurrent-baseline` for 2011/12
with complete matched paid periods, distinct positive wage and mandate bases,
no other nonemployee base and no clipping or unpaid days. Use one explicit
standard mandate subset marker; the wage remainder retains the baseline
rate. Aggregate each category before rounding and combine before annual
notional tax. Disclose the unknown 2011 36-hour cash-health exemption and
2012 old-law payment transition rather than assuming either applies. No
new eligibility, cap allocation, amount-specific service, coverage or
benefit rule. The existing simplified input and MÁK export are unchanged.
See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) phase 132 for the
historical source chain and limits. Evidence D only; release gates unchanged.

## Phase 133 — early historical concurrent wage and mandate

ORD-42 extends the ORD-41 conditional standard-rate refinement to 1997–2004
with the same complete, non-clipped matched wage/mandate and unique-day
requirements. The new explicit marker is limited to these eight years.
The existing 1998 conditional benefit marker remains separate. No inferred
36-hour exemption: disclose unknown hours and pension-specific treatment of
the entire personal health component, and the 1997 payment transition.
No change to simplified input/export, benefit exclusions, service or release
gates. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) phase 133.

## Phase 134 — isolated historical mandates, 2005–2009

ORD-43 fills the five-year mandate gap in the existing isolated standard
reported-base refinement. The 2006 pension-specific health deduction under
Tny §22(7) is 4.6%, not an average of inferred payroll months. Both separate
Flt levies are excluded under the standard mandate assumption. July 2009
entrepreneur rate changes do not split the mandate deduction. The existing
2010 post-January-10 mandate window is unchanged. No new concurrent or
sequential mixed-rate scenario. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md)
phase 134 for sources and limitations. Simplified calculation, MÁK export,
service, coverage, benefit exclusions and public release gates unchanged.

## Phase 135 — concurrent historical wages and mandates, 2005–2009

ORD-44 extends ORD-41/42 to the five existing ORD-43 full-year mandate
windows, with the same distinct, complete non-clipped bases and unique-day
requirements. The explicit assumption marker is restricted to 2005–2009.
The 2006 Tny §22(7) override is applied once per category; payroll exemption
changes are disclosed, not inferred or time-prorated. The July 2009
entrepreneur transition is irrelevant to standard mandate rates. No change
to the 2010 fallback, other mixed categories, simplified inputs/export,
service, coverage, benefit exclusions or public release gates. See
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) phase 135.


## Phase 136 — isolated historical entrepreneurs in 2006

ORD-45 extends the shared standard entrepreneur window to the entire 2006
payment year: 17.1% (8.5% pension + 4.6% Tny §22(7) health + 4%
entrepreneur levy). The existing isolated reported-base path applies it
conditionally to complete, non-clipped common bases without assuming a
monthly allocation. No sequential or concurrent entrepreneur extension.
Simplified input/export, service, coverage, benefit exclusions and public
release gates remain unchanged. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md)
phase 136 for primary sources and exclusions.

## Phase 137 — different-rate sequential historical relationships, 2005–2008

ORD-46 extends ORD-40 to four existing full-year rate pairs from ORD-43/45
and earlier entrepreneur research. Both reported bases must be complete,
nonoverlapping and unchanged by the aggregate ceiling. Separate regime
rounding precedes one annual notional tax calculation. The 2006 statutory
health override is disclosed for both categories. No new rates, payment
windows, cap allocation, concurrent or sole-proprietor mixed case. 2009/2010
fallback, simplified inputs/export, service, benefits and release gates
unchanged. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) phase 137.

## Phase 138 — sequential wage and insured mandate, 1997–2012 except 2010

ORD-47 adds a previously unsupported simplified source shape: complete,
nonoverlapping wage and mandate periods with distinct positive bases that
fit the aggregate cap unchanged. The simplified input uses the combined
base and employee rate, the detailed input uses separate standard deductions
before annual notional PIT. Both retain recognised service for the affected
year as an explicit fallback for unresolved mixed proportional service.
No new rates, payment-date inference, 2010 transition, benefit rule or
release approval. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md)
phase 138. Existing prepared estimates and export semantics are unchanged.

## Phase 139 — sequential wage/mandate amount-service refinement

SRV-20 supersedes the phase 138 service fallback only for one exactly matched
ordinary relationship of each kind in 1999–2009 and 2011–2012. Both modes
use the sum of separately calculated amount-days; eligibility/coverage service,
earnings and divisor remain unchanged. The MÁK export uses the resulting
completed amount-years. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md)
phase 139 for assumptions and unresolved grouping/rounding validation. Other
sequential shapes and all concurrent cases retain their explicit service
fallbacks. No change to release gates.

## Phase 140 — isolated historical mandate amount-service refinement

SRV-21 extends the phase 92 isolated mandate service scenario to 1999–2012,
including already prepared 2010 income independently of the netting transition.
Both modes use the revised amount-days when prepared, and MÁK export uses
completed amount-years. No changed earnings, divisor, entitlement, coverage,
netting, or benefit selection. Other source shapes, 1997/98 and 2020 onward
retain their explicit service fallbacks. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md)
phase 140. Independent validation and public release gates unchanged.

## Phase 141 — ordinary mandate amount-service refinement, 2020–2025

SRV-22 extends the exactly matched isolated mandate scenario through 2025, including an unsplit 2020 base independently of netting allocation. Do not apply the employee contribution floor to ordinary mandates. Both modes where prepared and the private MÁK export use revised amount-years; entitlement, earnings, divisor, coverage and benefit selection are unchanged. Split and ambiguous records and all 2026 mandate service cases retain the prior fallback; the new long-term category requires separate legal and source-field verification. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 141. Public release gates unchanged.

SRV-23 extends the exactly matched isolated ordinary mandate amount-service scenario to 1997 (in addition to 1999–2025) under the original pre-Tbj classification and service rules. Both prepared modes and private MÁK export use revised amount-days; entitlement, earnings, divisor and coverage unchanged. The 30% aggregate guard remains a preparation restriction rather than a claimed historical eligibility test. 1998 retains the explicit fallback pending original wage decree evidence; mixed, split and 2026 cases unchanged. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 142; release gates unchanged.

Phase 143 (SRV-24) extends isolated ordinary mandate amount-service to 1998, completing the conditional general-reference window 1997–2025. The original decree is now checked; sector-specific applicability remains unresolved. Both modes and private MÁK export use revised amount-service; all other calculation inputs and mixed/split/2026 fallbacks remain unchanged. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md).

Phase 144 (SRV-25) extends the exact matched isolated ordinary mandate amount-service assumption to 2026 income before award. Both modes and MÁK export use revised amount-days; no other calculation inputs change. Explicit long-term mandate remains unsupported; the ordinary label is a conditional classification, not proof of registration status. See [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md) phase 144. No release approval.

## Phase 156 — recent employment supplement (2026 award tests)

`pdf/recent-employment.ts` adds an explicit scenario, not reconstructed registry
data. A valid prepared PDF-only result remains the baseline. For ordinary
insured employment during 2025-01-01–2026-12-31 before a supported 2026
commencement, accept one continuous relationship, represented by adjacent
complete calendar-month intervals with constant monthly gross earnings and
1–8 daily hours. Hours changes do not imply a new insurance relationship.
The user explicitly assumes ordinary fully paid employment and a gross wage
that is the complete pension-contributory base, with no bonuses, special
regimes, concurrent income, benefits, unpaid days or other absences. Require
monthly gross at least 30% of the general minimum and at least the
8-hour prorated general minimum for the supplied hours; these are conservative
scenario guards, not eligibility or employment-law adjudication. Do not
construct an employer-paid contribution floor, guaranteed wage minimum,
shorter statutory full-time exception, or actual payroll calculation.

Only entirely document-external calendar years are eligible; no merge with a
PDF boundary year even if there is a known unreported tail. Validate exact
months, disallow overlaps, intervening gaps and months touching or after award,
and aggregate gross and earning days by calendar year. Use the existing
`wholeMonthService` / Vhr §56 arithmetic once per relationship/year with
full general monthly minima (MW-01); one year containing both full-time and
part-time months is not split into separate reductions. All paid calendar
days add to entitlement and divisor; the reduced (if applicable) service days
add to amount service. No reduction if the annual relationship base reaches
the full reference; the supported 8-hour ordinary wage is already guarded
against a below-reference base. No new legal parameters. Reuse ORD-01/06,
SRV-01/03 and the dated Tny §§22,39 and Vhr §§15,16,56 evidence in
[PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phases 68 and 73.

`estimateSupplementedPdf` runs the existing comparison with a separate
appended annual input and ordinary detailed-plan decisions; supported
favourable comparisons are rerun, not carried over numerically. Unresolved
PDF years remain blocked, existing conditional approvals and deferred benefits
remain explicit. A failed detailed branch is not replaced with the simplified
amount. No changes to PDF-only audit, MÁK export, historical preparation or
manual form. All unentered post-document days remain outside the scenario,
explicitly counted as uncovered, not certified zero earnings. No pre-1988
exhaustion or synthetic supplementation assumed. Local synthetic tests cover
annual aggregation, amount-service reduction, missing and overlapping months,
award boundary, conditional and favourable branches, and no mutation. No
independent authority calculation of the supplemented scenario or public
release approval. Future award years, future unemployment, multiple distinct
relationships, partial months and same-year merging remain deferred.

### Phase 247: historical secondary mandate exclusion (conditional)

A fully covered pre-1997 secondary mandate can be explicitly excluded in
both methods under the unverified hypothesis that the ordinary wage
relationship is the primary occupation at full statutory working time.
The reported base remains visible in the ledger and is not zeroed; only
eligible earnings are netted. Recognised service is unchanged, and the
covered mandate adds no divisor days. The scenario is neither automatic
nor proof of historical work hours or contribution exemption. See
[PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md) phase 247. All release gates
and unresolved part-time/competing-occupation cases remain unchanged.

Phase 291: identical-window ordinary mandate reports with distinct bases
may be prepared only under the separate `distinct-mandate-same-window`
confirmation, in the standalone or mixed composed alternative. Duplicate
bases and excessive combined capped-window totals remain unresolved;
ordinary owners and applicable absence, eligibility, timing, shared cap
and pooled service assumptions remain required. No extra days or ceiling
capacity and no legacy confirmation bypass. The assumption is disclosed
before and after acceptance. Private MÁK export and public-release gates
remain unchanged. See CONTRACTUAL-ELIGIBILITY Phase 291.

Phase 292: retire the concurrent mandate legacy alternative. The individual
mandate action and combined offer now use only the applicable exact-source
component confirmations. A year-only acceptance or the old
`concurrent-mandate` rule cannot prepare these cases; there is no silent
translation to new assumptions. The private year-only comparison helper
cannot select this alternative, and composed mandate export to MÁK remains
unsupported. Existing recognised concurrent baseline paths and the separate
legacy EKHO alternative are unaffected. See LEGACY-RETIREMENT Phase 292.

## Phase 390 — supplementary part-time wage plausibility

For the Phase 156 ordinary complete-month scenario (2025–2026 earnings,
2026 test award or separately labelled 2027 forecast), the 1–7 hour wage
below the hours-prorated general minimum is now a warning rather than a
blocker. The entered gross remains explicitly assumed to be the entire
actual pension contribution base. Affected months travel with the result
qualifications in both paths; changing the input invalidates the results.
This is not a determination that the wage is lawful or that the actual
contribution base equals gross. Retain the monthly 30% contribution-floor
screen, the eight-hour ordinary full-time minimum guard and all original
scope restrictions. Reuse MW-01, ORD-01/06 and SRV-01/03; no new rate,
contribution-floor synthesis, or proportional-service formula. Annual
entitlement and earning days remain unreduced, while amount-specific service
uses the existing annual relationship calculation under Tny §39 and Vhr §56.
No evidence promotion, independent authority validation or release approval.
