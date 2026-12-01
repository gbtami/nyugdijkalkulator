# Partially recognised insurance periods — phase 81

## Legal distinction and sources

For the 2026 award preview, [Tny, version effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), §§37(1), 38(1), 39(1), 42(1), 43(1)–(3), 22(10): an ordinary unpaid leave period without pension-contributory earnings is excluded from service; service days are counted once and the authority's registry is the primary evidence. §39 concerns amount-service, not the divisor. Compare [Tny effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.101). [Vhr effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), §§16(2)–(3), 56(1)–(2): do not proportionally reduce the earning-day divisor; exclude suspended/non-contributory days from the minimum-wage comparison. Vhr §57 also illustrates that a recognised-day deficit need not be unpaid leave. The full award-date version and historical exception audit remains open.

MÁK's [service time guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugellatasra-jogosito-szolgalati-ido) distinguishes sickness benefit from unpaid leave and lists pre-1998 exceptions. Its [pension amount guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa) excludes unpaid leave and sickness benefit from the divisor. These explanations corroborate the statutory distinction, not a proof of PDF field semantics.

The insurance table's `Figyelembe vehető napok száma` is a count, not a calendar mask. The narrative statement identifies entitlement service. A 365-day interval with 335 recognised days does not by itself establish which days are excluded, why they are excluded, or whether the earning days or amount-service equal 335. Do not subtract the deficit again from the authority total, apply proportional service to it blindly, or infer missing days from a different year's records.

## Restricted synthetic scenario (income 2013-01-01–2019-12-31, 2026 commencement)

This is a preparation assumption, not a new historical legal rate or a claim that every partially recognised period is covered. Use the existing uncapped ordinary employee netting and general minimum wages (see MINIMUM-WAGE-EVIDENCE and SRV-01). The window deliberately excludes historic cap allocations through 2012, the 2020 transition and later monthly contribution-floor regimes. The exact historical leave exceptions and authority's field interpretation are not comprehensively audited.

Recognise `unpaidLeave` only for an exact, closed ruled, unambiguous earnings row labelled `Fizetés nélküli szabadság`; revoke on ambiguous continuation as for sickness. Retain the boolean and original numeric/date fields only. Add `partially-recognised-insurance` to every affected annual review, even zero-day and cross-year intervals; prevent manual incomplete-mode omission, partial proposals and generic drafts. Only the dedicated automatic scenario may proceed:

- One ordinary insurance row, one matching regular-only ordinary earnings row, both within one year and before award; no other earnings/insurance rows except exact unpaid-leave rows. No EKHO, benefit, overlapping, unclear or additional components. All leave amounts and contributions absent or zero, dates inside wage interval, counts equal inclusive spans, no duplicate/overlapping leave.
- Authority's narrative service reconciles to insurance totals without global overlap or layout issues. Positive recognised days strictly below interval length, and the sum of explicit leave days equals exactly the deficit. Divisor comes from wage interval minus explicitly dated leave, not directly from the service count. Preserve all wages; no invented monthly allocation.
- Require regular gross at least the general minimum wage for the **entire** original interval, even before removing leave, a deliberately conservative sufficient threshold under the existing wage-as-base assumption. Do not apply a sickness add-back or compute proportional service for lower wages here. No second service deduction. The full career may still have independently supported proportional reductions in other years. Retain the existing ordinary no-special-regime assumption.
- Both automatic estimates share this row and authority service total; show a separate trace of calendar days, recognised days, leave days, divisor and full-period minimum. Existing manual preview remains blocked for these years. No release gate change.

## Verification

Synthetic regression: 20 calendar years 2006–2025 give 7305 days; ten days of exact leave in leap-year 2016 give 356 earning days for that year, 7295 entitlement days, 7295 amount-service days (no other reduction) and 7295 total divisor days. This crosses the 20-year entitlement boundary. Gross remains 3,600,000 HUF. Tests cover 2013/2019 endpoints, 2012/2020/2021 exclusions, two distinct leave periods, missing/duplicate/paid/sickness/ambiguous leave, contradictory service totals, low wages, bonus, EKHO and other/cross-year insurance. Parser geometry and incomplete-mode regression are synthetic. No authentic partial-service PDF or independent final pension validation is claimed. Further work: separately support combined sickness and leave, low-pay proportional service, multiple relationships, historical ceilings, later contribution floors, pre-1998 exceptions, and other causes of incomplete recognition only with adequate evidence.

Phase 85 extends the narrow scenario to disjoint, exactly labelled sickness benefit intervals alongside unpaid leave. Only unpaid leave reconciles the service deficit; both reduce the divisor. Other restrictions remain. See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md).

## Phase 90 — proportional service with reconciled unpaid leave

For income 2013-01-01–2019-12-31 and the supported 2026 award preview, supersede the full-original-period minimum threshold in phase 81/85. Rechecked [Vhr §56(1)–(2)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100) (2026-07-01 consolidated text), [Tny §§39,42](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.101) (2026-07-01 text; see also SRV-05 for September text), and [MÁK service-time guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-figyelembe-veheto-szolgalati-ido-kiszamitasahoz), p. 3, example 2 (page image inspected 2026-11-27). The guide confirms full sickness-day add-back after reducing paid days; Vhr excludes suspended and noncontributory days from the reference. Non-recognised unpaid leave is never added back. No independent combined-absence worked example found. Full effective-date/exception audit remains open.

Keep all earlier matching, coverage, positive regular-only wage, exact label, date/count, no-overlap, no conflicting money/classification and service-deficit reconciliation guards. Assume the reported regular wages are the complete eligible base; for below-reference pay assume Tny §39 applies (no full-working-time/training exception). Working time is not known. Use existing monthly minima (MW-01), full paid months at monthly minimum and remaining paid calendar days at one thirtieth; preserve exact thirtieths and round only final proportional days upward (intermediate rounding parity not established). Define C = calendar span, U = non-recognised unpaid days, T = recognised sickness days, D = C−U−T, R = C−U. The paid reference M excludes both absence types. Amount service = min(D, ceil(gross × D / M)) + T. The career reduction is R minus this amount, never C minus it. Both methods share the result, divisor and unchanged reported earnings. `insuredDays` in the proportional trace now means recognised days before proportional reduction. The annual UI shows the adjusted reference and discloses the applicability assumption. No additional historical payroll questions, new rates, parser classifications or statutory engine changes.

Synthetic 2016: Feb 1–10 unpaid leave and Mar 1–20 sickness, 366 calendar, 356 recognised and 336 divisor days. 454/2015 Korm. rendelet §2(1) gives 111,000 HUF monthly minimum; 10 full paid months + 30 residual paid days gives 1,221,000 HUF. With 610,500 HUF gross, 168 paid days + 20 sickness days = 188 amount-service days. Career totals 7,295 entitlement, 7,127 amount-service, 7,275 divisor. At or above adjusted minimum, no proportional reduction. Test exact ratio boundaries, fractional reference, unpaid-only, accident/GYÁP substitutions, supported/unsupported years, invalid/overlapping intervals, accumulated reductions and detailed mandate coexistence. Earlier zero-wage and other guards still fail closed. No authentic combined-absence PDF or independent combined pension validation; D status and synthetic-only release gate unchanged.

## Phase 168 — conditional capped 2009 unpaid leave

Scope: 2009-01-01–2009-12-31 ordinary employment and 2026 award preview only.
[2008 CII §53(1)](https://njt.jog.gov.hu/jogszabaly/2008-102-00-00)
sets the 2009 daily pension contribution ceiling at 20,400 HUF.
[2007 CXXVI §227(2)](https://mkogy.jogtar.hu/jogszabaly?docid=a0700126.TV&pagenum=4)
replaces old Tbj §24(3) with the annual ceiling reduction for periods without
contributory income, including unpaid periods. The archived [0908 instructions,
printed p. 91](https://nav.gov.hu/pfile/file?path=/nyomtatvanyok/letoltesek/nyomtatvanykitolto_programok/archiv_programok/nyomtatvanykitolto_2009/0908/0908)
(visual check 2026-11-28) independently corroborate the calendar-year rule,
20,400 HUF daily limit and reduction by non-contributory calendar days.
The full effective 2009 Tbj consolidation/amendment chain could not be opened;
no historical exception audit or independent award calculation is claimed.
For the award-date divisor and service rules retain SRV-05/01 above; ordinary
netting and minima use existing ORD-08 and MW-01, not a new historical rate.

Require explicit opt-in; default and other capped years remain blocked. Reuse
exact leave reconciliation, single regular-only wage and insurance, no special
flags, no overlapping absences or other income; require complete calendar year
and positive reported pension contribution. Require wage at least the existing
paid-period minimum; do not infer historical proportional service for low pay.
Use 365 minus exact unpaid-leave days as both divisor and assumed cap days;
require unchanged eligible wage at or below 20,400 times those days. Reject
above-cap amounts rather than clipping or allocating; no double deduction from
authority-recognised service. Set capAlreadyApplied only after this guard.
Actual payment year, wage/base identity and absence/ceiling-day identity remain
conditional. Both estimates use the same row and the conditional result label;
private MÁK prefill rejects this new scenario. Probe emits only a boolean
historicalUnpaidLeaveScenarioAvailable, never days or amounts.

Synthetic tests: 10 unpaid days -> 355 paid days, 7,242,000 HUF ceiling,
3,600,000 HUF unchanged wage and 7,295 recognised career days. Cover exact
ceiling and one-forint excess, low wage, inconsistent/duplicate/paid leave,
missing contribution, other income, contradictory totals, sickness, adjacent
unsupported years, opt-in and private export. No authentic result validation.

## Phase 170 — conditional 2007 unidentified non-earning absence

Scope: 2007-01-01–2007-12-31 ordinary employment and 2026 award preview.
[2006 CXXVII §55(1)](https://mkogy.jogtar.hu/jogszabaly?docid=A0600127.TV)
sets the daily pension contribution ceiling at 18,490 HUF for 2007. Original
[old Tbj §24(3)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
excludes periods without contributory income from the annual ceiling; later
consolidations also contain this exclusion. The exact effective 2007 Tbj
version and amendment chain have not been independently established, so
use this only as a conditional reduced-cap check, not a verified historical
rule extension. Existing ORD-08, MW-01 and SRV-01/05 references apply.

Reuse phase 168's full-year, single regular-only wage and insurance, positive
reported contribution, layout/service reconciliation, paid-period minimum,
and no-clipping guards. Require at least one explicitly labelled unpaid-leave
row and exactly one `other` row with no conflicting category flags. All
absence intervals must be within the wage interval, disjoint, exactly dated,
with the reported day count equal to the span and no monetary fields or
contributions other than absent/zero. Require their combined count to equal
exactly the recognised-service deficit. Only after explicit opt-in, hypothesise
that the unidentified interval is another non-recognised non-earning absence;
do not relabel the source, identify its legal cause, infer missing dates, or
claim that reconciliation proves its legal treatment. Subtract the combined
intervals from the divisor and assumed cap days, not from already recognised
service. Preserve the reported wage only if it fits the reduced cap and
meets the paid-period minimum. All other ambiguous records remain blocked.

The existing historical conditional assumption, result label and private MÁK
prefill rejection apply. Display unidentified days separately and show the
actual daily ceiling for the selected year. The amount-free probe emits
`historicalUnpaidLeaveScenarioAvailable` for 2007. Synthetic tests cover
20 total absence days (including 5 unidentified), 345 divisor days, 6,379,050
HUF ceiling, exact boundary and one-forint excess, conflicting flags, duplicate,
overlap, mismatched days, low wages, default blocking, UI and export. No
independent award validation or public release change.

## Phase 222 — conditional 2000 wage and bonus with exact unpaid leave

Scope: 2000-01-01–2000-12-31 ordinary employee income, 2026 commencement.
[1999 CXXV §48(1)](https://njt.jog.gov.hu/jogszabaly/1999-125-00-00)
sets the daily contribution ceiling to 5,520 HUF. Original
[1997 LXXX §24(3)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
explicitly excludes unpaid periods from ceiling days; later versions retain
that exclusion. The exact consolidated 2000 Tbj text could not be opened;
use the reduced ceiling as a conditional conservative sufficiency check, not
as a newly verified general historical ceiling allocation rule. The existing
2000 ordinary rate evidence (including 1999 XCIX §100(2)), SRV-01/05,
ORD-08 and MW-01 apply. No new rates or entitlement rule.

Reuse the full-year exact-leave and recognised-service reconciliation from
phase 168, including disjoint dated unpaid leave, positive reported pension
contribution, single matched employee insurance and wage, no sickness or
other income/regime, no unexplained deficit, no clipping. In 2000 only,
permit a nonnegative separately reported contribution-liable taxable bonus
in the same wage row. Preserve regular and bonus separately, require the
combined gross to fit the reduced daily aggregate ceiling and the regular
wage alone to meet the paid-period minimum (no low-pay historical service
inference). Do not require bonus payment dates or reconstruct monthly pay.
The ordinary pension-specific netting retains the distinct bonus component.
Require explicit opt-in; preserve the conditional label and private MÁK
prefill rejection. The actual wage/base identity, payment attribution,
full historical amendment chain and exceptions are unverified. No service
reduction twice, no change to other years or release gates.

Independent synthetic fixture: 7 days of leave in leap year 2000, 359 divisor
and recognised days, 1,981,680 HUF reduced ceiling; 600,000 HUF regular and
25,000 HUF bonus retained. Tests cover exact combined cap, excess, low
regular wage, negative bonus, inconsistent leave and monetary evidence,
service mismatch and private export refusal. A de-identified developer
sample motivates the scenario; no real records are committed and no
independent award validation is claimed.

## Phase 227 — reusable ordinary absence reconciliation

First migration of the preparation architecture, for the existing ordinary
uncapped 2013-01-01–2019-12-31 income regime and 2026 commencement only. This
is not an absence-law cutoff: the calendar component is independent of the
income regime. The capped years through 2012 and the 2020 contribution-law
transition (including the September monthly floor) need their own monetary
components before the new path may be used there. No new historical rate or
eligibility claim. In particular do not enable 1988–1989 pension preparation
merely because their absence-day geometry can now be reconciled.

Award-date authority: [Tny §§22(10),38(1)(e),39,42(1),43(1), effective
2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), and
[Vhr §§16(1)–(3),56(1)–(2), effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100).
The absence treatment and proportional comparison are distinct. Reuse
SRV-01/05/06/08/10/11 and MW-01 and the existing ordinary netting; old Tbj
§24(2)–(3) repealed by 2012 CLXXVIII §305 point 2, see [historical consolidated
Tbj §24 and note 166, §65/C and note 432](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.67).
The latter preserves the 2012 rules for specified December 2012 income
received by 2013-01-10; use the existing ordinary reported-period assumption,
not a claim to reconstruct payment dates or to settle transition arrears.
No complete historical exception/field-interpretation audit is claimed.

`reconcileOrdinaryAbsences` accepts an already uniquely matched relationship,
its reported recognised count, and typed absence intervals/counts. It validates
real calendar dates, containment, disjointness and recognised-service deficit.
Exact leave and sickness intervals may be combined; only unpaid leave reduces
recognised service. For a count smaller than the reported envelope, the first
migration requires that the envelope equals the employment period and there
are no other absence records. Treat the explicit count as an aggregate, not
as evidence of exact absence dates. Multiple unlocated counts, unlabelled
absence, ambiguous ownership, inconsistent service, conflicting regimes or
nonzero absence money remain unresolved. The single relationship restriction
is an evidence/implementation boundary, not a law that forbids concurrent
employment. Exact zero-day/full-absence years retain their previous preparers.

`ordinaryAbsencePreparation` consumes the source references from the annual
review, with existing ordinary wage-as-base/no-special-regime assumptions.
It migrates the previously supported modern partial-insurance cases and
also accepts count-only ordinary leave or sickness, including partial-year
employment. No proportional reduction is needed if regular wage alone meets
the entire employment period's minimum-wage reference. This is a sufficient
upper bound even when the locations of the missing days are unknown: a full
month costs 30 thirtieths, and removing any day leaves at most 30; removing
paid days in a partial month also cannot increase the reference. If that
sufficient test fails, withhold rather than place the absences. For exact
intervals use the existing proportional calculation, including sickness-day
add-back. For bonus-bearing records require regular pay alone to establish
full amount service, otherwise withhold pending verified treatment of the
bonus for the proportional comparison. No assumption token is added: these
are evidence-bound decisions under the already disclosed ordinary baseline
assumptions, not a new opt-in scenario. Existing historical conditional
adapters and clean exact-sickness/full-year paths remain; this is not yet a
fully composable annual pipeline.

The runtime preparer obtains regular/bonus/exempt amounts directly from the
whole-cell ledger (not an after-the-fact trace): every source monetary cell
has one decision, the reported contribution is informational corroboration
and not a second earning or a computed deduction. Blank irrelevant cells
are distinct from zero. The amount-specific service reduction is applied to
already recognised days once. The UI identifies count-only evidence and the
upper-bound minimum reference; ambiguous owner and insufficient dates/base
for the service comparison have distinct failure reasons. No new public
release or authentic-document validation is implied.

Independent synthetic cases cover all seven years, full and partial periods,
leap years, exact and count-only leave/sickness, regular plus bonus plus
reported contribution, service-deficit reconciliation, malformed/missing
fields, multiple/concurrent relationships, regime endpoints and cross-year
absence envelopes. The complete comparison matches exact versus count-only
where the regular-wage threshold proves full service; legacy modern exact
leave outputs match after excluding the newly added monetary trace. The
old blanket bonus rejection is replaced by a low-pay bonus rejection. The
calendar geometry also passes a pre-1992 synthetic case without activating
historical pension netting. No independent new MÁK final amount or full
historical boundary audit. Synthetic-only public release gate unchanged.

## Phase 229 — daily-ceiling ordinary absence component

Income interval 1994-01-01–2012-12-31, 2026 award preview. This is the
existing daily-ceiling regime (ORD-08), not a new fully audited historical
rate pack. Rechecked 2026-11-30: [1993 VIII §29](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
sets old T. 103/B(2), (4)–(5), including the exclusion of non-earning periods;
old T. 103/B(2), (4)–(5) in the archived 1996-10-22–12-31 consolidated
text (`1975-2-00-00.45`, p. 58) retains that exclusion and 2,500 HUF/day.
[1996 LXXXVII §§12,27(5)](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00)
changes the cap to 3,300 HUF/day for January 1997 contributions and retains
the non-contributory-day exclusion. [Original 1997 LXXX §24(2)–(3), §57(1)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
provides the annual daily cap and exclusion of periods with no contribution
base from 1998. Rechecked §24(2)–(3) in the [2011-04-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.50)
and [2012-07-26](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.62)
texts: the exclusion expressly includes sickness benefit and unpaid periods.
The repeal and December 2012/January 2013 bridge are documented in phase 227.
The intervening consolidated versions, all annual budget provisions and
all special exceptions are not fully audited. No change to existing
`dailyCeiling`, standard annual netting, or date-of-payment assumptions;
1992–93 monthly/hybrid ceilings and later contribution floors are out of
scope. The usual 2026 award Tny §§22,38–43 and Vhr §§16,56 evidence remains
as in phase 227. This is conditional D-level evidence, not a verified
historical payroll reconstruction.

`ordinaryGrossAccounting` uses the ordinary wage/bonus ledger throughout
this regime; competing contribution bases, exempt amounts, profit sharing,
missing/invalid regular wages, nonzero absence money, special regimes and
unmatched source records remain excluded from this path. One uniquely matched
ordinary relationship, positive reported pension contribution as corroboration,
reconciled service deficit, and exact or unambiguous single count-only
absence are required. No identification of unknown absence types. A fully
recognised multi-year row can be clipped as in phase 228; no apportionment of
an unexplained multi-year service deficit. Existing sickness label scope is
retained (ordinary sickness, not newly inferred accident/child-care coverage).

The `ordinaryDailyCeiling` component consumes calendar days and separately
reconciled non-contributory days. It does not consume service days, infer
unpaid days from wages, or clip the monetary ledger. In this narrow conditional
ordinary case, assume all remaining days have contribution-liable earnings and
all typed leave/sickness days lack such earnings; hence ceiling days and
divisor days agree but recognised service may differ. The whole wage plus
bonus must fit that annual ceiling. Exact equality is permitted; above-cap
allocation remains unsupported even for a single wage component here.
`capDays` and `capAlreadyApplied` are passed explicitly only after the
sufficient check. Reported contribution is never an extra income or a verified
actual deduction. From 1997 require regular pay alone to establish full amount
service; for a count-only absence use the full-period minimum as a sufficient
upper bound. Retain the conservative historical low-pay guard. No new
proportional-service inference. Pre-1997 service remains recognised service.

Activation requires `capped-ordinary-absence` confirmation scoped to the
review, year and all affected insurance/earnings records. Year-only approval
cannot activate it. Local UI and amount-free coverage audit use this scope;
legacy year selection is explicitly separate in the compatibility API and
cannot confer new component consent. The two old exact-leave scenarios
(2000 and 2009) now prefer the migrated path in UI/audit where eligible;
legacy callers and the 2007 unidentified-absence scenario remain unchanged.
The historical conditional trace still prevents private MÁK prefill. Clean
exact-sickness automatic candidates and other older adapters remain until
migrated; no blanket change to automatic eligibility or public release.

Invented end-to-end cases cover all 19 years, full and partial employment,
leap years, count-only leave/sickness versus exact dates, regular plus bonus,
positive contribution corroboration, combined exact leave and sickness,
cap equality/excess, low pay, malformed or conflicting evidence, independent
scoped acceptance and legacy acceptance, stale and wrong scopes, UI reset,
and the 1993/1994 and 2012/2013 boundaries. Legacy exact-leave pension
results agree for 2000 and 2009. No independent new official award value.

### Phase 230 — ordinary absence in the early ceiling transition (2026 award)

Rechecked 2026-11-30: [1992 IX §§21,49(1),(3)](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00)
introduces old T. §103/B(3)–(5) from March 1, with the 900,000 HUF annual
reference (75,000 monthly, 2,500 daily), 750,000 HUF for March–December
1992, and exclusion of non-earning periods. [1993 VIII §§29,39(1)](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00)
replaces §103/B(2),(4)–(5) from March 1, 1993 with the annual daily limit
and the same exclusion. Reuse ORD-02's existing full-month/hybrid reference,
not a claim that the original law establishes a strict standalone monthly
payment cap in every situation. January–February 1992 remains uncapped for
the ordinary employee under the existing reference. Complete effective-text,
payment attribution and exception audits remain open; the standard annual
netting and 2026 award-day scope are unchanged.

`ordinaryTransitionCeiling` uses independently reconciled exact paid
calendar days and the existing `earlyAggregateCeiling` reference. This
conditional screen assumes all remaining days have contribution-liable pay,
all reconciled absences have none, and reported wage/bonus belong to the
supported paid periods. It preserves gross without allocating or clipping any
cell. In addition to aggregate capacity, require the entire gross to fit in
the smallest possible capped bucket (75,000 HUF if any full monthly period,
2,500 times the paid daily-regime days if present). The uncapped period imposes
no bound. This is a conservative sufficient screen under the stated reference
and attribution assumptions, not a necessary legal eligibility condition;
amounts exceeding it may be perfectly eligible, but cannot be certified by
this component. No reconstruction of monthly pay or payment dates. Partial
capped months remain unavailable in this path. An unlocated count is enough
inside the wholly uncapped 1992 interval or wholly daily 1993 interval;
counts in the monthly regime or spanning a transition remain unavailable.
The monthly and daily counts in the trace are separate from recognised
service and divisor days. The annual input has `capAlreadyApplied` with no
invented daily equivalent of the hybrid cap; in the uncapped January–February
case this signals that the early transition check was completed, not a cap
reduction. Pre-1997 amount service remains unchanged.

The same single-owner ordinary source, absence and monetary ledger guards
apply as in phase 229, including contribution corroboration. A distinct
review/record-scoped `transition-ordinary-absence` confirmation is required;
legacy year confirmation and the daily-ceiling rule's confirmation cannot
activate it. UI, hypothetical coverage audit, conditional detailed status and
private MÁK prefill guard recognise it. Existing clean early aggregate and
JENYI adapters remain unchanged (they have different evidence assumptions).
Synthetic complete careers cover both March boundaries, full-month absences,
partial daily/uncapped intervals, leave versus sickness, exact/count parity,
unknown allocations below the aggregate cap, malformed dates and wrong
scoped confirmation. No independent new MÁK observation or public release change.

### Phase 231 — modern ordinary absence (2020–2026 income, 2026 award)

Rechecked 2026-11-30: [old Tbj, 2020-01-01 text, §19(2)–(3)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.100)
and [new Tbj §§25(1), 27(2)–(3), 77(1), 104(7)](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.8),
with the [original](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0)
and [2026 text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00).
Ordinary non-exempt employee deductions total 18.5% both through June
2020 (10% + 7% + 1.5%) and from July 2020 (unified contribution). No
allocation across July is needed under that standard assumption. The
floor difference is waived for July/August 2020 (§104(7)); from September
2020, §27(2) uses 30% of the monthly general minimum, with thirtieths
for partial months and statutory exclusions for suspended insurance and
sickness benefits. §27(3) contains exceptions. [Tny §22(1)(h), §39(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
links the floor to pension income and amount-service rules; reuse the
existing Vhr §56 reference and MW-01 wage table. See PROPORTIONAL-SERVICE
phase 73 for the existing no-absence complete-month uplift adapter.
Full historical amendment, exemption, payment-attribution and field
semantics audits remain open; evidence D, no independent award validation.

`ordinaryModernFloor` separates pre-floor periods (through August 2020),
ordinary single-month periods with no uplift needed (regular earnings alone
at least the full/reduced 30% floor), and multi-month periods under the
explicit no-monthly-uplift assumption. The latter requires regular earnings
alone to reach the paid-period minimum (the full-period upper bound for
count-only absence). This is only an aggregate plausibility screen, not proof
that each month's minimum contribution was met. Example: two months of
20,000 and 100,000 HUF are not equivalent to two months of 60,000 HUF; do
not infer equal monthly earnings or a floor top-up from annual totals.
No new uplift calculation for absence cases, no inferred exemptions, and
no inference from the reported paid contribution. A single-month regular
amount below the reference and multi-month low-pay histories remain blocked
in the migrated path; the existing clean/legacy paths and their explicit
fallbacks are not changed. Count-only low pay needing precise placement
remains blocked. For a single-month exact absence above/equal to the floor,
regular-only low pay may use the existing proportional-service assumption.
A low-pay bonus combination stays unresolved.

Require one matched ordinary relationship, labelled non-contributory
absence(s), reconciled recognised days, the existing complete monetary
ledger and exact record-scoped `modern-ordinary-absence` confirmation.
No double deduction of recognised leave or extra divisor days. Preserve all
regular/bonus source amounts and the 18.5% annual standard deduction.
The UI and amount-free audit use the scoped confirmation; the multi-month
fallback is explicitly marked unresolved for the floor even after acceptance.
Independent synthetic end-to-end cases cover all seven years, a 2026 partial
award year, exact/count-only parity, June/July/August/September 2020,
January/February 2021 and December 2023 wage changes, reduced floor equality
and one-forint shortfall, proportional service, malformed and ambiguous
sources, scoped confirmation rejection/reset. No new rates, no public
release permission, no verified independent final pension amounts.

### Phase 232 — disjoint ordinary relationship components

For the 2026 award, reuse the existing Tny §22(10), §39(1), §43(1), Vhr
§16 and §56 sources and evidence limitations above and in [DIVISOR-DAYS](DIVISOR-DAYS.md)
and [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md). No new deduction rate,
legal effective-date claim or evidence promotion. Applicable income intervals
for this composition migration are 1988–1991 and 2013–2019 (the existing
uncapped ordinary absence regimes), not arbitrary sample years. The pre-1997
primary occupation restriction is respected by requiring disjoint periods.
For the later interval no overlapping-service attribution or low-pay rounding
method is assumed. The regular-only minimum comparison must establish full
amount service in each period; where periods share a month, the combined
regular amount must also reach the minimum for the known union of covered
intervals without absence exclusions. This is a conservative sufficient
condition, not a new statutory minimum. This prevents two individually
prorated parts of February from proving a whole month's reference incorrectly.

Require complete annual source accounting, no layout/service issues, exact
one-to-one same-year employee wage and insurance intervals, disjoint insurance,
no unexplained recognition deficits, uniquely contained and supported absence
rows (or none), and the previous ordinary monetary checks. Do not infer employer
identity. For each period use the same reconciliation and monetary functions
as the single-relationship path. Sum calendar, recognised and divisor days
only after disjointness is established. Recheck all monetary cells once at
annual level; preserve regular, irregular, and exempt amounts and corroboration,
never sum separately netted amounts. The authority's service statement remains
unchanged. The existing annual preparer invokes this migration for relevant
absence-review cases; clean ordinary paths are not replaced yet.

Independent synthetic complete histories cover both regimes, two and three
periods, gaps, count-only and dated leave/sickness, an absence-free component,
leap years, order independence, shared February, annual netting, complete service,
and rejected ownership, missing money, duplicate refs, special income and low
pay. Multiple periods in capped or modern regimes, same-family concurrency,
multiple unmatched earnings within one insurance period, and low-pay service
aggregation remain outside this migration. Public gates remain unchanged;
no independent new MÁK award amount.

### Phase 233 — shared daily ceiling for disjoint ordinary components

Income interval 1994-01-01–2012-12-31, 2026 award preview. Reuse the
conditional Phase 229 evidence and existing ORD-08 daily references. Rechecked
[1993 VIII §29](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00) (old T. 103/B),
[1996 LXXXVII §12](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00), and
[original old Tbj §§24,31](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
plus [2012-07-26 text §§24,31](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.62).
The references concern an annual daily ceiling reduced for non-contributory
periods; the multi-relationship provisions provide context but do not by
themselves resolve all sequential employer withholding, refund and payment
attribution questions. No new historical rate or full amendment-chain audit.
Pre-1997 primary/secondary occupation rules are not extrapolated to concurrent
employment; this migration requires disjoint employment.

Require the same exact one-to-one same-year ownership and complete annual
ledger as Phase 232, a positive reported pension contribution on each wage
row (corroborating only), and the Phase 229 absence and gross field guards.
Every component establishes calendar/recognised/divisor days, regular and
bonus gross and, from 1997, sufficient regular pay for full amount service.
Keep the combined shared-month minimum upper-bound check. The conditional
ordinary assumption is that all reported gross is eligible contribution-liable
income in the recorded year and all reconciled absence days are non-contributory.
Defer the daily cap until all components have been reconciled. Since these
periods are disjoint, sum calendar and non-contributory days separately and
apply `ordinaryDailyCeiling` once to annual gross. One period may exceed its
notional prorated share under this assumption; do not impose an independent
per-employer clipping rule. This is not proof of actual withholding or refund
allocation. If combined gross exceeds the cap, withhold this path rather than
allocate excess to any wage or bonus. Only emit `capAlreadyApplied` and
`capDays` on the checked annual row. The annual tax stage is unchanged.

Use the existing `capped-ordinary-absence` scoped assumption with ALL annual
sources; no year-only or partial-record confirmation. UI discloses the shared
annual ceiling. Synthetic complete careers exercise every year in the interval,
including a component above its notional share, exact/count-only parity,
source reordering, cap equality/excess, scope completeness, and rejected
missing contribution, low pay, overlap, unowned absence and conflicting
service. Legacy single-source and clean no-absence paths remain. No concurrent
or mixed-regime cap allocation, no evidence promotion or public release change,
and no independent award amount.

### Phase 234 — modern floor composition (2020–2026 income, 2026 award)

Reuse Phase 231's legal interval, ordinary non-exempt employee assumptions
and Tbj §§27(2)–(3), 77(1), 104(7) evidence; the original §27(2) relationship
start/end and partial-month exclusions were rechecked on 2026-11-30
([original text](https://njt.jog.gov.hu/jogszabaly/2019-122-00-00.0)).
Do not treat the floor as an annual shared limit or offset one contract's
shortfall with another's wages. The relationship-level floor screen runs
before annual aggregation, including on absence-free components. This
migration is confined to the existing absence-review trigger, disjoint
exactly matched same-year ordinary periods, all source cells accounted for,
no unexplained service deficit, and full amount service under each component
and the combined shared-month reference where applicable.

Each relationship retains its pre-floor, single-month no-uplift reference
or explicit multi-month no-uplift fallback. All-pre-floor composition has
no floor correction; independently checked single-month references (possibly
alongside pre-floor periods) have `composed-no-uplift`; any multi-month fallback
makes the annual floor unresolved even after scoped acceptance. These are
conditional ordinary assumptions, not proof of actual payroll reporting.
No pooled floor, no inferred exemptions or employer identity, no new uplift
or low-pay multi-relationship service algorithm. Same-month partial periods
are evaluated separately; the combined minimum bound is a distinct service
check, not a floor calculation. The annual ledger and tax calculation run
once; no new contribution rates or deductions. Confirm `modern-ordinary-absence`
over all relevant source records; no year-only or partial-scope acceptance.

Synthetic complete-career tests cover 2020–2026, 2026 partial award year,
exact/count-only parity, ordering, mixed pre-/post-floor periods, independent
single-month floors, high pay unable to cure a separate shortfall, shared
February, unresolved low-pay service, malformed/ambiguous ownership and
local UI trace. Retain the previous single-period and legacy clean paths.
The full historical amendment, exemption, payment allocation and source-field
semantics audit remains open (D); no independent official award validation
or public release approval.

### Phase 235 — shared early transition ceiling composition

Income interval 1992-01-01–1993-12-31, 2026 award preview. Reuse Phase
230 / ORD-02's conservative reference and assumptions. Rechecked original
[1992 IX §21](https://njt.jog.gov.hu/jogszabaly/1992-9-00-00) and
[1993 VIII §29](https://njt.jog.gov.hu/jogszabaly/1993-8-00-00) (old T. §103/B):
annual limits, reduction for non-earning periods and intra-year start/end.
These provisions do not by themselves establish strict standalone monthly
payment caps or the complete historical withholding/attribution mechanism.
No change to the previously documented effective intervals or evidence level.

Use the Phase 232 matched, pairwise-disjoint same-year ordinary relationship
and annual ledger checks, with Phase 230 contribution corroboration and
absence restrictions. Defer the early ceiling until after all components
are reconciled. `ordinaryTransitionComposition` shares the underlying
`earlyAggregateCeiling` reference with the single-source wrapper. Require
complete paid monthly-regime months **within each relationship**; two
partial contracts making a full calendar month do not establish historic
withholding. Unknown absence dates are permitted only within a wholly
uncapped 1992 or wholly daily 1993 source, with no dates invented.

Under the existing conditional source-period attribution assumption, each
full capped month receives the maximum possible gross from any source
covering it. March–December 1993 receives one combined daily ceiling and
all potentially attributable gross, including the full gross of a crossing
source. Count-only absences reduce the daily count without allocating dates.
Known uncapped-only amounts consume no capped capacity. A crossing source
can bound multiple possible allocations but is counted only once as annual
income. All bucket bounds must fit; neither clipping nor monthly payment
allocation is inferred. `allocationSafeCeiling` is the minimum bucket limit,
not an annual gross threshold in composed cases: `allocationBuckets` records
the actual checks and the UI displays them separately. Pre-1997 recognised
and amount-service time are unchanged. Emit `capAlreadyApplied` without an
invented daily equivalent; annual statutory netting runs once.

Require `transition-ordinary-absence` confirmation scoped to all annual
source records. Retain all legacy paths, complete historical audit limitations
and public gates. Synthetic complete careers exercise uncapped-only, monthly,
daily-only and mixed regimes, crossing gross, equality/excess, exact/count-only
parity, service, ordering, incomplete scope and unsupported partial months.
Independent official pension validation remains outstanding (D).

## Phase 266 — scoped unidentified non-earning interval composition

Income interval 1997-01-01–2012-12-31, 2026 award preview. Reuse the
conditional Phase 170/171 absence hypothesis, existing daily-ceiling
ordinary components, ORD-08, MW-01 and SRV-01/05; see Phase 176 for capped
EKHO. No new statutory rate or legal cutoff is established here. The interval
is a conservative implementation boundary for the existing post-1996 capped
ordinary regime. The original [old Tbj §24(3)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
non-contributory-day exclusion and award-date Tny §§39, 43 / Vhr §§16, 56
research are already recorded above and in LEGAL-EVIDENCE. Historical
consolidations, withholding settlement, exemptions, and source-field meaning
remain incompletely established. In particular, matching counts do not prove
that the unidentified period was unpaid leave or legally excluded.

`ordinaryAbsenceRows` selects at most one explicitly reported exact interval
per annual preparation with category `other` or unqualified `unpaid`, a
positive integer absence count equal to its inclusive date span, no conflicting
classification/benefit flags, and all monetary cells absent/zero. This is a
local hypothesis, not a change to parser categories, original records or
service statements. The interval must belong to one uniquely matched same-year
ordinary wage/insurance relationship with partial recognition. In that
relationship all absence dates must be exact and disjoint; their non-recognised
count must reconcile precisely with the authority's recognition deficit.
Labelled sickness is distinct and remains recognised. Do not locate missing
service days from counts alone, manufacture a missing absence record, or
assume money is zero merely because earnings are not reported. Count-only
absences in the same relationship, multiple unidentified intervals, special
flags, ambiguous owners, overlapping absence or special-payment envelopes,
and unresolved low pay remain blocked.

The shared `prepareOrdinaryRelationship` consumes the source once and uses
its existing leave-day arithmetic under the explicit non-earning/non-recognised
hypothesis. Ordinary and distinct-disjoint mandate/EKHO preparation reuse
this component without reclassifying the record. The existing monetary
minimum checks, historical cap and all specialised earnings screens remain.
The ordinary path uses `unidentified-non-earning-absence` scoped to every
annual source (including the ordinary capped hypothesis); mandate and EKHO
require it in addition to all existing family scopes. Preserve separate
entitlement/amount-service and divisor/cap accounting; no repeated deduction
from authority-recognised days. No public estimate without acceptance and no
private official-form export. UI displays the unresolved cause before and
after confirmation. All legacy alternatives remain available under their
original contracts.

Synthetic tests compare 2007 ordinary and 2004 mandate legacy calculations,
exercise exact/partial/disjoint ordinary owners, the 1996/97 and 2012/13
implementation boundaries, exact cap and one-forint excess, EKHO original
regimes, zero-money ledger ownership, scope completeness, UI and official
export rejection. The Phase 176 legacy 2012 EKHO fixture still needs
additional wage-payment/absence reconciliation (including special income
windows overlapping an absence); no retirement on the basis of these cases.
Modern/early unidentified intervals, other-work classification, unexplained
residual service deficits, and combined overlapping wage payments with
absences remain outside this extension. Evidence D/U, independent validation
and public release gates unchanged.

## Phase 272 — retire the historical opt-in fallback

The original phase 168/170/222 year-only historical scenarios (2009, 2007,
2000) are superseded by `ordinaryAbsencePreparation`, with explicit
`capped-ordinary-absence` or `unidentified-non-earning-absence` acceptance.
See [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md#phase-272--legacy-historical-unpaid-leave-retired)
for the pre-removal compatibility matrix and frozen calculations. No
legal rate, paid-day definition, statutory eligibility hypothesis, release
gate or evidence classification changes here. The old diagnostic name
now reflects the scoped offer; the former assumption ID and year-only UI
action are removed. The separate automatic 2013–2019 path is not retired
in this phase. All capped cases continue to withhold official-form export.

## Phase 278 — recognition versus absence evidence audit

The legacy 2011–2013 EKHO fixtures contain an unresolved distinction between
reported recognised time and presumed non-earning days. Rechecked the old
Tbj (1997 LXXX) §§8(a), 9(1) at the dated NJT checkpoints
[2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.48),
[2012-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.58),
[2012-07-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.61),
[2013-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.65).
Unpaid leave generally suspends insurance. The earlier texts expressly
except leave accompanied by GYED, GYES or GYET and leave to care for a sick
child under twelve; the July 2012 checkpoint also lists TGYÁS. Suspension
is assessed separately for concurrent relationships. This is not a complete
amendment-chain audit and insurance continuity alone does not establish
pensionable service or eligible income. No exception is inferred in code.
Old Tbj §24(2)–(3), checked at
[2011-12-31](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.57) and
[2012-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.58), separates
annual ceiling capacity from non-contributory intervals.

For the 2026 award preview, rechecked [Tny §§22(10), 37–39, 42(1), 43](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
(2026-09-27) and [Vhr §16(1)–(3)](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101)
(2026-07-01). Tny §42(1) excludes unpaid leave/release from work if no
pension-contributory earnings were paid for that time; §38 provides separate
recognition grounds, and §43 relies on the authority's records and counts
calendar days only once. The divisor uses days with eligible earnings, not
entitlement service; simultaneous insurance requires earnings in each
relationship. Neither full recognition nor a wage reporting envelope proves
eligible earnings or their absence on the leave dates. Conversely, an absence
row with empty/zero money does not prove that no remuneration for those days
appears elsewhere. See SRV-05/06 and ORD-08.

The existing synthetic fixtures illustrate the relationship-level discrepancy:

| Fixture | Calendar days | Explicit unpaid leave | Unidentified absence | Recognised days | Legacy divisor |
|---|---:|---:|---:|---:|---:|
| 2011 | 365 | 5 | 0 | 365 | 360 |
| 2012 | 366 | 6 | 2 | 361 | 358 |
| 2013 | 365 | 8 | 0 | 365 | 357 |

2012: first relationship (182 calendar days) has a five-day recognition
deficit matching three explicit leave days plus two unidentified days only
under the existing hypothesis; the second (184 calendar days) is fully
recognised despite three explicit leave days. Do not pool deficits across
relationships. The 2011 and 2013 fixtures preserve full recognition while
excluding all leave dates from the divisor under the legacy opt-in. Those
synthetic checkpoints establish existing software behaviour, not evidence
for a legal exception or the authority's actual field semantics.

Add a descriptive `absenceRecognitionCheck` to the opt-in blocked-year
probe only, for 1998 onward. Compare exact, disjoint, amount-free absence
records with the uniquely containing ordinary insurance interval's reported
recognition deficit. Use existing absence hints and the conservative
1997–2012 unidentified-absence candidate screen (diagnostic starts 1998).
Distinguish full recognition despite leave, equality with explicit leave,
equality only with unidentified intervals, and smaller/larger or otherwise
unresolved deficits. A count match is not legal reconciliation. Reject
ambiguous owners, overlap, count-only, invalid dates or money rather than
inferring placement. The projection contains fixed labels in insurance-array
order, no dates, amounts, day counts or identifiers. The legacy EKHO UI now
explicitly discloses the unresolved legal ground for full recognition.

No change to the preparation or annual calculation engine, no new assumption
scope, no adapter retirement, and no modification of reported service or
recognition. The general relationship-level reconciliation remains strict.
The legacy 2011–2013 conditional adapters remain research hypotheses, not a
verified statutory resolution. Also audit the generic annual candidate path
in a subsequent phase: `annual-review.ts` can subtract an exact unpaid row
from the divisor without invoking `ordinaryAbsencePreparation` when full
recognition produces no review issue. Its wider historical/label semantics
were not changed here. Before general migration, obtain source-field guidance
or an independent worked recognition/earnings example for the apparent
conflict, rather than assuming a statutory exception. No additional archived
NJT printouts are required for these checkpoints; full amendment and authentic
field audits remain open (D/U), all release gates unchanged.

### Phase 279 — generic annual absence reconciliation

The generic complete annual candidate and document-boundary candidate could
previously subtract exact `unpaid` rows from a fully recognised insurance
interval, irrespective of the unpaid-leave/sickness hint. The simplified
partial candidate had the same problem, and the calendar union hid duplicate
or overlapping sickness records. These were acceptance defects, not evidence
for a new pension rule.

Require explicit `supportedSickness` evidence, valid exact dates/counts,
zero or blank monetary cells, disjoint intervals and a unique containing,
fully recognised employee insurance owner for absences deducted by the
otherwise clean generic proposal. The existing wage-owner check still
applies. Preserve the recognised-service statement and supported ordinary
sickness examples (including the 2012 and 2014 MÁK fixtures). Accident and
child-care sickness retain their existing 2013–2019 implementation window.
Outside that window the former generic accident-sickness fallback is now
unresolved rather than assuming full amount-service. Explicit leave despite
full recognition, unclassified `unpaid` rows and overlapping absence dates
no longer produce a generic candidate. Emit `absence-recognition-unresolved`
for the otherwise clean complete or document-boundary proposal, display its
Hungarian explanation and block the corresponding divisor draft. Simplified
partial proposals exclude wage rows affected by the same unresolved absence;
independently usable disjoint wages remain eligible for that incomplete path.

Do not change issue contracts for the dedicated composed/legacy preparers:
reconciled partial recognition and confirmed historical/modern leave retain
those paths. In particular, the 2011–2013 legacy EKHO hypotheses remain
conditional and unresolved legally. This is not a comprehensive absence
validation audit: the concurrent ordinary baseline and standalone divisor
proposal for already blocked mixed histories retain their existing separate
contracts, and the generic amount-service fallback for supported sickness
with bonus/multiple wages is not redefined. Audit those separately before
claiming universal equivalence. No statutory rate, evidence upgrade,
recognition adjustment, new assumption or adapter retirement. D/U and all
release restrictions unchanged. No additional NJT versions were needed.

### Phase 281 — concurrent baseline and divisor-draft absence consistency

Phase 279 closed the generic wage-proposal bypass, but `divisorDraft()`
was still accepting any amount-free `unpaid` row with matching dates/counts
in fully recognised ordinary insurance, including explicit leave and rows
without a legal absence hint. Its calendar union also hid overlapping or
duplicate absence reports. The automatic concurrent baseline consumes that
same draft, so a clean unique service union alone could release an annual
estimate using unsupported divisor days.

Extract the phase-279 guard into `fullyRecognisedEmployeeSicknessEvidence()`
in `pdf/sickness-evidence.ts`, and apply it in both generic review and divisor
preparation before day accounting. Require valid dated, disjoint, amount-free
supported sickness with exactly one containing fully recognised employee
insurance owner, and no competing insurance on the absence dates. Sickness
assigned to a nonemployee owner, unclassified absences, full-recognition
leave and conflicting hints do not qualify. Ordinary sickness retains its
existing window; the pre-floor 2013–2019 accident/child-care lexical screen
and the additional child-care annual guards remain unchanged. The draft's
other conditions (1997–2026, date/coverage and family matching) remain in
force. Capped concurrent/sequential preparation (1997–2012, existing
exclusions) still requires fully paid periods; the ordinary concurrent
baseline still excludes 2020. A supported employee sickness interval may
account for an explicitly reported wage gap in the timing draft, but cannot
justify missing pay on other days. Reject duplicate table-local source
references, missing referenced rows and invalid calendar intervals before
constructing day arrays.

The 2019 concurrent wage/mandate and standalone divisor examples formerly
used an unclassified absence; explicitly mark their five-day absence as
sickness to preserve the intended positive checkpoints, and test the original
unclassified form as a rejection. Recognised service remains 7,305 days in
the career example, the 2019 divisor remains 360, and the annual gross and
both netting branches remain unchanged for the supported case. Duplicate
and overlapping sickness, invalid dates, ambiguous ownership, conflicting
hints, unsupported accident-sickness windows, and coverage audit bypasses
have regression tests. No inferred exceptions to unpaid-leave recognition;
no change to `reviewedDivisorDays()` arithmetic, generic partial-candidate
scope, dedicated reconciled absence/legacy contracts, or the concurrent
amount-service fallback. The last remains a disclosed unresolved assumption
(see PROPORTIONAL-SERVICE). Existing legal evidence (Tny §§22, 39, 42–43,
Vhr §16, historical Tbj §8; phase 278–279 audits) is reused; no statutory
rule or rate newly verified, 2026 awards only, D/U and all release/export
gates unchanged. No additional archived NJT material needed for this audit.

## Phase 294 — fully recognised non-earning periods: evidence audit

The Phase 293 EKHO recognition conflict is not a new general unpaid-leave
rule. Rechecked Tny §§22(10), 37(1), 38(1)(c)–(g), 42(1), 43(1)–(3) in the
[NJT 2026-07-01 version](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.101)
and [2026-09-27 version](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103),
and [Vhr §16(1)–(3), 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101).
Service recognition, amount-specific proportional service, eligible earnings
and divisor are distinct. Ordinary unpaid leave without pension-bearing
remuneration for that time is excluded from service under §42(1); §38
provides separate service grounds. Concurrent service counts once under
§43; Vhr §16(3) applies to simultaneously *insured* relationships, not to
all overlapping payment envelopes. Do not equate an employment interval
with uninterrupted insurance during suspension. The historical annual
contribution ceiling is a further distinct measure (Phase 278).

Historical Tbj §§8(a), (c), 9(1) snapshots reviewed again:
[2011-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.48),
[2012-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.58),
[2012-07-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.61),
[2013-01-01](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.65).
Ordinary leave suspends insurance; named childcare benefit and sick-child
care exceptions exist, with TGYÁS explicitly in the July 2012 and January
2013 snapshots. An exception to suspension does not alone establish
service recognition or the divisor. These are dated checkpoints, not a
complete amendment chain or proof for an unclassified leave row.

Supporting evidence, inspected 2026-12-01:

- Koncz István – Pánczél Áron, *Bevezetés a magyar társadalombiztosítási
  nyugellátások rendszerébe* (ELTE Eötvös Kiadó, 2021; manuscript closed
  2020-11-16), [pp. 85–86](https://www.eltereader.hu/media/2021/01/Koncz_Panczel_Bevezetes-a-magyar-tarsadalombiztositasi-nyugellatasok-rendszerebe_WEB.pdf#page=86)
  describes the historical pre-1998 leave recognition, including the first
  thirty days; it is not a post-1997 general exception.
  [p. 102](https://www.eltereader.hu/media/2021/01/Koncz_Panczel_Bevezetes-a-magyar-tarsadalombiztositasi-nyugellatasok-rendszerebe_WEB.pdf#page=103)
  distinguishes earning days from proportionally recognised service and
  discusses concurrent insured relationships. Secondary interpretation only.
- MÁK [divisor guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-az-osztonapok-kiszamitasahoz-es-rogzitesehez#page=1):
  ordinary non-earning leave and sickness benefit are excluded; paid holiday,
  rest days and paid sick leave are not. Example 1 gives 366−87=279 divisor
  days for a full-year 2012 employment with sickness benefit. Not an example
  of fully recognised ordinary unpaid leave.
- MÁK [service guide, pp. 1, 3](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-a-figyelembe-veheto-szolgalati-ido-kiszamitasahoz#page=1):
  start from service recognised in a decision, then add later service and
  consider proportional reduction. Example 2 on p. 3 has 308 divisor days,
  240 proportional wage days and 57 sickness days retained for amount
  service (297 total). This supports independent day measures for supported
  sickness, not ordinary leave. Use the existing independently reviewed
  arithmetic and not the guide as an authority for any new rate or rounding.
- MÁK [data reconciliation procedure](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-adategyeztetesi-eljaras):
  a preliminary registry statement can be corrected; the concluding decision
  recognises service and entitlement periods. The two are not interchangeable.
  Neither the guides nor the textbook provides a worked example establishing
  the legal ground of the original 2011–2013 EKHO discrepancy.

### Consequences for source provenance and preparation

`registry-layout.ts` currently extracts an explicitly labelled entitlement
`ServiceStatement {start,end,years,days}`; it does not certify decision
finality, the legal ground of each recognised day or amount-specific service.
`annual-review.ts` selects a unique covering statement. A row-level count
and an aggregate statement agreeing numerically do not independently prove
that the leave dates were recognised under a particular exception. A future
conditional estimate must preserve the reported authority total rather than
silently recalculate it, but explicitly distinguish reliance on a decision
from inference of a statutory exception. Amount-service needs its own
review; see Phase 91 in PROPORTIONAL-SERVICE. A separate source-scoped
confirmation may express an evidence-backed estimate, not cure a missing
legal ground, fabricate an absence classification or certify an official award.

The original Phase 293 fixtures remain unchanged: 2011 has five leave days
within the first fully recognised owner; 2012 has five reconciled days in
its first owner and three conflicting leave days in its second; 2013 has
eight conflicting leave days. The records contain no independent benefit
or other insurance evidence for the conflicting days. Annual remuneration
and empty absence monetary cells do not settle attribution of pay to the
leave dates. Do not infer sickness from a leave label, pool the two 2012
owners' deficits, assume that payment-only EKHO/mandate rows prove separate
insurance, increase historical ceiling capacity or subtract leave again
from the recognised statement. The counterfactuals from Phase 293 remain
synthetic diagnostic observations, not repairs to an applicant's data.

**Decision:** no new general recognition-preserving leave assumption yet.
Audit the source provenance and positive supported sickness/benefit cases
before considering a separate development-only decision-reliance
hypothesis. If evidence remains insufficient, withhold the disputed legacy
cases during retirement rather than force parity. The existing conditional
legacy EKHO hypotheses are retained only for current research compatibility;
this audit does not endorse them. The 2011 other-work contribution bypass
can be fixed independently first. No runtime, rate, evidence-status or
release/export gate change. Independent legal review, authentic field
semantics and complete historical amendment coverage remain outstanding.

## Phase 296 — decision reliance is distinct from a leave exception

See PDF-IMPORT Phase 296 for the audited document and parser boundaries.
Tny §67 protects service established by final decisions in the award
procedure, subject to its two exceptions; Tny §§96/B(10)–(11),96/D govern
revision separately. Kúria Kfv.VII.45.095/2024/4 (Phase 91, revisited)
confirms §39 still applies when determining the amount. This supplies a
basis for future conditional reliance on an independently established final
entitlement total, not a substantive unpaid-leave exception. The current
parser and anonymizer do not preserve evidence needed to establish status.
The 2011–2013 EKHO recognition conflicts remain unresolved; do not lower or
increase recognised days, conflate amount-service with entitlement or relax
divisor and cap guards solely because totals agree. No runtime change.

## Phase 297 — reported service as an estimation input

The Phase 296 proposed final-decision prerequisite is superseded by the
maintainer's document-neutral estimation policy (ESTIMATION-MODES and
PDF-IMPORT Phase 297). Section 67 remains relevant legal context for final
decisions, not a prerequisite for using a reported entitlement statement
in an estimate. An ÉRTESÍTÉS and a HATÁROZAT with identical numeric data
must be treated equally. The 2011–2013 conflicts remain unresolved in the
current composed implementation; a future scoped recognition-preserving
hypothesis must independently account for amount service, absence ownership,
divisor and cap days. No new leave exception or runtime change.

## Phase 298 — recognition-preserving leave estimate

For the 2026 award and 2006–2019 income years, the composed EKHO caller
may explicitly opt into the shared relationship reconciliation for a
fully recognised, exactly matched ordinary employment envelope with
exact, disjoint, explicitly labelled unpaid-leave intervals. No independent
EKHO insurance, unknown absence in the conflicting owner, count-only leave,
partial recognition discrepancy or modern floor hypothesis is admitted.
Other owners must reconcile independently. No source rows are altered.
Recognised days are preserved; divisor and capped-regime ceiling days
exclude the exact absence days once. The existing monetary, ownership,
payment-window and annual ceiling screens still apply. The regular wage
anchor/group alone must reach the full-envelope minimum (not merely the
paid-period minimum); no reduced amount-service inference is made here.
The annual `recognition-preserving-leave` scope covers all contributing
records and is disclosed before and after acceptance. No document-heading
or administrative-finality requirement. See Phases 294–297 for Tny §§22(10),
39, 42, 67, Vhr §56, MÁK guidance and the limits of the legal evidence.
This is a D/U conditional estimate, not a post-1997 unpaid-leave exception
or verification of official recognition. Implementation boundaries are
not legal effective dates. Legacy compatibility remains separately available.

## Phase 299 — cross-owner wage envelopes with exact absences

Extend the Phase 277 whole-payment ownership hypothesis to 1997–2019
income years for the 2026 award where disjoint ordinary insurance owners
have exact, independently reconciled, explicitly classified leave or
sickness intervals. Require the otherwise unmatched owner to be enclosed
by a single wage envelope spilling into just one adjacent owner with its
own unique exact report. No partition with absences, unidentified or
count-only absence, cross-owner absence interval, unexplained recognition
deficit or modern contribution-floor combination is admitted by this
extension. Use the actual owner's interval for reconciliation, minimum
and paid-day ceiling screens and the original source for all money; the
spill establishes neither paid days nor additional cap capacity. Include
absence records in the cross-owner scope as well as the existing exact
absence scope. Other existing payment and annual ceiling checks apply.

For EKHO and mixed EKHO with only ordinary insurance owners, the Phase 298
recognition-preserving assumption may also be used (2006–2019, full
employment minimum met by regular wages alone, exact unpaid leave,
separately scoped acceptance). No new exception to Tny §§22(10), 39 or 42,
Vhr §56, or to the previously documented daily ceiling rules. The ranges
are implementation limits, not new statutory effective dates. Mixed
composition constructs paid intervals on each actual owner, omitting
exact absences even where a wage report spills across the boundary.
No independent validation or administrative-status inference is implied.
