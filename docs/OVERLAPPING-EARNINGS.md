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
