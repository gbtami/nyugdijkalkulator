# Overlapping earnings — phase 83 (2026-11-26)

## Legal distinction and evidence

Tny [§22(1)(a–b), (10), §43(1)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), consolidated version effective 2026-09-27, retrieved 2026-11-26: pre-1997 earnings use the historical main-occupation rules (1996-12-31 reference); from 1997-01-01 eligible contribution-base earnings may come from multiple insured relationships. The earnings divisor is based on insured days with eligible earnings, while service time counts an interval once. Vhr [§16](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), effective 2026-07-01, includes separate divisor treatment for concurrent relationships. See CONCURRENT-CONTRIBUTIONS and PRIMARY-OCCUPATION for existing limitations. These provisions do not determine whether two reported earnings rows represent the same payment. No new statutory rate, historical effective-date assumption or computation is introduced. Earlier 2026 award-date review remains outstanding under LEGAL.

MÁK's [reconciliation guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-adategyeztetesi-eljaras) explains that missing or incorrect earnings/insurance information can be investigated against supporting records. Its [registry extract guidance](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/kivonat-a-nyugdijbiztositasi-nyilvantartas-adatairol) describes contribution-related earnings; neither establishes how corrections, separately reported bonuses or duplicate entries are encoded in a decision PDF.

NAV's [08E announcement](https://nav.gov.hu/sajtoszoba/hirek/konnyites-a-biztositasi-jogviszony-bejelentesnel-szamos-pozitiv-valtozassal-jon-a-08e) and [draft-form explanation](https://nav.gov.hu/nyomtatvanyok/letoltesek_egyeb/nyomtatvanytervezetek/Megjelent_a_biztositotti_jogviszonyok_bejelentesere_szolgalo_08E_jelu_2026._evtol_alkalmazando_urlap_tervezet) describe a relationship serial identifier introduced for newly commenced relationships from 2026, distinguishing relationships with the same start and code. The identifier is an administrative enumeration/matching key, not a substantive legal test of insurance eligibility, pension entitlement or payment identity. The latter source is draft guidance, not legislation or a description of a pension decision. The [released 08E form](https://nav.gov.hu/nyomtatvanyok/letoltesek/nyomtatvanykitolto_programok/nyomtatvanykitolto_programok_nav/08E) is available. The visible PDF row serial is not established to be this identifier. No new identifier or employer name is retained.

## Preparation policy (1988–commencement, 2026 synthetic previews)

For every intersecting annual review, identify inclusive date overlap between earnings records with positive financial or paid-contribution evidence in the same recognition family. Employee, self-employed and mixed-insured categories are separate families; company-member and primary-company-member are grouped; contractor and other-work are grouped for ambiguity detection only (not equivalence of legal status). No such grouping establishes a real relationship. Absences and conditional benefits retain their independent rules. Distinct supported category overlaps still use the existing independent concurrent preparer.

The `overlapping-earnings` diagnostic withholds automatic, partial and manual review transfers, including incomplete-mode omission, divisor and ordinary income drafts. This deliberately tightens the synthetic review workflow; independent manual calculation outside an active import is unchanged. The `identical-looking-earnings` diagnostic additionally detects exact equality of projected date, category, financial, absence and special-regime fields (null is distinct from zero). Page/serial references are excluded from equality and remain attached to both original source records. Equality is not a deduplication rule. Different amounts are not proof of distinct payments either. No financial field, recognised days, divisor or source record is changed. Sorting plus a running latest end per family handles nesting and adjacent intervals without quadratic pair generation.

A single 2016 insurance record with two annual wages of 3,600,000 HUF could represent two separate payments or duplicated reporting. Neither 3,600,000 nor 7,200,000 HUF can be asserted from matching dates alone. An overlapping separately listed award is similarly ambiguous. Never request reconstructed historical payroll from the applicant to make the automatic estimate work.

## Validation and release status

Synthetic regression tests cover same-family equal and unequal records, null vs zero, related category labels, different source references, nested intervals, adjacent periods, bonus-only rows, unchanged source/service evidence, incomplete/manual refusal and automatic comparison withholding. Existing distinct-family concurrent cases must continue to pass. No independent amount comparison or authentic overlapping decision validation is available. Evidence D for the preparation guard, not a verified historical calculation. The synthetic-only release gate is unchanged.

Next research: determine whether the authority's report has a stable, documented, non-identifying relationship linkage or explicit correction/payment provenance. Employer names alone cannot prove relationship identity; dates/amounts cannot establish whether a bonus is additional. Only then consider safe aggregation for unambiguous records; leave pre-1997 main-occupation, capped allocations, special netting and proportional service subject to their own gates.

## Phase 165 — explicit 2002–2003 wage scenario

The default overlap guard and manual transfer/export restrictions remain intact.
For a synthetic developer scenario only, assume distinct-looking ordinary wage
rows are separate additive payments, not corrections. This is not established by
row dates, differing amounts or positive paid pension contributions. Require the
sole issue to be overlapping earnings, fully recognised disjoint employee
insurance, an exact wage interval for every insurance interval, complete union
coverage, all wages inside that union, positive regular wages and pension
contributions, no absences, bonuses, other bases or special regimes. Reject
identical date/amount tuples even if contribution amounts differ. Require both
each row and the combined annual aggregate to be within the existing daily
reference multiplied by the respective calendar days. Neither test establishes
actual historical payment-date or shared-cap allocation. Use standard employee
netting and existing annual cap, count each paid day once, preserve service and
assume no additional proportional-service reduction. See the existing legal
references above (Tny §22, §43, Vhr §16, 2026 award), NET-EARNINGS and
CONCURRENT-CONTRIBUTIONS for the standard deductions and unresolved exemptions.
No new historical rate or statutory rule is asserted. Restrict to calendar
2002–2003 only; other years need separate review. Synthetic tests only; evidence
D for the conditional preparation, U for source identity, actual cap allocation
and independent amount validation. The local probe exposes availability only.

## Phase 169 — combined 2014 EKHO scenario

The Phase 165 capped wage-only scenario is unchanged. For 2014 only,
[EKHO](EKHO.md#phase-169--combined-2014-ekho-and-overlapping-wages)
adds an explicit combined distinct-payment hypothesis for fully recognised
ordinary employment and concurrent EKHO, after the ordinary pension
contribution ceiling ended. Require exact wage anchors for each insurance
interval, complete union coverage, no absences or other income regimes,
and reject duplicate-looking date/amount tuples. Preserve the default
overlap guard and count each day once. No new evidence of payment identity,
independent validation or public release approval.

## Phase 218 — original import, replacement and export provenance

The archived ONYF manuals (see [source catalogue](legal-sources/SOURCES.md#legacy-reporting-manuals)) describe the employer-side software, not the current authority database or the decision PDF's row ordering. The following checkpoints were inspected on 2026-11-29:

- `TBJAR96-felhasznaloi.pdf`, §3.1.2, PDF p. 17: reimport replaces the person's relationship data, first marking old DBF rows deleted, then writing the new records. Repeating an import is intended to give the same logical result as one import, even though deleted physical rows may accumulate. The manual explicitly warns about corrupt DBF/NTX files and recommends backups. This is not evidence that the authority migrated deleted records.
- `NYENYI97-felhasznaloi.pdf`, PDF pp. 9–10, 17, 19–20, 22: an already imported person can be overwritten only before manual modification or export; a changed person is flagged for the next export. Repeating an earlier export reproduces its earlier contents, not subsequent edits. An exported person who is deleted cannot be re-entered until another export. These are local workflow states, not pension earnings classifications.
- `NYENYI98-rekordleiras.pdf` and `NYENYI99-rekordleiras.pdf`, PDF pp. 2, 4–5: the complete person/employer/year record group is required for import, not an additive increment. Record 03 is a person deletion, record 04 identifies the person, and record 06 defines a relationship. Relationship serials (1–999) are assigned by the reporting party and link records inside the import; they do not occur on the original paper form. Record 08 contains insurance time, earnings and contributions. The 1999 specification, p. 3, also requires correction/invalidation in the original database instance.
- `NYENYI05-rekordleiras.pdf`, PDF pp. 2–5: the same full-group replacement model and employer-assigned relationship serials apply. Record 03 must stand alone for the person within the employer's group; deletion of a manually entered, changed or exported person requires confirmation. Record 04 cannot overwrite manually changed/exported data by ordinary reimport; use manual modification or first delete the person before importing a replacement.

These are observed software/version checkpoints, not a continuous legal effective-date audit. They show three distinct operations: replacement of a local person's data, deletion, and repeated delivery of an earlier export. They do not prove that the receiving authority retained, superseded or duplicated any particular submission, nor how the modern extract selects or orders its rows. No mapping from the historical relationship serial to the displayed PDF serial is established. A larger serial, later page, equal serial, different amount or identical amount cannot identify the authoritative version. Do not select first/last, subtract the earlier amount, sum both, or deduplicate by serial. Preserve all extracted source rows and the existing overlap/late-payment blocks; no new rule, rate, source field or release approval. Regression tests verify same-serial records on different pages and reversed serial/page order with differing amounts; no independent award validation. Evidence remains D for the guard and U for correction/payment identity.

## Phase 224 — conditional nested 2019 wages

For income in 2019-01-01–2019-12-31, for the existing 2026 award
preview only, reuse the distinct-payment assumption of Phase 165, but
without the pre-2013 pension contribution ceiling. No new historical rate
or tax formula: see ORD-05/06/12, NET-EARNINGS and the existing old Tbj
§§19,24 evidence in ORDINARY-INSURED-INCOME (including the 2019-07-10
version, and the 2013 ceiling transition). Tny §§22(1)(b),22(6),(10),43(1)
and Vhr §16 (award-date sources above) remain the earnings/divisor/service
references. No new full historical amendment audit is claimed.

Require exactly two fully recognised, adjacent, whole-month employee
insurance periods covering the entire calendar year, each with a unique
exact wage anchor at or above the existing general minimum wage for its
months, and exactly one strictly shorter wage record contained in one
anchor. Retain the positive wage/contribution, no other financial fields,
no absence, special-regime, layout or service issues, sole overlap issue,
complete union coverage and explicit opt-in guards. The minimum-wage
check is a plausibility screen, not proof of monthly wages or amount-service
eligibility. Assume all three rows are distinct eligible regular wages;
use standard annual netting, 365 unique earning days, no cap and no change
to service. Actual payment identity is not established by the anonymised
PDF, which deliberately lacks employer names. Do not infer identity or
correction status from the dates, serials or contributions. The 2002–03
cap guards remain unchanged, and the MÁK prefill guard still applies.

Local validation on the anonymised applicant history: the only remaining
unresolved year (2019) becomes conditionally prepared, and both estimates
are reachable when all existing scenarios are enabled. Automatic status
remains unavailable. No applicant amounts in fixtures; no independent
final pension validation. Evidence D for preparation, U for payment
identity, actual netting/amount-service and independent amount verification.
Release gates unchanged.

## Phase 265 — reusable distinct wage-payment component

For the 2026 award preview, extend the **conditional preparation** to
1997-01-01 through 2026-12-31, strictly before commencement, using the
existing post-1996 ordinary minimum and deduction components and the
1997–2012 daily-cap / 2013–2026 uncapped regimes. No new legal rule is
asserted. The award-date references remain Tny §§22(1)(b),22(6),(10),39,43
and Vhr §§15–16,56; see ORD-05/06/12/27 and the existing historical
source audit. This does not resolve source correction provenance (U).

`distinctOverlappingWages` requires fully recognised disjoint ordinary
insurance envelopes with exactly one matching wage anchor per envelope.
Every wage must be inside the paid union, with positive regular pay and
reported pension contribution, no other financial fields, no special
labels, no absence and no duplicate date/amount tuple. Extra records may
span adjacent anchors but may not create days. The anchors alone must meet
period-specific monetary minimums and the combined split-month screen;
rounded service-day equality is not sufficient. The modern floor screens
remain anchor-specific. Historical individual reporting-window references
and the combined annual cap remain conservative screens, not established
payer-level allocation. The exact record-scoped `distinct-overlapping-wage-payments`
confirmation covers anchors, extra reports and insurance records. The
standalone path also requires historical cap / modern multi-month floor
confirmation where applicable. Each extra monetary cell is accounted once;
reported contributions are corroboration only. No synthetic aggregate source
rows or corrections inferred from row order.

The standalone, EKHO and mandate preparation paths share the component.
Their existing special-income, service and annual ceiling checks still apply;
additional wage money does not increase divisor or service days. Legacy
2002 and 2019 rows/results and the 2014 EKHO results match on the synthetic
fixtures. The 2003 same-window legacy case lacks a unique anchor, and the
unidentified and explicit absence combinations, bonuses, pre-1997 primary
occupation, same-category insurance overlap and EFO/mixed integration remain
outside this new path. Legacy adapters and their existing opt-ins remain.
Tests establish synthetic software behaviour only; evidence remains D/U,
no independent award validation, no release or MÁK export change.

## Phase 267 — distinct wage payments with exact absences

For the same 2026 award preview and 1997–2026 income-year implementation
interval as phase 265, compose the existing ordinary absence relationship
preparation with distinct wage payments. No statutory rate, entitlement
rule, historical effective-date audit or payment-date allocation is added.
The legal references remain Tny §§22,39,43 and Vhr §§15–16,56 (see
ORD-05/06/12/27 and PARTIAL-INSURANCE). This is a conservative conditional
extension (D/U), not independent legal validation.

Each disjoint employee insurance envelope must have one unique exact wage
anchor. Every absence must be explicitly dated, amount-free, owned by
exactly one anchor and reconciled with that relationship's recognised days.
Use the existing leave/sickness classifiers and relationship minimum/floor
checks; count-only absence envelopes are not supported here. The phase 266
unidentified interval hypothesis is available only in 1997–2012, with its
own scope and exact deficit reconciliation. Preserve source classification.
Each anchor's regular pay alone must meet its paid-period monetary minimum;
extra payments cannot remedy an unresolved minimum, floor or service
reduction. Preserve the combined split-month upper-bound screen.

Extra wage envelopes may cover adjacent paid anchors, but must not overlap
any absence date. They supply money only, with no added divisor, cap or
service days. Historical anchor gross must also fit the reduced paid-day
reference; retain the individual extra payment-window and combined annual
ceiling screens. For ordinary wages the cap uses the reconciled divisor
days, excluding both leave and sickness. Recognised service excludes leave
but retains recognised sickness days; do not reduce it again. The mandate
and EKHO callers retain their separate restriction against payment envelopes
covering absences and their existing special insurance/day restrictions.

Require `distinct-wage-exact-absences` over the insurance, wage and absence
refs, in addition to `distinct-overlapping-wage-payments` and the relevant
historical cap, modern floor, unidentified absence and special-family
scopes. Modern ordinary floor scopes now include the owning absence refs.
All cells are accounted once; UI and trace disclose the assumption and
separate leave/sickness counts. No automatic acceptance or release changes.

The 2010 mandate and 2011–2013 EKHO legacy fixtures still require their
old alternatives: bonus and special payment overlaps (2010), nonmatching
anchors and overlapping mandates (2011), additional wages/EKHO across
leave plus an inconsistent second recognised-day deficit (2012), and
same-window anchors with full recognised service despite leave (2013).
Do not treat their annual numeric results as proof of the additional
payment or absence hypotheses. All legacy adapters remain. New synthetic
comparisons to equivalent single-payment reference histories establish
software netting parity, not authentic record identity or award validation.

## Phase 268 — EFO and mixed-regime integration

All five general preparation paths (ordinary, mandate, EKHO, EFO and mixed)
now reuse the phase 265/267 distinct wage component. For EFO the applicable
income interval remains August 2010–2026; for mixed composition 2006–2026
with the existing family-specific effective dates and at least two special
income families. A 2026 award remains required. Extra wage payments contribute
money only; the unique anchors establish minimum, floor and paid-day evidence.
The original wage reports and monetary source references remain intact.

Mixed absence support is intentionally limited to the exact distinct-wage
hypothesis with disjoint insurance intervals and no special payment crossing
any absence date. Subtract the reconciled dates from each owner's earning
intervals in the existing reviewed divisor and from the non-EFO cap union;
leave recognised entitlement service unchanged. Historical unknown absences
remain amount-free, exactly dated, and separately scoped. EFO standalone
retains its existing disjoint insurance restrictions and rejects any EFO
payment overlapping an ordinary absence. The separate modern floor scopes
include the matching anchor and absence records where applicable.

Tests compare aggregate reference histories and check independently invented
historical/modern years, reduced-cap boundaries, missing scopes, malformed
records, low anchors, exact and unidentified absence treatment, independent
source accounting, mixed overlap without absence, UI, coverage audit and
blocked official export. These are software checks, not independent legal
validation. Same-window anchors, additional payments spanning absences,
concurrent insurance with absences, unresolved recognition and the original
legacy-specific conflicts remain open. No D/U evidence promotion or release
change; no new legal sources needed for this composition-only extension.

## Phase 269 — same-window distinct wage groups

For the 2026 award preview and the existing 1997–2026 distinct-wage
implementation interval, allow multiple different regular-pay records
with exactly the same start/end as one uniquely matched ordinary insurance
relationship. The whole wage-group year must be absence-free when any
relationship has multiple exact matches. All individual phase 265 record,
positive contribution, duplicate date/amount, unique source, disjoint
ordinary insurance and coverage guards remain. No proof of payment identity
or employer identity is inferred from amounts or date equality. Require a
separate `distinct-wage-same-window` confirmation over each affected
insurance record and all its exact-window wage records (in addition to
`distinct-overlapping-wage-payments` and the existing family/cap/floor
scopes). No year-only acceptance activates the composed path.

The matched group's monetary cells are accounted for individually. Use the
sum of its regular pay for the existing paid-period minimum and floor
screen and historical reduced-window reference, with the shared annual
ceiling still checked by the annual caller. The first row supplies only the
identical date envelope, not a designated primary payment. No artificial
aggregate source record, inferred payment date or extra divisor, ceiling or
service day. Narrower extra payments cannot remedy an insufficient group
minimum. Multi-month modern floor scopes include every group member; the
same relationship's paid-day evidence is passed once to the reviewed
divisor. Exact monetary minimums, not rounded proportional days, govern
acceptance. Same-window records with equal regular pay remain unresolved
regardless of contribution differences. Multiple exact-window matches with
any absence in the year, bonus records, unclear ownership, incomplete
recognition and duplicate/correction ambiguity remain unsupported.

All five general paths consume the same prepared relationship component.
Synthetic 2003 legacy parity covers annual rows, simplified and detailed
calculations; separate constructed reference histories cover each family
in historical, uncapped and modern years. The 2013 EKHO legacy case still
has absence and recognition conflicts. Existing references (Tny §§22,39,43;
Vhr §§15–16,56, ORD-05/06/12/27) remain unchanged; no new legal formula,
rate, effective date or evidence promotion (D/U). Authentic source identity
and statutory netting remain unresolved. No adapter removal, release or
MÁK export change.

## Phase 270 — additional wage reporting envelopes spanning absences

For the 2026 award preview and the existing 1997–2026 distinct-wage
implementation interval, extend the phase 267 exact absence hypothesis to
an additional regular-pay record whose reporting window intersects a
reconciled absence. The record must be wholly contained in exactly one
matched ordinary insurance relationship and its envelope must contain at
least one paid day after subtracting the intersections with the exact,
non-overlapping absence intervals. In capped years the additional regular
amount must not exceed the daily reference times those remaining window
days. This is a conservative preparation screen, not proof of payroll
settlement or an allocation of earnings to those days. The shared reduced
annual ceiling and anchor minimum/floor checks remain mandatory. No money
is split, no payment date is inferred and no absence day is restored to the
divisor or cap; the authority's recognised service is unchanged.

Require `distinct-wage-absence-envelope` over the wage/insurance/absence
source references in addition to the distinct-payment, exact-absence and
applicable family, cap, floor and unidentified-absence scopes. Disclose the
hypothesis and affected payment count in the offer and calculation trace.
The ordinary, mandate, EKHO, EFO and mixed paths consume the same component.
For mandates permit the otherwise unmatched-absence diagnostic only under
the existing unidentified-absence hypothesis or a successfully reconciled
wage group. An absence spanning multiple owners, an extra covering only
absence dates, same-window groups with absences, special-family payments
spanning absences, ambiguous corrections, unresolved recognition, bonuses
and unsupported exemptions remain blocked in the new path. No new legal
interpretation of simultaneous earning days or payment dates.

Evidence: existing Tny §§22,39,43 and Vhr §§15–16,56 research (ORD-05/06/12/27)
and phase 218 NYENYI manual observations. The latter establish neither actual
payment dates nor additive authority extract provenance. The reporting-window
hypothesis remains D/U, not a verified historical rule; no new effective-date
claim. Synthetic tests compare all five families' annual rows and pension
results with separate equivalent-money, equivalent-day references; check
historical reduced-window cap boundaries, multiple absence intersections,
source scope, missing acceptance, UI, coverage and blocked official export.
No independent award validation, adapter retirement or release promotion.

## Phase 271 — retire wage-only legacy adapter

For the 2026 preview, the conditional 1997–2026 composed wage-payment
component replaces the old 2002/03/2019 adapter. Its exact record-scoped
acceptance, minimum-wage, matched-window and shared historical cap screens
remain unchanged. The old fallback could accept below-minimum historical
anchors or groups and some groups exceeding the conservative combined
window screen, despite passing individual and annual ceilings. Those
cases are now unresolved, pending more reliable evidence; no new statutory
cap or service interpretation is claimed. Duplicate source references and
negative workday counts must remain rejected. See the matrix and checkpoints
in [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md#phase-271--legacy-overlapping-wages-retired).
ORD-27 remains D/U, and public release and official export remain blocked.

## Phase 276 — same-window groups with exact absences

The phase 269 group may now include independently reconciled exact absences
within its single ordinary insurance owner (1997–2026, 2026 preview).
Account each absence's monetary cells once with the whole wage group. The
combined exact-window pay must reach the paid-period minimum independently
of narrower extra payments, and the historical group and annual cap screens
use reduced paid days. No restoration of leave/sickness days or double
service deduction. The same-window scope includes absence refs; require
both distinct-payment and exact-absence scopes and all other applicable
scopes. Unidentified absence remains 1997–2012 only. The phase 267/270
restrictions on date ownership, exact reconciliation, nonmonetary absences
and narrower envelopes remain in force. Original payment versus correction
identity is still unresolved (ORD-27 D/U). Synthetic equivalence tests across
all five preparation families, monetary threshold and ceiling boundaries,
missing scopes, reversed source ordering, UI disclosure and legacy 2013
recognition conflict are software checks, not independent legal validation.
