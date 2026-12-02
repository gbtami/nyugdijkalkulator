# Pre-1997 primary occupation (phase 61; 2026-11-26)

## Legal scope and evidence

For the 2026 award prototype, [Tny §22(1)(a–c)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV)
refers to the social insurance rules effective 1996-12-31 for earnings
before 1997-01-01. It is not the later all-insured-relationships rule.
[Vhr §14(2)](https://net.jogtar.hu/jogszabaly?docid=99700168.kor)
explicitly includes secondary-occupation earnings when the primary
occupation was below its applicable full statutory working time.
[MÁK's methodology](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
uses a short 36-hour description; do not replace the statutory full-working-time
test in Vhr with a universal fixed 36-hour threshold. This is separate from
historical personal health contribution exemptions (ORD-07).
[1996 LXXXVII](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00) corroborates
the transition to combined eligible earnings on 1997-01-01.

Historical lead: the **original 1990-05-01** version of
[89/1990 MT §§93–94, 295](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
distinguishes *másodállás* from *mellékfoglalkozás*, identifies the higher
paying occupation as primary in the specified case, and sets out
working-time-dependent proration of secondary earnings. This is not a
verified 1996-12-31 consolidation; the intervening amendments and the
precise scope of the rules must be audited before implementing any such
selection or proration. In particular, do not choose the highest annual
PDF row or apply a blanket exclusion of all concurrent income.

### Phase 203: end-of-1996 confirmation

The authoritative [1996-12-31 consolidation, .45](https://njt.jog.gov.hu/jogszabaly/1975-2-00-00.45)
(NJT-21, effective 1996-10-22–1996-12-31, p. 23) confirms R. §§93–95:
primary occupation is the higher-earning occupation in the specified
employment cases; secondary income supplements part-time primary work
subject to the applicable statutory hours; second jobs are excluded;
different statutory hours require proportional adjustment, and substitution
of at most 30 consecutive days is treated separately. R. §95 has special
limits for occupations without prescribed hours. T. §44(1), p. 22, confirms
payment-date contribution-liable earnings as the historical selection basis.
This resolves the end-of-1996 text gap, not the source-data gap or all
historical payment-date exceptions. Existing guards and scenarios unchanged.

## Historical reporting and available fields

[48/1992 Korm. §62, replacing old R. §442(1–3)](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
requires JEL records specifically for primary company members and JENYI
records for a broader group of contribution-paying insured persons. Annex
IV's TENYI form includes weekly working time for part-time cases. The
[39/1993 Korm. annexes 2–4](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22)
provide updated instructions for TENYI, JEL and JENYI; the JENYI instructions
include monthly insurance contribution bases and absence intervals.
[Adó Online's historical account](https://ado.hu/tb-nyugdij/a-nyugdijbiztositasi-adatszolgaltatas/)
corroborates the distinct purposes of these forms and the 1996 closure of
the old records. Neither a generic JENYI label nor generic employment
category establishes working time, primary status or actual deduction regime.

The supported PDF layout/model has no weekly-hours field or stable
relationship identity for indistinguishable records. It preserves the exact
JEL hint as `primary-company-member`, but not the original monthly ledger.
No authoritative field specification has established that the exported
contribution base is already capped, or that all exported historic earnings
are preselected according to Tny §22(1)(a). No assumption is made that
missing secondary earnings are zero. Do not request historical hours from
applicants. A future narrow extension could exploit independently confirmed
export field semantics; unresolved competing occupations remain blocked.

## Implemented narrow scenario (D)

For **1996-01-01–1996-12-31 earnings; 2026 commencement only**, extend
`reportedBaseBaseline` to positive unmixed bases explicitly labelled JEL.
Only matching fully recognised company-member or primary-company-member
insurance periods with no overlaps and every day accounted for qualify.
The 1996 primary-company-member standard personal contribution (10%) is
already documented in ORD-05/ORDINARY-INSURED-INCOME (1995 CXVIII §§11,14,27;
see that document for the statutory 1996 regime and caveats). The simplified
method instead uses the existing 11.5% annual rate. The ordinary standard
historical rate remains informational. Accept the reported taxable base
unchanged only within the existing daily ceiling (2,500 HUF times assumed
paid/ceiling days). For 366 days the ceiling is 915,000 HUF. Do not clip
above-ceiling bases or infer actual payments/confirmations. No automatic
1995 or earlier JEL extension, generic JENYI conversion, selection among
competing occupations, detailed deduction or historical exemption change.
The new Hungarian assumption and blocked-year explanation make these
limitations visible without a historical questionnaire.

`tests/pdf-estimate-historical-insurance.test.mjs` verifies exact and above-cap,
missing/ambiguous/mixed/overlapping rows and 1995 rejection. The invented
`--primary-jel` fixture adds a 1996 JEL base of 915,000 HUF to the ordinary
2006–2025 career. `scripts/test-primary-jel-pdf.mjs` checks PDF.js extraction,
7,671 recognised/divisor days, 288,010 HUF simplified result and no detailed
refinement, cross-checked against independently assembled engine inputs.
No independent authority calculation, authentic export field validation or
full historical amendment-chain audit. All synthetic-only release gates
remain unchanged.

## Phase 62: matched JENYI salary scenario (D)

Rechecked 2026-11-26: [39/1993 Korm. annex 4, points 3–8](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22)
(original 1993 text) records employer/insurance dates, monthly absence
intervals and payment categories for a broad set of insured persons, not
just employees. [48/1992 Korm. §62](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
introduces the relevant historical reporting provisions. The 1996 closure
is corroborated by the historical Adó Online account cited above. This
supports interpreting JENYI as a source form, not a payroll classification.
Neither source establishes the exact semantics of today's PDF export.
Tny §22(1)(a) and Vhr §14(2) continue to limit pre-1997 eligibility as
explained above; no new primary-occupation selection rule or effective
amendment-chain conclusion is asserted.

For 2026 commencement only, `jenyiBaseline` accepts salary-shaped JENYI
records in calendar years 1994–1996 when the entire year's reported earnings
consist of such rows and their paid dates exactly cover fully recognised,
non-overlapping ordinary employment periods in the separate insurance
table. The dates do not prove employer identity or working hours. Assume
these earnings are eligible primary-occupation wages, with no competing
occupation or special regime not shown in the records. Retain the source
regular/bonus fields separately, treating empty optional bonus as zero in
the scenario. No additional contribution base, profit share, exempt
payments, unpaid periods or unexplained income. Require aggregate regular
plus bonus at or below 2,500 HUF times matched paid days (ORD-08); assume
these are both ceiling and divisor days. Use existing annual employee
rates and shared pension engine; no new rounding or tax rules. Above-cap
allocation, 1992–93 transitions, competing or unmatched occupations and
JENYI-only insurance classification remain blocked. No inference from
actual paid contribution amounts. The manual review path is unchanged.

The `jenyi-salary` assumption and source trace remain visible. No new
detailed refinement; other supported years may still be refined. Tests
cover all three years, cap boundary, sequential partial periods, source
immutability and rejection of missing, ambiguous or competing records.
Fictional `--jenyi-career` adds 1995 regular 600,000 HUF and bonus 50,000
HUF (paid contribution field zero) to the ordinary career. 7,670 service
and divisor days, simplified 287,475 HUF, cross-checked against separately
assembled engine inputs. Independent authority comparison, authentic PDF
field validation and complete historical amendment audit remain outstanding.
Synthetic-only release restrictions unchanged.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --jenyi-career /tmp/synthetic-pension-jenyi-career.pdf
npm run build
node scripts/test-jenyi-career-pdf.mjs /tmp/synthetic-pension-jenyi-career.pdf
```


## Phase 63: matched JENYI and the 1992–93 ceiling transition (D)

Rechecked 2026-11-26: [ÁSZ report 25025, annex III, p. 19](https://www.asz.hu/en/dokumentumok/25025.pdf/)
independently corroborates the JENYI reporting interval 1992-03-01–1996-12-31
and the separate one-off reporting of 1988-01-01–1992-02-29 earnings in 1996.
[48/1992 Korm. §62](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22),
[39/1993 Korm. annex 4](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22)
and the [MÁK earnings guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-a-kereseti-adatok-rogzitesehez)
support the reporting and aggregate ceiling scenario already documented in
ORD-02/17. No new historical rate or verified primary-occupation rule.

For 2026 commencement only, extend the phase 62 matching assumption to
JENYI rows from March 1992 and throughout 1993. The separate January–February
1992 records must be ordinary salary-shaped employee rows, and are uncapped.
JENYI-labelled rows beginning before March 1992 (including an unsplit annual
JENYI row) remain blocked because their source interval is not established.
Require exact, nonoverlapping coverage by fully recognised employee periods
and all other phase 62 safeguards. Reuse `earlyAggregateCeiling` from the
ordinary early baseline: March–December 1992 at 75,000 HUF per complete paid
month; January–February 1993 at 75,000 HUF per complete paid month, March onward
at 2,500 HUF per paid day. This is the existing aggregate scenario, not a
verified month-by-month payroll allocation. No partial capped months. Preserve
salary and bonus separately, include uncapped early 1992 earnings unchanged,
and refuse any excess over the capped aggregate rather than clip JENYI amounts.
No extra earnings, unpaid periods or competing occupations; no invented hours,
actual deductions or allocations. Trace retains source categories, full capped
months, daily-ceiling days and uncapped earnings. No changes to manual review,
engine, detailed refinement or release restrictions.

Tests cover exact and above-cap, monthly/daily boundaries, partial months,
pre-March labels, competing and unmatched records, source immutability and
ordinary baseline equivalence. Fictional `--early-jenyi`: 1992 uncapped
110,000 HUF and capped 750,000 HUF; 1993 915,000 HUF including bonuses.
8,036 service/divisor days and 327,400 HUF simplified; PDF.js extraction
cross-checked against separately assembled engine inputs. Independent
MÁK comparison, authentic PDF field semantics and full historical amendment
chain remain outstanding.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --early-jenyi /tmp/synthetic-pension-early-jenyi.pdf
npm run build
node scripts/test-early-jenyi-pdf.mjs /tmp/synthetic-pension-early-jenyi.pdf
```


## Phase 64: explicit 1992–1995 JEL reported bases (D, 2026-11-26)

JEL provenance (1989-07-01–1996-12-31) does not establish uniform ceiling
rules. In particular, the general employee ceiling introduced on 1992-03-01
was not the first ceiling for company members:

- [89/1990 (V. 1.) MT rendelet §§373–374, 377](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65): the original text limits primary company-member pension contributions to 240,000 HUF/year, or 20,000/month (670/day) for partial membership, with specified periods excluded. The complete effective-date/amendment chain from July 1989 through 1991 is not yet verified. No executable pre-1992 extension.
- [1992 IX, §49(3) and new T. §103/E(3)–(4)](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00): explicitly retains the 20,000 HUF monthly ceiling for Jan–Feb 1992 for the named company-member categories (40,000 for two complete months), then 75,000/month for March–December (750,000 for ten complete months). Partial-month daily rates exist but are not modelled here. Never apply the uncapped employee Jan–Feb rule to JEL.
- [1993 VIII, §§30, 39(1)](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00): from 1993-03-01 replaces T. §103/E(3)–(5) with the daily 2,500 HUF ceiling and excludes after-tax distributions. The simplified 1993 scenario follows the existing MÁK aggregate guide (ORD-02): 75,000 per complete paid month in Jan–Feb and 2,500/day thereafter, 915,000 for a full year. This is a MÁK-style aggregate check, not an independently verified company-member final settlement. For 1994–95 reuse the existing 2,500/day aggregate scenario (ORD-08). The full intervening category-specific amendment and payment-date audit is outstanding.

For 2026 awards only, extend `reportedBaseBaseline` from 1996 back to
1992-01-01. Require explicitly JEL-classified positive reported bases,
fully recognised matching company-member insurance, complete paid coverage,
no competing or overlapping occupations, other income components or unpaid
periods, and an amount within the applicable aggregate ceiling. Use the
reported amount unchanged as the taxable regular calculation bucket, not
as reclassified salary or verified historical gross. In 1992 require each
source wholly on one side of March 1 and check the two period totals
separately; headroom from one period cannot be transferred to the other.
Reject partial capped months in 1992 or Jan–Feb 1993. Do not infer a split
for annual crossing records, clip reported bases or derive bases from
actual paid contributions. 1993 uses the combined aggregate check, not
separate period allocation. Retain the source base and ceiling trace and
explicit `primary-jel-base` assumption. Use existing annual employee-rate
netting, no new detailed rates or statutory engine formulas; the older
full-year category-rate hints remain unknown. No user questionnaire.

Tests cover exact and one-forint-above boundaries, 1992 offsetting excesses,
unsplit source rejection, partial monthly/daily periods, source immutability
and ambiguous/unpaid records. The fictional `--early-jel` adds four years
(1992: 40,000 + 750,000; 1993: 915,000; 1994: 912,500; 1995: 600,000 HUF)
to the ordinary career. 8,766 recognised/divisor days, 356,900 HUF simplified,
PDF.js import compared with separately assembled engine inputs. Independent
MÁK comparison, authentic PDF semantics and full historical amendment audit
remain outstanding; synthetic-only release gate unchanged.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --early-jel /tmp/synthetic-pension-early-jel.pdf
npm run build
node scripts/test-early-jel-pdf.mjs /tmp/synthetic-pension-early-jel.pdf
```

## Phase 65: July 1989–1991 JEL whole-month ceiling (D, 2026-11-26)

The 240,000 HUF annual company-member pension contribution ceiling is
supported by successive historical texts, not extrapolated from 1992:

- [116/1988 (XII. 31.) MT rendelet §§79, 81, 97(1)](https://www.kodb.hu/jsz/1988_116_mt_rendelet_5626234): effective 1989-01-01, replaces R. §278/A with the 240,000 annual, 20,000 monthly and 670 daily limits; §278/C excludes specified periods. The [1989 MK 3 correction](https://njt.jog.gov.hu/jogszabaly/1989-3-40-00) corrects the cross-reference, not these limits. The repeal list in 89/1990 §487 identifies 147/1989 as the subsequent general amendment; 105/1989 and 33/1990 are distinct subject amendments.
- [147/1989 (XII. 27.) MT rendelet §§40, 42, 57(1)](https://njt.jog.gov.hu/jogszabaly/1989-147-20-65): effective 1990-01-01, retains the annual ceiling and changes §278/C, retaining monthly/daily limits and excluded-period rules.
- [89/1990 (V. 1.) MT rendelet §§374, 377, 442(2), 487(1)](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65): effective 1990-05-01, replaces 17/1975 and keeps the same ceiling structure. §442(2) explicitly requires the primary-member contribution settlement sheet. The [31/1990 amendment](https://njt.jog.gov.hu/jogszabaly/1990-31-20-22) does not modify these limits; [1991 II §8](https://njt.jog.gov.hu/jogszabaly/1991-2-00-00) changes the authority for setting contributions from 1992, not their amounts. The [annotated consolidated 89/1990 text](https://www.kodb.hu/jsz/1990_89_mt_rendelet_4824856), notes 512 and 515, identifies repeal of §§374 and 377 by 48/1992 §71(1), without identifying an intervening replacement of either section.
- [1992 IX §49(3)](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00) independently confirms the 240,000 annual, 20,000 monthly, 670 daily limits through February 1992. The ÁSZ reporting chronology in phase 63 restricts the JEL source scenario to 1989-07-01 onward; this is a reporting boundary, not the inception of the statutory ceiling.

For 2026 awards, `reportedBaseBaseline` now permits 1989-07-01 through
1991-12-31 only for explicit JEL, one fully recognised company-member
insurance interval per year, matched positive bases covering every insured
day, complete calendar months, no competing occupation, other income or
unpaid periods. Check the combined reported base against 20,000 HUF per
complete paid month, at most 240,000 HUF per year. Multiple earnings rows
within the one interval are acceptable. Multiple insurance intervals are
not: relationship identity and separate settlement limits are not resolved.
Never apply the daily 670 HUF partial-period rule automatically here;
no assumption about excluded days, actual payment dates, monthly allocation
or special contributions. Reject pre-July 1989 labels and crossing records.
Do not clip or change the source amount. Trace the aggregate ceiling and
reported base. Keep the existing MÁK-style annual deduction (10% in 1989–90,
10.2% in 1991), not a new detailed category-specific deduction. Historical
primary-member rate hints remain unconfirmed in the automatic path.

The evidence supports this narrow aggregate scenario, not a complete audit
of every historical exception, actual payroll settlement or field semantics.
Synthetic-only gate unchanged. Tests cover six-month 1989 boundary, annual
1990–91 and partial complete months, exact/one-forint excess, May 1990 split,
unsupported partial months, unmatched and unpaid rows, ambiguous category,
multiple insurance intervals and source immutability. `--oldest-jel` adds
120,000 (1989), 240,000 (1990), 200,000 HUF (1991) to the ordinary career;
8,219 recognised/divisor days, 300,490 HUF simplified, cross-checked with
separately assembled engine inputs. Independent MÁK comparison and authentic
PDF field validation remain outstanding.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --oldest-jel /tmp/synthetic-pension-oldest-jel.pdf
npm run build
node scripts/test-oldest-jel-pdf.mjs /tmp/synthetic-pension-oldest-jel.pdf
```

## Phase 107 — explicit sequential JENYI/JEL development scenario

Scope: 1996 income only, domestic 2026 award prototype. Rechecked 2026-11-27:
[Tny §22(1)(a), (4)–(6), (10)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
(2026-09-27 checkpoint), [Vhr §16(1)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100)
(2026-07-01 checkpoint), and the original [39/1993 Korm. reporting rules and annexes](https://njt.jog.gov.hu/jogszabaly/1993-39-20-22).
The law distinguishes the primary-occupation earnings selection from earning-day
and recognised-service counts. JENYI is a reporting form, not proof of employee
status. Nonoverlapping earnings rows do not prove nonoverlapping insurance,
and even disjoint insurance does not establish primary status or explain a
shorter earnings interval. The historical rule and field-semantic audit remains
incomplete (ORD-16/17, ORD-08). No new rate, ceiling or legal exclusion is claimed.

`sequential1996Scenario` is an explicitly selected local synthetic development
scenario, **not an automatic preparation rule**. Require two fully recognised,
disjoint insurance intervals inside 1996; one exact salary-shaped JENYI row
matched to an employee or mixed-insured interval, and one positive unmixed JEL
base contained in a company-member/primary-company-member interval. Require no
structural or service reconciliation issues, other annual issues beyond the
allowed regime/base/missing-earnings/document-boundary diagnostics, other
records, overlapping earnings, or special hints. Preserve each reported amount
and the regular/bonus distinction; each amount must fit its own 2,500 HUF/day
aggregate limit (existing ORD-08 reference, not a reconstruction of actual
settlement). No transfer of ceiling headroom, no use of reported contribution
amount as a notional deduction. Combine the two regular amounts once into the
annual taxable bucket and retain the bonus. Use the existing general annual
netting and service rules, conditional on both amounts being eligible primary
occupation earnings and the recorded earnings spans being their divisor days.
Retain all recognised service; any uncovered days are explicitly unknown, not
zero wages or proven excluded days. This is a hypothetical known-earnings-only
calculation, not a finding of irrecoverable wages or a statutory award result.

The local UI offers separate explicit confirmation; selection can coexist with
phase 105, but all other blockers and half-coverage checks remain. No detailed
comparison for the selected scenario. The default probe remains automatic-only;
its opt-in 1996 details add availability of the conditional scenario and pairwise
insurance interval relations, without dates, amounts, or actual day counts.
Synthetic tests cover exact/contained dates, disjoint insurance, per-row caps,
service preservation, combined confirmations, competing records, unmatched
intervals, special hints and structural errors. No independent official result,
no authentic final amount validation and no public release gate change. Verify
whether the uncovered company days have no earnings or missing records before
considering an automatic scenario. The 1998 conditional benefit/mandate/ceiling
case is outside this phase.

## Phase 179: conditional 1993 JENYI with ordinary sickness (D)

For calendar-year 1993 earnings and the existing 2026 award prototype only,
reuse ORD-02/17/18 and the primary-occupation assumption of phase 63.
[1993 VIII §29, replacing T. §103/B(2),(4), and §39(1)](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
introduces the daily 2,500 HUF annualised ceiling from 1993-03-01 and excludes
non-remunerated periods from its calculation. The preceding Jan–Feb monthly
75,000 HUF ceiling is the existing MÁK-style aggregate convention (ORD-02),
not a newly verified monthly allocation. [MÁK pension amount guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
corroborates excluding non-earning sickness benefit periods from the divisor
under the award-date rules (Tny §22(10), Vhr §16). No new statutory rates,
benefit entitlements or payment-date rules are inferred.

Require one fully recognised employee insurance interval covering all of 1993
(possibly crossing years), one full-year salary-shaped JENYI row with positive
regular pay and paid pension contribution, optional bonus, no other money or
special regimes, and explicit ordinary sickness records with exact disjoint
calendar spans, matching day counts and no money. Assume the reported wages
and bonus are eligible primary-occupation earnings, and no eligible income was
received on those sickness days. Remove those days once from the divisor and
from the paid-day set passed to `earlyAggregateCeiling`. Keep complete paid
Jan–Feb months only; reject partial monthly periods and aggregate earnings
above the reduced ceiling, without clipping or allocating annual earnings to
months. Preserve recognised service and use the existing annual standard
employee deduction in both estimate modes. Positive reported contributions
are not proof of actual eligibility, classification or full payroll settlement.

Explicit opt-in only, with before/after disclosures, local trace, amount-free
first-failed-guard diagnostic and private MÁK prefill refusal. Synthetic tests
cover unchanged wages, 357 divisor days after eight sickness days, 895,000 HUF
aggregate ceiling, unchanged service, cross-year insurance, invalid records,
partial monthly ceiling, excess earnings and the one-click UI. Independent
validation, actual primary-occupation status, monthly allocation and authentic
field semantics remain open. No public release gate changes.

## Phase 180: conditional partial monthly ceiling (D)

For the phase 179 opt-in 1993 sickness scenario only, [1992 IX §21,
T. §103/B(3)–(5)](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00)
sets monthly 75,000 and daily 2,500 HUF limits and excludes time without
remuneration. [48/1992 (III.13.) Korm. rendelet §43, R. §296(1)](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
also uses these monthly/daily values for partial insurance periods; it does
not itself resolve sickness-month settlement. Keep the existing Jan–Feb 1993
monthly convention and March–December daily convention (1993 VIII §29/39).
For a partially paid Jan/Feb month, screen the aggregate using the smaller of
2,500 HUF per remaining paid day and the monthly limit less 2,500 HUF per
non-earning day (floor zero). Complete months retain 75,000 and completely
unpaid months contribute zero. This conservative intersection is an explicit
scenario assumption, not a verified historical payroll allocation formula.
No clipping, new rates, reconstructed payments, or change in recognised
service. The trace and UI distinguish partial-month days and their assumed
ceiling. Other JENYI and early-ceiling paths retain their existing restrictions.
Synthetic Jan/Feb five/three sickness days: 357 divisor days, 125,000 HUF
partial-month screen plus 765,000 HUF March–December, 890,000 HUF aggregate;
exact/one-forint excess tested. Actual monthly settlement and independent
validation remain unresolved; no evidence or release-gate promotion.

## Phase 247 — conditional secondary-mandate exclusion (D)

For **1988-01-01–1996-12-31 earnings, 2026 commencement only**, Tny
[§22(1)(a)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and Vhr
[§14(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.93) distinguish
primary earnings from the part-time-primary exception. Rechecked 2026-11-30;
1996 LXXXVII and the archived phase 203 NJT-21 end-of-1996 R. §§93–95
remain the historical basis. The .45 consolidation could not be reopened
online in this pass; the original 89/1990 MT text is not a substitute.
The 36-hour contribution exemption is a distinct question. This phase
introduces **no** exemption rate, payment-date inference, primary-occupation
selection algorithm or historical working-hours reconstruction.

Add a conditional alternative to `composedMandatePreparation`: for a fully
recognised, exactly matched ordinary wage interval, a separately reported
base-only mandate wholly inside that interval may be excluded if the wage
relationship is assumed to be the primary occupation at its full statutory
working time and the mandate is assumed ineligible secondary income. This
is not established by overlap, wage amount, contribution fields or service
recognition. A positive paid contribution may indicate a different historic
regime; neither that amount nor zero/missing paid contribution proves this
hypothesis. Require a separate `composed-mandate-pre1997-secondary-exclusion`
confirmation covering the exact affected earnings and insurance records.
No automatic preference for wage-only earnings and no maximisation.

The mandate base must be positive and separately reported, with no other
nonzero earnings fields or special/absence hints. Mandate insurance, if
present, must match exactly and be fully recognised. No unmatched or
partly covered interval, overlapping wage records, same-family mandate
overlap, partially recognised service, ambiguous amounts or absences. A
missing separate insurance row does not establish insurance or add days.
For overlapping recognised insurance, require the authority's reported
service to equal the unique full-interval day union; every overlapping year
must pass its applicable preparation rule before releasing a result.

Account for excluded base explicitly in the monetary ledger. Neither its
amount nor its dates enter the eligible gross, cap calculation or additional
divisor days. Reuse existing ordinary wage cap/deduction assumptions, and
independent mandate components where disjoint and otherwise eligible. No
assertion that actual historical cap allocation is known; no clipping or
allocation from excluded money. Included disjoint mandates retain the
phase 245/246 rate, transition and service rules; the detailed method does
not deduct a mandate contribution on excluded income. No proportional
service reduction before 1997. Partial overlap and part-time supplementation
remain unresolved; even a full recognition record does not establish full
statutory working time. The UI discloses the hypothesis and excluded sum.

Synthetic regression coverage: all nine years, separate insurance present
or absent, exact scoped acceptance, mixed independent/secondary mandates,
1996/1997 boundary, cap and service mismatch, partial coverage/recognition,
missing/ambiguous money, reversed row order and review UI. Independent
historical authority calculation, export-field validation and complete
historical amendment audit remain outstanding. No release-gate change.

## Phase 322 — sequential JENYI/JEL compatibility inventory

Before migrating the Phase 107 development scenario, freeze the unchanged
Phase 321 adapter's domain in `tests/fixtures/phase-322-sequential-observations.json`
and replay it with `tests/pdf-estimate-sequential-audit.test.mjs`. The 232
labelled synthetic observations are software checkpoints, not distinct authentic
records or independent pension determinations. Four geometries (original
contained base, adjacent full-year coverage, reversed occupation order, and a
leap-day/single-day pair) independently vary each occupation's amount at zero,
one, below, at and above its own daily-ceiling boundary. Additional observations
cover the optional bonus, both paid-contribution fields, zero vs absent cells,
category labels, contrary regime hints, service gaps, recognition and structural
failures, source ordering, malformed references and surrounding years.

| Observation class | Count | Proposed migration policy |
|---|---:|---|
| Supported annual proposal with valid references and monetary/evidence shape | 74 | Preserve row, trace, assumptions and conditional netting |
| Accepted malformed source references | 24 | Reject with scope validation |
| Accepted invalid paid-contribution values | 6 | Reject with monetary-cell validation |
| Accepted contrary cooperative subtype hints | 3 | Reject contradictory regime evidence |
| No legacy proposal | 125 | Keep withheld |
| Total | 232 | No expansion of legal coverage |

The 74 supported local proposals include one career withheld due to another
unresolved year. All 107 legacy proposals are unavailable automatically; none
has a replacement among the audited monetary components or ordinary baselines.
Twenty-four malformed-reference proposals cannot receive a valid issued scope,
but the legacy year-only route and `legacyYears` accept them. Two additional
malformed-reference cases (duplicate rows) are already rejected. Both paid
pension contribution fields are ignored by the old scenario, including negative,
fractional and unsafe values impossible through the normal integer parser.
A positive valid reported paid contribution is not a second payment, statutory
deduction or independently verified ratio; account for it as unused supporting
information under the same narrow assumption. No additional ratio threshold is
established. The three contrary subtype-only observations are synthetic evidence
conflicts; the audit records, but does not fix, the current acceptance.

The original annual row is 270,000 HUF regular (90,000 salary + 180,000 JEL),
10,000 bonus, zero exempt, 152 divisor days, cap already applied. Salary's 60
days permit 150,000 HUF, JEL's 92 earning days permit 230,000 HUF. The latter
insurance interval has 153 recognised days; 61 have no reported earnings.
Neither those unknown days nor unused headroom in the other occupation can
increase the paid-period ceiling. Recognised service is 213 days locally and
7,518 career-wide in this synthetic fixture; career divisor is 7,457 days.
Keep the annual tax calculation joint but the cap decisions separate.

| Frozen synthetic checkpoint | Simplified | Detailed |
|---|---:|---:|
| Gross eligible | 280,000 | 280,000 |
| Regular after contributions | 238,950 | 241,650 |
| Bonus after contributions | 8,850 | 8,850 |
| Notional tax | 77,476 | 78,665 |
| Net | 170,324 | 171,835 |
| Valorised | 2,733,530 | 2,757,780 |
| Final monthly pension | 274,480 | 274,520 |

The earlier description of no detailed comparison was superseded by the
existing conditional detailed JEL 10% marker; JENYI retains 11.5% and the
simplified mode uses 11.5% for both. The detailed difference is 40 HUF for
this synthetic career only. Freeze the existing private comparison and MÁK
form helper availability for explicit legacy selection separately; this is
not a recorded official comparison. The future migration must explicitly
address private export policy and exact scoped acceptance, not silently
translate a year into a token. The scenario also coexists with separately
reconciled 2019 ordinary overlap without changing its local row or service.

Next: compose the two earnings records using the shared 14-cell ledger,
strict source validation, day geometry, separate occupation cap checks and
a dedicated issued scope. Preserve the 1996 implementation boundary, not a
claim that sequential occupations are a 1996-only statutory rule. Preserve
unknown service-only days and the conditional detailed marker. No change to
runtime, legal evidence, private helper behaviour or public release gates in
Phase 322; four legacy families remain.

## Phase 323 — source-scoped sequential monetary accounting

`composedSequential1996Preparation` replaces the Phase 107 adapter. The
conditional legal assumptions, 1996 income-year boundary and domestic 2026
award scope remain as documented above (ORD-08/16/17/33/35, no evidence
promotion). The shared ledger accounts for all seven monetary cells in each
of the two earnings records. JENYI regular pay and JEL contribution base enter
regular earnings; the JENYI bonus enters bonus earnings. Null and explicit
zero are distinguished. A positive paid pension contribution is supporting
information only, without an inferred ratio, additional gross or statutory
deduction. The existing shared money guard also rejects amounts above its
1e12 HUF engineering bound. Separate salary and base ceiling capacities are
recorded explicitly; uncovered recognised days do not add earnings, divisor
or ceiling days. No new legal eligibility or payment date is inferred.

Require one exact issued `composed-sequential-1996-netting` scope containing
both insurance and both earnings references from this review. A year-only
selection, old `sequential-1996` token, `legacyYears`, incomplete, forged or
stale scope cannot authorize the component. Preserve the existing annual
status and disclosure identifier. The immutable Phase 322 observations
are replayed: 74 supported local proposals (73 complete careers), 24 invalid
reference cases, six invalid paid-contribution cases, three conflicting
cooperative subtypes and 125 previously unsupported cases. All 74 rows and
original trace values are preserved, all 33 defective acceptances fail and
all 125 unsupported cases remain withheld. The original 274,480 / 274,520
HUF simplified/detailed checkpoints, conditional 11.5% / 10% treatment and
service/divisor reconciliation remain unchanged. No new independent legal or
MÁK observation is claimed.

The UI and hypothetical local coverage audit issue the new scope. Preserve
the existing private MÁK simplified-form helper for exact issued scopes,
including combinations with explicitly selected still-legacy missing-earnings
and mixed-1998 years. The private mode comparison supports these combinations
as well; its other existing unsupported scoped families remain unsupported.
Reject unused or duplicate tokens and year confirmations. The year-only CLI
`--confirm-years` cannot authorize this migrated component: no silent token
translation or new CLI consent mechanism is introduced. Form compatibility
is not independent validation. Existing export guards and public release
restrictions remain. The three remaining legacy families are mixed 1998,
JENYI sickness and missing earnings.

## Phase 326 — JENYI sickness compatibility inventory (no rule change)

Freeze 342 labelled synthetic observations in
`tests/fixtures/phase-326-jenyi-sickness-observations.json` and replay them
in `tests/pdf-estimate-jenyi-sickness-audit.test.mjs`. These are observations
of the Phase 325 software, not independent validation or distinct authentic
records. Of 136 sickness proposals, 108 are supported (107 complete careers,
one separately blocked), 24 accept malformed page/serial references, and
four accept contrary cooperative subtype hints. The latter 28 are defects
to close. Of 206 non-proposals, one is the independent ordinary JENYI route
with no absence records; keep it automatic. The others have no automatic
annual preparation in this matrix. Existing monetary guards reject the
invalid numeric fields tested. No evidence status changes.

The original invented record has regular 600,000, bonus 50,000 and reported
contribution 65,000 HUF; preserve the conditional statutory 12% deduction
rather than inferring a rate from the contribution. The two sickness rows
contain no nonzero money. A subsequent component should account for all
seven money cells of each earnings record (21 in the original, variable
with the number of absence records); use absent/zero decisions and retain
reported contributions as corroboration, not another deduction. Sickness
records establish day exclusions only, not a monetary benefit calculation.
Preserve 365 recognised service days, 357 divisor days and the eight excluded
days, even with fully recognised insurance spanning another year. Require
one issued scope covering the insurance record, salary record and every
sickness record, without automatic conversion of old year/rule acceptance.

Independent geometry tests freeze the Phase 180 conservative aggregate
screen at equality and one HUF excess, including full/partial Jan/Feb,
transition-spanning intervals, a fully paid February (75,000 even though
28 x 2,500 is smaller), one remaining paid day and no remaining paid days.
Never clip or allocate excess between salary and bonus. Selected checkpoints
for the synthetic 2026 award, both simplified and detailed (explicit
simplified fallback for 1993):

| Scenario | Divisor | Ceiling | Gross | Net | Valorised | Pension |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 357 | 895000 | 650000 | 414399 | 11193746 | 293160 |
| Original dates, exact ceiling | 357 | 895000 | 895000 | 543373 | 14677591 | 299245 |
| Jan/Feb partial, exact ceiling | 357 | 890000 | 890000 | 540733 | 14606280 | 299120 |
| Jan/Feb partial, exact ceiling with bonus | 357 | 890000 | 890000 | 542450 | 14652659 | 299200 |
| Feb/Mar transition, exact ceiling | 360 | 897500 | 897500 | 545288 | 14729319 | 299235 |

Both service measures remain 7,670 days in these complete careers. The
full annual statutory trace and both pension modes are frozen for each
available complete sickness proposal. The detailed plan retains a
conditional simplified decision, not a new primary-occupation proof.
Private mode comparison currently accepts the legacy year list but rejects
the legacy scoped confirmation despite preparation accepting it. Migrate
this audit helper to issued component scopes; private MÁK form export must
remain refused. Preserve unrelated-year reconciled overlaps and ordinary
JENYI. Actual primary occupation, sickness field semantics, historical
monthly settlement and independent validation remain open. The 1993
restriction is an implementation boundary, not a legal restriction.

## Phase 327 — scoped JENYI sickness preparation

`composedJenyiSicknessPreparation` replaces the legacy 1993 sickness
adapter. The issued scope is `composed-jenyi-sickness-netting`, covering
one fully recognised insurance record, the salary record and all sickness
records (including variable absence counts). Year lists, the old rule and
`legacyYears` no longer authorize this preparation. The ordinary JENYI
baseline is unchanged. The ledger accounts for seven cells per earnings
record, preserving null/zero distinctions; salary and bonus retain their
split, and paid contributions are corroboration only. Sickness records
must still have no nonzero money. The trace separately records recognised
service in 1993, assumed sickness days and the row's earnings divisor.
The conditional 12% deduction and hybrid aggregate cap are unchanged;
no ceiling excess is clipped or allocated. The detailed plan retains
its explicit simplified fallback. The frozen Phase 326 observations
remain unchanged and all 108 valid proposals retain their original rows
and legacy trace fields; the 107 complete careers retain both full annual
calculation traces and pension amounts. The 24 malformed source references
and four conflicting cooperative subtype hints no longer produce proposals.
Private mode comparison accepts exact issued scope, including an independently
confirmed legacy missing-earnings year; it rejects year-only selection and
unused or duplicate confirmations. Private official-form export is still
refused for this component. Primary occupation, actual historical monthly
settlement and independent award validation remain open. No legal evidence
or public release gate changes.
