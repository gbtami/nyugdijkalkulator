# Contractual relationship eligibility (phase 79)

## Legal evidence and boundaries

Scope: insurance status and eligible pension earnings for contractual work; 2026 award rules. Separate historical insurance eligibility from award-date netting. Sources inspected 2026-11-26; no new automatic eligibility threshold or rate is implemented.

- [1997 LXXX (old Tbj.), original publication](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0), §§5(1)(g), 9(1)–(2), 57(1); [1997 LXXXII §132(1)](https://njt.jog.gov.hu/jogszabaly/1997-82-00-00.70) (commencement). From 1998-01-01 the original ordinary contractual threshold is 30% of the general minimum wage in force on the first day of the preceding month, or 1/30 of that threshold per calendar day. The test applies to the contribution-base income, not gross contractual remuneration. Concurrent insurance is assessed separately by relationship; contractual income at the same payer within a calendar month must be combined for that eligibility assessment.
- [Old Tbj., later historical version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.100), §§4(s), 5(1)(g): the minimum-wage reference in later legislation is the first day of the current month. The amendment date changing the reference, other intervening amendments and pre-1998 rules are not fully audited. Do not extrapolate the original rule throughout the old Tbj. period.
- [2019 CXXII (new Tbj.), original text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0), §§4, 6(1)(f), 12(1), 97(1): general regime from 2020-07-01; 30% monthly threshold or the corresponding 1/30 daily threshold, monthly aggregation at the same payer. This is an eligibility threshold, not the employee contribution floor introduced in the same act. §§99–100 preserve old-law treatment for specified June payments and retrospective assessments.
- [2025 LXXXIII](https://njt.jog.gov.hu/jogszabaly/2025-83-00-00.5), §§64–65, 71(a)–(c), §119(3) (2026-01-01): a separately declared *tartós megbízási jogviszony* becomes insured under new Tbj. §6(1)(l), excluded from the ordinary §6(1)(f) earnings threshold; §27(2)–(3) extends the contribution floor and exceptions to it. See [amended Tbj.](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.37). Do not apply the ordinary threshold to this new registered category or infer registration from a generic mandate label. The new category is not supported automatically.
- [Tny. §22(1)(b)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103): qualifying insured contribution-base earnings are relevant from 1997. This does not imply that every payment in a contractual relationship is pension-eligible. Special bases such as EKHO require independent treatment (ORD-23).

Full amendment/exception and payment-date audit remains outstanding, including the implementing regulations on irregular payment and attribution. No threshold decision, actual contribution reconstruction, exclusion or new pension-netting regime is authorised by these findings.

## Why a PDF cannot establish the threshold in general

Even with a known minimum wage, the required inputs include the monthly contribution-base income (not necessarily the gross fee), period used for the eligibility decision, payer association and any special regime. For an invented monthly minimum wage of 200,000 HUF the ordinary full-month threshold would be 60,000 HUF; two 40,000 HUF contractual amounts at the same payer may satisfy it together, while two unrelated payers must be assessed separately. Annual totals do not establish which months qualify. The fact that the person is insured as an employee does not decide the separate contractual relationship's eligibility. A missing insurance row may reflect a non-insured payment, a reporting gap or a special arrangement. A zero or blank paid-contribution field is not sufficient proof of exclusion; a positive field is not proof of an ordinary insured regime either.

The narrative of a decision may explicitly explain an excluded payment. That can be a useful independent private validation source, but the importer does not parse narrative exclusion decisions or tie them to financial rows. Do not subtract an amount mentioned in the narrative from the table; it might already be absent. No raw narrative, identifiers or employer names are retained. The next stages should investigate the semantics of reported fields and the legally defensible correspondence of insurance and earnings records, not attempt to reconstruct monthly payroll or ask applicants to recall it.

## Implemented diagnostics

- Exact *munkavégzésre irányuló egyéb jogviszony* recognised as `other-work`, distinct from `contractor`, `employee` and unknown special labels. A hint is not a legal regime. The broader category still triggers the existing unsupported-category guard even when dates match.
- For earnings with either contractual hint, `annual-review.ts` checks that all earnings dates are covered by fully recognised intervals of the same category. This is date/category coverage only; matching does not prove common payer/relationship identity, nor does it confirm the regime. `contractual-coverage-unconfirmed` explains missing, partial or wrong-category evidence, irrespective of actual contributions.
- No automatic exclusion, no partial wage subset promoted into the automatic estimate, no new supported category in the baseline or detailed engine. The conservative divisor draft rejects the new warning; the original automatic preparers continue to reject unresolved records. The read-only source dialog labels the broader category separately; the existing incomplete manual development mode is not a pension estimate.
- Synthetic layout/review/automatic-preparation regressions test the exact broad label, matching and mismatched categories, partial periods, no insurance record, zero/blank/positive paid contributions, and fail-closed behaviour. Private compatibility check is not independent legal validation. No real records or their values in fixtures or documentation.

Evidence status: D for the diagnostic, U for new automatic eligibility/exclusion; full independent validation and release gates unchanged.

Phase 92: for the narrow already recognised 2013–2019 single ordinary mandate, use the complete reported pension base for the proportional amount-service assumption under Tny §39 and Vhr §56 (SRV-13, [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md)). The conservative aggregate 30% plausibility guard is not a reconstruction of monthly eligibility; do not alter recognised entitlement, reported earnings or divisor, or infer non-insurance from a low base. Other mandate scenarios retain the explicitly unresolved service assumption, not new eligibility rules.

## Phase 167 — conditional concurrent mandate income

Development-only opt-in for 1997, 1998 and 2006, for 2026 awards. This
is not an automatic insurance eligibility decision. The legal evidence above,
[ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md) (standard mandate
windows, 1997–2004 and 2005–2009), and [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md)
(1997-01-01–1997-12-31, 1998-01-01–2005-12-31, 2006 transitions) remain
applicable; no new rate or effective date is introduced. Tny §22(1)(b),
§22(6)–(7), Vhr §§15–16, old T. (1996 LXXXVII amendments) and old Tbj
§§5, 19, 24, 31–32 are the existing source chains. The 2006 standard
mandate pension deduction uses the statutory 4.6% health component, not
an inferred actual payroll rate.

Require one fully recognised full-calendar-year employee insurance interval,
exactly matching positive ordinary wage record, positive separately reported
mandate bases and pension contributions, all in the same year, and no
special regimes, absences, ambiguous extra monetary fields, or other
unresolved issues. Distinct-looking mandate rows are assumed additive,
not replacements. The same dates and base are rejected as ambiguous.
Each mandate base must fit its own interval's aggregate daily limit; the
combined gross must fit one annual cap without clipping. These are
conservative plausibility checks, not proof of actual cap allocation.
The ordinary wage interval supplies the days once; recognised service
and amount-service fallback are unchanged. No threshold reconstruction,
no payer or weekly-hours inference, and no missing earnings substitution.

The simplified comparison applies ordinary employee deductions to the
combined gross; the detailed scenario reuses existing explicit
`1997-2004-concurrent-standard` and `2005-2009-concurrent-standard`
markers for the mandate subset (10% in 1997/1998, 13.1% in 2006), then
one annual notional tax. Assumes qualifying insured mandates, matching
bases, payment year, no 36-hour exemption or other exceptions. The
actual exemption and combined cap allocation are unresolved. The default
preparer remains fail-closed; the local probe reports availability only,
not personal values. Private MÁK prefill rejects this scenario. Synthetic
regressions exercise the three years, rejection, detailed netting and UI.
Independent authority validation remains outstanding (evidence D/U),
public release restrictions unchanged.

## Phase 171 — conditional 2004 mandate plus unidentified absence

For income in 2004-01-01–2004-12-31 and 2026 awards only, extend phase
167's opt-in to a partially recognised full-year employee interval with
one matching ordinary regular-only wage, at least one separately reported
mandate base and exactly one unidentified `other` absence. The source
classification is unchanged. The absence must have no monetary evidence
or special flags, be inside the wage interval, have an exact positive
calendar-day count, and exactly explain the recognised-day deficit. Every
mandate interval must be disjoint from the absence; no inferred income,
coverage or additional days. Require the wage alone to meet the existing
paid-period minimum; no historical low-pay proportional-service inference.

[2003 CXVI §51(1)](https://njt.jog.gov.hu/jogszabaly/2003-116-00-00)
sets the 2004 daily ceiling at 14,500 HUF (366 days before reductions).
Original old Tbj §24(3) supports excluding non-contributory periods; the
exact effective 2004 version, amendments and exceptions remain unaudited.
Use the reconciled paid days as divisor and assumed cap days only in this
scenario. Keep both gross components unchanged below the reduced shared
cap, preserve recognised service and reject clipping or allocation.
Reuse ORD-42's 2004 standard mandate deduction (12.5%, versus 13.5%
ordinary wage) and annual notional tax, with the phase 167 assumptions
and unresolved exemption/eligibility/payment provenance. The simplified
comparison applies ordinary deductions to the combined gross. No new
statutory rate or engine rule. The opt-in UI discloses the unidentified
absence hypothesis and reduced ceiling, and the existing amount-free
`concurrentMandateScenarioAvailable` covers 2004. MÁK prefill remains
blocked for this conditional path. Synthetic tests only: exact and
excess cap, leap year, reconciled absence, service, separate rates,
conflicting absence evidence, duplicates, low wage, overlapping mandate,
UI and export rejection. No independent authority or legal validation
of the absence classification, actual eligibility or cap settlement;
release gates unchanged.

## Phase 172 — conditional 2010 wage/bonus, other-work and leave

For income in 2010 and 2026 awards only, extend the explicit concurrent
mandate scenario to one partially recognised full-year employee interval,
one exact matching full-year ordinary wage, additional distinct employee
wage rows outside explicit unpaid leave, and one base-only `other-work`
record. Require one exact positive non-earning unpaid-leave interval
explaining the entire recognised-day deficit. The annual primary wage
alone must meet the existing paid-period minimum. Reject duplicate-looking
wages, special flags, unsupported monetary fields and incomplete coverage.
The source categories are unchanged. The ordinary bonus is retained.

[2009 CXXX §70(1)](https://njt.jog.gov.hu/jogszabaly/2009-130-00-00.1)
sets the 2010 daily ceiling at 20,420 HUF (7,453,300 for 365 days).
Use the reconciled paid days as the assumed reduced cap and divisor, and
reject clipping of the aggregate (including ordinary bonuses). Also check
the contract base against its interval's daily ceiling after subtracting
any overlapping leave. These are sufficient conditional cap checks, not
an actual historical settlement or proof of insurance.

The broad contractual source interval can cover the leave. Explicitly
assume that it describes a reporting/payment period rather than proof of
additional earning days during that absence, and that no separate service
or divisor days arise from the contract. If it actually establishes paid
insurance during the leave, the divisor and potentially the ceiling would
need a different reconciliation. The overlap is disclosed in the scenario
assumptions; recognised service is preserved. The complete effective
old Tbj §24(3) amendment/exemption chain and actual day ownership remain
unverified. Do not silently use this as a default.

Reuse ORD-38's 2010-01-11–2010-12-31 standard mandate deduction (15.5%;
old Tbj §§19,25/A and [2009 LXXVII §§113,116,223](https://njt.jog.gov.hu/jogszabaly/2009-77-00-00)).
Require the whole contractual source interval inside that window and
assume payment within it, no old-law/delayed payment, same taxable base,
standard insured regime, and separate payment rather than correction.
Source period is not proof of actual payment date. Detailed netting adds
an explicit 2010 concurrent marker, permitting employee bonus alongside
that subset; standard employee rate is 17%. The existing annual combined
notional tax, 27% supplement, credit and valorisation rules are unchanged.
The simplified comparison retains the employee rate for all gross.

The existing opt-in action and `concurrentMandateScenarioAvailable` cover
2010; `mandate2010SourceAfterJan10` is a date-free boundary diagnostic,
not proof of a payment date. Default guard and private MÁK prefill refusal
remain. Synthetic tests only; authentic applicability, payment provenance,
actual eligibility, paid-day ownership and independent official validation
remain open. No public release change (D/U).

## Phase 173 — 2010 conditional preparation diagnostics

The amount-free blocked-year probe now reports `mandate2010ScenarioCheck`
for blocked 2010 entries with an `other-work` record. It returns `available`
or a fixed code for the first rejected guard, from the very same scenario
function. Earlier annual-review failures take precedence over later
specific checks. Codes distinguish review issues, coverage/layout/service,
record shape, leave evidence/day reconciliation, minimum wage, payment
window, reduced mandate cap and annual cap. No raw dates, day counts,
financial amounts or labels are emitted by this field. Passing the source
window does not prove actual payment dates. No changes to eligibility,
amounts, days, rates, UI, export, evidence status or release gates.
Synthetic regression tests check the diagnostic and preparation agree.

## Phase 174 — unexplained 2010 non-recognised days (conditional)

For the same 2010 income and 2026 award scope as phase 172, the reported
insurance-day count may be smaller than the full interval less the exactly
identified unpaid leave. The insurance table reports recognised insurance
rather than an independently established earnings divisor. Under explicit
opt-in only, assume the remaining non-recognised days were also non-earning
and cap-excluded days. Use the reported recognised count as both the assumed
annual divisor and annual cap-day count, with no second deduction of leave
from service. The unknown days' dates, legal category and actual earnings
status are not inferred. Reject invalid counts or counts exceeding the
calendar span less documented leave. No changes to the underlying records.

Keep the phase 172 wage-minimum check for the longer interval excluding only
explicit leave. For the individual mandate ceiling check, subtract documented
leave overlap and the entire unexplained deficit as a worst-case bound on
potential cap-excluded days inside its reporting interval. Reject if either
this bound or the reduced annual ceiling cannot accommodate the full reported
base; no clipping or arbitrary date allocation. This is a conservative
eligibility check for the hypothesis, not a reconstruction of actual payroll.
No new historical rates or verified legal rules are introduced; the existing
phase 172 sources, January transition assumption and unresolved cap-settlement
and day-ownership questions remain applicable. Tny §22 and Vhr §16 distinguish
earnings averaging from service; they do not prove this day-count hypothesis.

Show the additional assumed non-earning days before activation and in the
local conditional result, separately from documented unpaid leave. The local
trace retains the count, but the amount-free probe still reports only the
preparation status/guard code, without exact day counts or dates. The default
path, private MÁK prefill refusal, reported service, statutory engine and
public release gates remain unchanged. Synthetic regression coverage only;
no independent official validation of the unexplained days or cap allocation.

## Phase 248 — Separately registered long-term mandates (2026, conditional D)

Rechecked [2025 LXXXIII §§64–65, 71, 119(3)](https://njt.jog.gov.hu/jogszabaly/2025-83-00-00.5),
[Tbj effective 2026-01-01](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.37)
and [2026-10-01](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00): §§4(23),
6(1)(f),(l), 23(3), 25(1), 27(1)–(5), 77(1). Effective from 2026-01-01;
registered long-term mandates are insured without the ordinary mandate's
income eligibility threshold. The contribution rate is 18.5%. The monthly
floor applies separately to the relationship, subject to §27(2) partial-month
adjustments and §27(3) benefit/student exceptions. The payer is liable for
any floor shortfall; §23(3) treats that contribution as paid by the insured
for benefit calculation. Under [426/2025 (XII.23.) Korm. rendelet §2(1)](https://njt.jog.gov.hu/jogszabaly/2025-426-20-22),
the 2026 general minimum is HUF 322,800, so a full month's floor is HUF
96,840 and a partial month's daily reference HUF 3,228 (not the wage
regulation's separate daily wage figure).

[Tny effective 2026-01-01](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.102)
and [2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103): §§22(1)(b),(c),(h),
22(6),(10), 37–39, 43(1). The §27(2) floor cross-reference includes the new
category; §39(1) enumerates Tbj §6(1)(a)–(b),(f) and §6(2), not (l).
Consequently already recognised long-term days receive no proportional
reduction in this conditional model. §22(10) still requires pensionable
income days for the divisor; insurance alone is insufficient. NAV's
[2026 self-employment income guidance](https://nav.gov.hu/pfile/file?path=%2Fugyfeliranytu%2Fnezzen-utana%2Finf_fuz%2F2026%2F02.-az-onallo-tevekenysegbol-szarmazo-jovedelem-es-adozasa-2026.-01.-09)
is supporting guidance, not the statutory authority. No authentic 2026
registry-label/base mapping or independent pension award comparison is known.

Implementation: `long-term-mandate` is a distinct exact label hint, never
an alias of `contractor`. Only 2026 income ending before a supported 2026
award date is eligible for the new component. Require exactly matched,
fully recognised insurance/earnings periods, positive reported contribution
base and paid contribution, no competing monetary fields or special regime.
Assume the reported base is the complete pensionable amount (including any
applicable statutory floor already reported), attributable to the stated
period and paid under standard rules; every recognised day is assumed to
have pensionable income. Do not reconstruct a fee, missing monthly earnings,
actual deductions, exceptions or employer-funded uplifts. Screen each period
against the aggregate of its full and partial monthly floors using the
existing general-minimum reference; this is a plausibility screen, not proof
of monthly compliance. Below-reference periods remain unresolved rather
than inventing an uplift or inferring an exception. The 18.5% pension-specific
standard deduction and annual PIT follow the existing common engine.

`composedMandatePreparation` accounts for every monetary cell, uses a
separate record-scoped `composed-mandate-long-term-reported-base` acceptance,
and keeps independent long-term service full. Absence-free fully recognised
ordinary wages may be disjoint or overlap; count only the uncovered
long-term days in the divisor, and reconcile the authority's unique service
total before accepting overlaps. Disjoint ordinary mandates retain their own
service assumptions; no pooling to cure low bases. Overlapping mandate
payment envelopes, absences, low-pay employee components, unverified
registration, incomplete or contradictory reporting and special regimes
remain unresolved. Legacy year-only confirmation cannot enable this path
or bypass missing scoped acceptance. No automatic release expansion.

## Phase 259 — Long-term mandates in mixed-regime composition (conditional D)

Reuse the phase 248 dated statutory checkpoints (Tbj §§6(1)(l), 23(3),
25(1), 27(1)–(5); Tny §§22(1)(h), 22(10), 39(1), 43(1); 426/2025
Korm. rendelet §2(1)). No new rate, effective interval or statutory
interpretation is introduced. 2026 income only, before a supported 2026
award. `longTermMandateReportedFloor` is shared between standalone and mixed
preparation: the reported positive base must reach the aggregate monthly
30% floor (HUF 96,840 per full month, HUF 3,228 per partial-month day).
Each matched relationship is screened separately; neither wage nor another
mandate can cure a shortfall. No fee reconstruction, monthly allocation,
exception inference or proof of registration from payment data.

Mixed composition permits an exactly matched, fully recognised, disjoint
long-term mandate with ordinary wages and EFO and/or EKHO, optionally also
ordinary mandates. Require exclusive matching insurance and earnings, the
existing monetary component, and `mixed-regime-long-term-reported-base`
scoped to the paired records, in addition to the distinct-payment and
other applicable scopes. All recognised long-term days are assumed paid
and retain full amount-service; ordinary mandate proportional reductions
stay separate. Include the reported base exactly once at the standard
18.5% rate in both modes and retain one annual PIT calculation. The
standalone path remains available for mandate-only special-income families.
Overlapping recognised periods, competing payment envelopes, missing or
partial recognition, floor exceptions, absent wage foundation and
ambiguous registration/base fields remain blocked. Synthetic validation
only; no new authentic document or independent award comparison.

## Phase 273 — distinct overlapping ordinary mandate payment envelopes

This is a conditional payment-identity extension, not a new statutory
interpretation. Reuse the historical reporting-window/annual ceiling
analysis from phase 264 and the existing mandate eligibility, contribution,
and paid-day hypotheses. Different reporting intervals do not establish
that two payments are additive rather than corrections, or that each
reported period is a separate insurance relationship.

For 1997–2026, `overlappingMandatePaymentScope` permits two or more ordinary
`contractor` payment-only records with different overlapping windows when
each overlapping pair is contained in the same unique ordinary insurance
period, does not intersect separately reported mandate insurance, and does
not cover an absence. All other monetary, minimum-wage, recognition,
contribution and timing guards remain in force. Require the additional
`distinct-overlapping-mandate-payments` scope, including the owning insurance
and all affected earnings records. Account for each original base once;
add no divisor, entitlement, amount-service or ceiling days. Keep the
shared annual cap and independent reporting-window excess confirmation from
phase 264. A 2020 window crossing July 1 is still unresolved. Identical
windows, overlapping independently insured mandate periods, pre-1997
mandate overlaps, long-term mandate payment overlaps, cross-owner windows
and special payments spanning absences remain outside the extension.
The mixed path retains its existing separate-category insurance overlap
support; it does not extend the new payment hypothesis to long-term mandates.
No legal evidence upgrade, new legal source, or change in export/release gates.

## Phase 274 — special payment reporting envelopes spanning absences

For the 2026 award preview, extend the existing conditional ordinary mandate
preparation interval (1997–2026), subject to its unchanged effective-date
and regime screens, using `specialAbsenceEnvelopeScope`. This is a separate
money-only hypothesis for a positive ordinary mandate base whose reporting
window overlaps an exactly dated, independently reconciled ordinary absence.
Require one ordinary insurance owner containing the payment and intersecting
absences, at least one remaining paid-window day, and no separate special
insurance records in that income year. All absence intervals must be exact
and nonoverlapping. The new `special-payment-absence-envelope` scope includes
only the affected payment, insurance and absence references, in addition to
all existing family/annual/identity scopes. Overlapping mandates continue to
need their separate phase 273 scope. Do not infer extra earning, ceiling,
entitlement or amount-service days. For 1997–2012 require each affected
mandate to fit the daily reference times its remaining paid-window days;
phase 264's reporting-window excess confirmation does not waive this new
conservative restriction. Shared annual ceiling, 2010 and 2020 timing,
minimum-wage, duplicate and contribution safeguards remain.

This is not a new statutory absence-allocation rule. Existing Tny §22(1)(b),
§43(1), Vhr §16, the historical Tbj ceiling and payment-attribution evidence
above and the phase 218 NYENYI manual observations remain the legal and
source-field basis. They do not prove earning dates, payment identity or
settled contributions. See EKHO and PREPARATION-ARCHITECTURE phase 274.
No new legislation, rates, effective dates or independent award validation;
D/U unchanged. Exact absence-only payments, count-only intervals, cross-owner
windows, EFO and long-term mandate absence overlaps remain unresolved.

## Phase 280 — scoped standard-regime hypothesis for broad work labels

For 2026 awards, permit a narrow payment-only composition hypothesis for
2010-01-11–2012-12-31, reusing ORD-38 and the existing mandate netting
windows. Rechecked old Tbj [2010-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.41),
[2010-03-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.42),
[2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.48),
[2012-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.58) and
[2012-07-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.61),
§§5(1)(g), 5(2), 9, 18(5), 19(2)–(3), 24, 25/A and 31.
The category encompasses more than mandates, including non-entrepreneurial
contracts and specified elected officeholders. Standard insured persons in
§5(1)(g) and (2) share the labour-market contribution exemption in §25/A.
The ordinary state pension contribution is 9.5% in 2010 and 10% in 2011–12;
combined standard mandate deductions (assuming no other exemptions) remain
15.5%, 16% and 17%, respectively. Private-fund, timing and concurrent
36-hour exceptions are not established by this category or the contribution
ratio. The January 11 boundary is the existing implementation restriction,
not a claim that §25/A first took effect on that date. No complete new
amendment-chain audit or independent official pension validation is claimed.

Require positive reported base and pension contribution equal to the rounded
standard state pension component; this is a conservative corroboration
screen, not proof of the actual legal regime or monthly eligibility. Require
other monetary fields and absence count empty/zero, no special regime flags,
and containment within one ordinary insurance interval. Only employee
insurance records are permitted in the affected year. No independent
other-work insurance, allocation, inferred threshold, additional service or
divisor days. Existing wage, absence, overlap, timing, cap and monetary-cell
checks remain mandatory, including the reduced cap for absence envelopes.
Exact ratio matching is intentionally restrictive: rounding across multiple
payments or final settlement can cause genuine records to remain unresolved.

`assumedOtherWorkPayments()` makes a calculation-local view of the affected
payment records, not a change to the original registry category. The ledger
accounts for original source cells. New scope `other-work-standard-mandate-regime`
contains the affected earnings references and their ordinary coverage
references. Standalone and mixed composition require the scope as well as
all existing assumptions; the Hungarian offer and accepted trace disclose
it. Legacy scenarios retain their existing separate contracts. Synthetic
comparison against equivalent explicitly labelled mandate histories, wrong
ratio, special flags, independent insurance, duplicate references, absence
reconciliation, exact ceilings, overlap and boundary tests. Original 2011
EKHO fixture still needs recognition and cross-relationship evidence.
D/U and all release restrictions unchanged.

### Phase 282 — special payment windows across successive employment

Reuse phase 264 and 273–274 conditional eligibility, distinct-payment and
historical ceiling hypotheses for contiguous, independently established
ordinary coverage. Crossing payments must not intersect an absence or
competing special insurance. Scope the affected payment and all ordinary
owners separately; do not allocate bases, reconstruct payer identity or
infer insured days. The phase-280 broad label retains its exact contribution
corroboration and 2010–12 interval, with the same crossing confirmation.
No change to the actual legal rules, contribution settlement uncertainty,
pre-1997 exclusion or 2020 timing boundary. See PREPARATION-ARCHITECTURE.

## Phase 289 — unresolved other-work contribution discrepancies

Rechecked on 2026-12-01: old Tbj [2010-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.41)
and [2010-03-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.42),
§§19(2)–(3), 24(2)–(4), 25/A, 31(1)–(3),(7), 33(1)–(2), and
[2010 CI §§1–2,6](https://njt.jog.gov.hu/jogszabaly/2010-101-00-00)
(promulgated November 2, effective November 3, with the contribution
transition expressly applying to liabilities due from November 1).
For the existing 2010-01-11–2010-12-31 standard-mandate preparation window
and 2026 award preview, the ordinary pension component is 9.5%. Before
the private-fund transition the corresponding state component for members
was 1.5%, with a separate 8% membership fee; for 2010 liabilities falling
due November 1 onward the components become 9.5% and 0%. This is a
liability-due-date boundary, not a proof of payment timing from a source
interval. Do not extrapolate the transition's original 2011 end date or
rate into later amended law. Tbj §31(3) concerns the cash health contribution,
not a reduction of the pension rate; §31(7) exempts specified professional
service members' additional income from pension contribution. §§24 and 31
provide a shared ceiling and refund rules. These are possible alternative
contexts, not proof that any one applies to the reported records.

The nine remaining synthetic legacy-only samples all have a 200,000 HUF
base and a 1 HUF contribution (rather than the ordinary 19,000 HUF), across
three bonus values and three recognition-deficit counts. They are below
the assumed annual and payment-window caps and do not establish any special
status, settlement, alternate contribution base or separate fee. A genuine
1.5% state-only amount would be 3,000 HUF on that base, not 1 HUF. No
inference of private-fund status from the amount alone; the modern PDF
field mapping, payment-level rounding and actual refund/settlement are
unverified. Reported contributions are corroboration, not the statutory
pension netting deduction (Tny §22(6), [2026 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)).

Extract the existing Phase 280 exact rounded standard-rate screen into
`hasStandardOtherWorkContribution()` and reuse it in the legacy 2010
concurrent mandate adapter, without changing its other guards or the
composed 2010–12 screen. A positive mismatch with otherwise valid inputs
now reports `mandate-contribution-unresolved` (amount-free diagnostic).
Retain earlier structural and ceiling failure precedence. No tolerance,
rate inference, omitted income or alternative deduction. Reject even under
legacy year-only or source-scoped confirmation; do not offer a conditional
calculation through that adapter. Test private-fund component/fee amounts,
one-forint mismatches, exact rounding boundaries, deficit and no-deficit
cases, source immutability, UI and coverage audit. Actual alternative
regimes may be valid but remain unresolved without appropriate evidence.
The separate 2011 legacy mixed EKHO adapter is not changed here and its
other-work evidence requires its own retirement audit. D/U unchanged;
no new statutory formula, full historical amendment audit, independent
award validation, authentic-document claim or public release approval.

## Phase 290 — same-window mandate identity and residual wage ceilings

Expanded synthetic audit: different amounts in exactly the same mandate
reporting interval pass the legacy duplicate-key test but are rejected by
`overlappingMandatePaymentScope`. Distinct amounts do not prove separate
payments rather than corrections or replacement reports. Retain the
composed rejection and record the coverage gap instead of silently
accepting it under the existing overlap scope. See LEGACY-RETIREMENT for
pre/post matrices. Further review must address separate source-scoped
payment identity, duplicate-looking rows, annual and reporting-window
screens, absence ownership and pooled service without inferring payer IDs.

The 2010 legacy other-work scenario now also applies the existing Phase
285 conservative residual-day payment-envelope check to additional wage
rows. Reuse `conservativePaidEnvelopeDays` with exact documented leave
and residual unexplained recognition deficits; include the entire regular
and bonus total. No date assignment or additional days. Withhold where
there is no guaranteed potentially earning day or the reduced reference
is exceeded; diagnostic `additional-wage-reduced-cap`. This is a
conservative evidence screen, not proof of a separate statutory per-row
ceiling. No change to standard contribution corroboration, the 2010
payment-date assumption, rates or statutory annual cap rules. The Phase
290 proportional-service guard is separately documented in
PROPORTIONAL-SERVICE. No new legal evidence or release approval.

## Phase 291 — separately scoped same-window mandate reports

Resolve the Phase 290 identity gap conditionally, not as a statutory rule.
In the existing ordinary-mandate preparation domain (income 1997–2026,
2026 award), group payment-only contractor rows with exactly equal start
and end dates. All bases must be positive and pairwise different; equal
bases remain duplicate-looking regardless of contribution values. Reuse
ordinary mandate monetary validation, contiguous ordinary owner geometry,
source uniqueness, and the complete monetary ledger. No independent
mandate insurance may overlap a group. Long-term mandates are excluded.
Different amounts do not prove separate payments or identify payers; the
new `distinct-mandate-same-window` assumption names the group rows, their
ordinary insurance owners, and intersecting exact absence records. Other
assumptions (ordinary mandate eligibility, other-work classification,
different-window overlap, cross-relationship, absence, timing and pooled
service) remain independently required as applicable.

For 1997–2012 require the sum of the group's reported bases to fit one
conservative daily reference times guaranteed potentially earning days,
excluding exact absences and any separately assumed residual deficit.
Do not multiply that capacity by the number of payments or use the
above-window reporting exception for a group. Count-only absence dates
remain unsupported in this component. The annual ceiling, including
applicable mixed-regime accounting, remains unchanged. For 2013–2026
there is no historical pension contribution cap; ordinary eligibility,
recognition, timing and modern floor checks still apply. The group creates
no entitlement, divisor, cap or amount-service days; where the existing
pooled-service assumption applies, the complete accounted base is used
once in that calculation. No independent insured service inferred.

The legacy adapter now refuses identical mandate reporting intervals even
if the bases differ. Year-only and legacy record-scoped acceptance cannot
supply the new distinctness assumption. These are conservative preparation
policies, not a reconstruction of actual payroll, payment dates, employer
identities, correction history or a separate statutory per-window limit.
Existing legal evidence (including SRV-04) and release gates are unchanged;
no new source independently establishes payment distinctness. See the
Phase 291 compatibility audit in LEGACY-RETIREMENT.

## Phase 292 — retirement of the year-specific concurrent mandate path

The standalone conditional mandate preparation now uses only the composed
components and their exact-source scopes; the older year-based hypothesis
cannot be selected. The previous `mandate2010ScenarioCheck` first-failure
labels described the retired implementation, not general legal criteria.
For current 2010 other-work diagnostics use `composedMandateCheck` and the
availability boolean; an unresolved result is not proof of invalid income.
The other-work contribution screen, residual-day and same-window ceiling
bounds, proportional-service conditions and historical timing assumptions
remain unchanged. No new historical source or independent validation.
See LEGACY-RETIREMENT Phase 292 for the frozen numerical/matrix controls.

## Phase 295 — mixed EKHO corroboration

Reuse the Phase 280 exact rounded standard pension-component screen and
Phase 289 fail-closed approach for the retained 2011 mixed EKHO adapter
(2011 income, 2026 award preview). The existing historical basis is old
Tbj [2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.48)
§§5(1)(g), 5(2), 19(2)–(3), 24, 25/A and 31, with the qualifications in
Phase 280. No extension of the effective interval or new amendment-chain
audit is claimed. The 10% state component corroborates the standard
regime; it does not establish insurance, payment dates, exemptions,
actual field semantics or separate payment identity. Alternative rates,
private-fund components, refunds and separately rounded payments are
not inferred from a discrepancy. Tny §22(6) netting remains separate.
Check every other-work row, not only the total, after the existing
structural/ceiling screens. Positive mismatches are unresolved, not
necessarily invalid payroll. Synthetic tests include both other-work
rows, near-rate and tiny mismatches, exact whole-forint rounding,
absence-free composed counterfactuals, both acceptance routes, UI and
private tools. No independent official or authentic-document validation;
existing D/U classification and public release restrictions unchanged.

## Phase 300 — cross-owner mandate payments with exact absences

The Phase 274 reduced reporting-window reference now also applies when a
money-only ordinary mandate crosses contiguous employee owners under the
Phase 282 scope. Supported component interval 1997–2026 income years for a
2026 award, subject to all existing narrower wage, absence, other-work,
minimum/floor and transition guards. Each intersecting absence is exact and
belongs wholly to one screened ordinary owner; all crossed owners and
intersecting absence rows enter the absence confirmation. No allocation of
money or new service/day capacity. Require a positive paid remainder;
1997–2012 individual and same-window group bases must fit their reduced
reference (no reporting-window excess fallback); shared annual cap remains.
No change to the Old Tbj. §§5, 9, 19, 25/A or New Tbj. §§6, 12 eligibility/rate
evidence, payment timing, Tny §22(10) or Vhr §56 interpretation. In particular,
2020 payment timing and independent mandate restrictions remain binding.
Synthetic tests include 2012 and 2018 leave/sickness, cap boundaries and
scoped acceptance. These do not independently establish legal eligibility.

## Phase 345 — retain the contribution corroboration boundary

The Phase 344 residual reference checks deliberately separate the broad
other-work classification from the ordinary wage/absence preparation and
conditional ceiling screens. Passing the latter screens does not establish
that the reported contribution base and paid pension contribution describe
the same eligible ordinary mandate earnings. This remains true for positive
contributions above the standard rounded reference, including differences
greater than one forint and intervals crossing the November 2010 liability
transition. A reporting interval does not establish when liabilities fell
due. Neither an exact alternative reference match nor a near match alone
establishes the historical regime.

Retain `hasStandardOtherWorkContribution()` and all existing eligibility,
source-scope, recognition-deficit and ceiling guards. Do not widen a
rounding tolerance, substitute a different percentage, infer a contribution
base from the paid amount, or omit the unresolved payment to make a career
calculable. Further expansion requires independently supported field
semantics and liability/payment evidence, or an appropriately delimited
new preparation rule with its own legal basis and regression tests.

The residual diagnostic is not an exhaustive explanation of every possible
payroll discrepancy. An unresolved history is an acceptable outcome for
the development preview; no requirement to make every private trial
calculable justifies weakening these guards. No private source observations
are recorded here. No new legal interpretation, calculation behaviour,
evidence classification or release approval.


## Phase 346 — following-year reference diagnostic

The Phase 280 documented standard state pension contribution reference is
10% in 2011–12. For a residual 2010 broad other-work record, report whether
the positive integer fields match the rounded 2011 reference and whether
the recorded contribution is below, equal to or above it. This is only an
arithmetic screen, not proof of the liability date or an alternative 2010
rate. In particular a reporting interval crossing November or extending
through December is not evidence that a liability falls due in 2011.
No inference of payment allocation, contribution base, or rate is made.
Retain all Phase 345 guards and evidence classifications. No private source
observations are included. Synthetic cases test one-forint boundaries,
exact matches and refusal to authorize preparation despite those matches.

### Phase 348 — 2010/2011 liability boundary research

The promulgated [2010 CXXIII §§167–168](https://mkogy.jogtar.hu/jogszabaly?docid=a1000123.TV&pagenum=3)
inserts old Tbj §62(1) and changes §19(2),(7) from 9.5% to 10%. The new
rates apply to income acquired and contribution liabilities arising from
2011-01-01. The explicit transitional exception retains the 2010 rules for
2010 December contribution-base income acquired by 2011-01-10 and reportable
in the December 2010 return. [2010 CI §1](https://njt.jog.gov.hu/jogszabaly/2010-101-00-00)
originally retained 9.5% during the private-fund moratorium; it is not an
independent 10% 2010 regime. These provisions explain why a 10% arithmetic
match on a source covering a 2010 work interval can be a meaningful timing
research lead, but do not establish its actual acquisition date, reporting
period or statutory netting year. A January payment alone is insufficient to
establish the new rate because of the explicit exception.

The preparation guard stays unchanged. Need authority reporting semantics
for a contribution base and contribution associated with a work interval,
including prior-period payments and corrections. Do not shift money into a
following year, treat a matching contribution as proof of the payment date,
or apply the 2011 statutory netting rate to a 2010 row on that basis alone.
Do not require applicants to reconstruct historical payroll. This is a legal
research lead, not a new permitted category, rate or calculation.

### Phase 361 — separate relationship, payment and pension calculation years

Research for a 2026 award, confined to the existing post-2010-01-10
2010 broad other-work composition and a hypothetical standard 2011
payment. This is not a new supported rule or proof of an actual payment date.

Primary sources, checked 2026-12-03:

- Old Tbj [2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.48)
  §18(5) uses the rate at payment, including payments after termination;
  §§19(2)–(3), 25/A(a) give the standard insured mandate components (10%
  pension, 4% in-kind and 2% cash health, no labour-market levy).
  Keep Phase 348's [2010 CXXIII §§167–168](https://mkogy.jogtar.hu/jogszabaly?docid=a1000123.TV&pagenum=3)
  transition: qualifying December 2010 income received by 2011-01-10 and
  included in the December return follows the previous rules. A standard
  2011 rate hypothesis excludes the transition, exemptions, fund-specific
  rules and mixed liability dates; no individual date is inferred.
- Old Tbj implementing decree [195/1997 (XI. 5.) Korm. rendelet,
  2010-01-01](https://njt.jog.gov.hu/jogszabaly/1997-195-20-22.33),
  [2010-12-23](https://njt.jog.gov.hu/jogszabaly/1997-195-20-22.36),
  [2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-195-20-22.37)
  §§4(2), 4/A(1)–(5). Nonmonthly remuneration can be assessed at payment or
  due date over the underlying remunerated interval. The general ceiling
  rule uses the payment date, but §4/A(2) has a late-payment attribution
  rule, and (5) treats post-termination remuneration as paid on the
  termination date for the ceiling. Paragraph (3) deals with an interval
  extending into the following year. Therefore neither the 2011 ceiling
  nor the 2010 ceiling is automatically correct just from the ratio. The
  actual termination, due date, payment and allocation remain unestablished.
- Tny [§22(4),(6),(9)–(10)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV)
  and [Vhr §15](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22) distinguish
  payment-time contribution rates from calendar-year tax and valorisation.
  The current wording refers to income earned/paid; the legal allocation
  of this reporting shape to a particular annual pension tax/valorisation
  bucket has not been independently established. Do not equate the
  relationship interval to the income acquisition year.

Supporting reporting evidence: NAV [1108 instructions, printed p.103,
example 6](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2011%2F1108%2F1108#page=103)
explicitly splits a multiyear mandate fee paid in 2011 across the underlying
insurance years (including 2010) on separate return pages. The accompanying
example 3 also describes broad code 41 for mandate relationships. This is
contemporary supporting reporting evidence, not proof of the MÁK extract's
income-year mapping or a specific payment date. Extracted text was accessible;
the rendered PDF page retrieval failed.

`followingYearOtherWorkCompositionDraft()` uses the same annual mandate
composition and ledger guards as the active route. The separate research
mapping requires positive integer base and contribution, a rounded match
with the 2011 10% reference and a mismatch with the 2010 9.5% reference,
valid 2010 dates within the existing post-January-10 window, broad payment
shape, ordinary ownership, absence reconciliation, exact source scopes and
both the reduced-envelope and shared annual reference ceilings. No reporting
window exception is accepted. Mixed timing/explicit mandate rows are outside
this initial research slice. A short or long reporting interval does not
establish the actual payment date. No changes to the ordinary guard, raw
sources, monetary attribution, service or divisor dates.

`followingYearOtherWorkNettingReferences()` compares two arithmetic
references keeping the same reported-year annual tax, valorisation and
ceiling: the counterfactual 15.5% standard 2010 mandate deduction versus the
hypothetical 16% standard 2011 deduction. Only the mandate subset changes
rate; the wage and bonus deductions remain the 2010 values. Annual notional
PIT is recomputed once on the combined taxable earnings, not independently
per payment. The 2011 deduction reference is not a complete payment-year
allocation alternative; it does not move income or validate either tax year.
The original paid contribution is corroboration, not an actual deduction.
The next step is to research the annual allocation and possible defensible
conditional treatment; any payment-year allocation must reconcile both
calendar years and the applicable ceiling exceptions without double counting.

The opt-in residual diagnostic exposes only availability and explicit
unestablished timing/ceiling statuses. Neither draft nor references are in
the active inventory, so even issued research scopes cannot enable the
calculation. Synthetic tests include different intervals, multiple payments,
rounding ambiguity, malformed references, source conflicts, ceiling excesses,
unchanged ordinary eligibility and consent isolation. No authentic financial
values, legal evidence promotion, independent award validation or changes to
release gates.

### Phase 362 — two-year income attribution sensitivity (not a selected rule)

For the Phase 361 research slice only, distinguish the pension income-year
question from the hypothetical 2011 payment-time contribution deduction.
Sources checked 2026-12-03:

- [Szja tv., 2011-01-01 consolidated text](https://njt.jog.gov.hu/jogszabaly/1995-117-00-00.84)
  §9(1), (2)(a), (3): generally cash income is acquired at receipt, credit or
  qualifying transfer, including income from a ceased relationship. This
  supports investigating payment-year income taxation; it is not itself a
  pension-specific annual allocation rule. The employment-specific §26
  exception and the separate Phase 348 Tbj transition must not be generalized
  to all mandate income. No actual payment/acquisition date is established.
- [Tny, 2026-09-27 consolidated text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
  §22(1),(4),(6),(9),(10) and [Vhr, 2026-07-01 consolidated text](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
  §15(1)–(6), §16: payment-time contribution rules, annual notional PIT and
  annual valorisation, earning days. Vhr §15(5)(k),(l) has distinct 2010 and
  2011 credit references. Neither the old Tbj ceiling attribution nor NAV's
  separate insurance-year return pages decide the annual pension tax bucket.
- [Kúria Mfv.10630/2012/4, 2013-09-16](https://eakta.birosag.hu/anonimizalt-hatarozat-pdf/?azonosito=AHK4T__13544763&birosagName=K%C3%BAria&ugyszam=Mfv.10630%2F2012%2F4)
  distinguishes periodic arrears from a one-off payment and attributes regular
  salary arrears to the entitlement period under the *special* Hszt service
  pension calculation. It is not a precedent establishing attribution for
  ordinary mandate income under the 2026 Tny. Extracted decision text was
  accessible; rendered page retrieval failed.

`followingYearOtherWorkAllocationReferences()` compares two income-year
allocations of the same hypothetical 2011-deducted mandate payment. The
2011 receiving row is taken from the existing preparation run (including
its conditional ordinary wage, mandate or EKHO treatment); do not infer a
receiving year from an absent or unavailable row. Both alternatives retain
all ordinary income, original divisor days and the source-year cap
hypothesis. Only the mandate subset, after its separate contribution
calculation, is transferred between annual tax buckets. Recompute the
existing annual notional tax and valorisation once per year, preserving
bonus and other prepared income accounting. Do not recompute the transferred
income as ordinary salary, count its days twice or apply an additional
payment-year contribution ceiling. The receiving row's existing netting must
not silently clip gross again. EFO, missing/benefit evidence and unsupported
receiving-year preparations are excluded from this research slice.

This is a numerical attribution sensitivity, **not** a legal allocation,
range of legally guaranteed results, verified shared ceiling settlement,
complete detailed-mode comparison or pension estimate. The two-year total
can differ even where gross and days are identical; no automatic choice of
larger result. The residual probe uses the same hypothetical preparation run
and reports only availability, receiving preparation status and the fixed
ceiling hypothesis. The actual payment, income year and ceiling attribution
remain unestablished. No new confirmation or active calculation path, no
authentic financial values, no promotion of evidence or release gates.

### Phase 363 — whole-career income attribution sensitivity (research only)

`followingYearOtherWorkCareerScopes()` and
`followingYearOtherWorkCareerReferences()` extend the Phase 362 comparison
without promoting either allocation into the active estimate. In addition to
the Phase 361 research scopes, the complete receiving-year source set must
be independently confirmed for `other-work-income-year-allocation-research`.
Any ordinary conditional preparation (including the receiving year's mixed
regime) still needs its own issued scopes. The existing engine must have only
the 2010 unresolved annual blocker before the research-only preparation can
run. Other unresolved years, invalid layout or service, insufficient coverage,
and invalid refined calculations prevent the complete comparison.

The shared preparation and pension calculation retain the recognised and
amount-specific service, all original annual earning days and the existing
other-year inputs. In each mode only the two annual valorised totals are
replaced with the corresponding Phase 362 references; then the same pension
amount function computes the final monthly amount. In the detailed research
mode the receiving year and other unaffected years retain their existing
conditional refinements. The 2010 contribution hypothesis is shared by both
research modes. No supplementary earnings, new ceiling settlement, income
reclassification, duplicate payment or extra service is inferred. Any
benefit choice is deferred in both modes and a known-earnings-only history
remains incomplete. All other preparation assumptions remain in force.

The explicit local `--other-work-sensitivity` probe uses hypothetical scopes
with the existing coverage selection policy and prints only the two final
amounts and signed difference per mode, with a privacy warning. Ordinary
coverage and active estimate/export eligibility are unchanged. The residual
projection reports only availability and the direction of the difference.
No external service is contacted. These are two sensitivity references, not
upper/lower bounds on the legal pension or independent estimates. The actual
payment date, pension income year and historical ceiling settlement remain
unverified; Phase 361–362 sources and effective-date limitations remain
controlling. No new statutory evidence or release approval is asserted.

### Phase 364 — explicitly accepted local career research panel

Expose the Phase 363 comparison in the local PDF development review as a
separate whole-career research action, **not** an annual inventory proposal or
an ordinary estimate. A feasible complete comparison is necessary before an
offer is displayed. The existing conditional offers for any other blocked
years are included with their disclosures; the 2010 and 2011 research scopes
are issued on explicit acceptance. The actual result is recomputed using
those tokens, and resetting removes it. No result amounts appear in the
hypothetical offer. Both allocations and their signed difference are shown
for each mode; neither is selected as a preferred amount. The timing,
contribution, source-year ceiling and day assumptions remain explicit.

The result retains the existing preparation assumption disclosures and shares
the ordinary estimate's evidence-year qualification extraction, including
missing earnings, incomplete benefit records, benefit continuity, unverified
EFO divisor and deferred favourable calculation. Later earnings are not added;
there is no MÁK export, ordinary comparison or forecast for this research
route. The amount-free coverage audit adds an optional top-level
`otherWorkCareerResearchAvailable: true` when a complete hypothetical
comparison succeeds, without changing ordinary `allExistingScenarios` or
blocked-year counts. This distinction prevents a numerically successful
sensitivity calculation being counted as a complete supported estimate.

No new source, legal interpretation, historical effective interval or
numerical assumption is introduced. Phases 361–363 remain the controlling
research evidence and limitations. A small sensitivity difference is not a
bound on other uncertainties, and no public release gate changes.
