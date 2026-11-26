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

`tests/pdf-simplified-estimate.test.mjs` verifies exact and above-cap,
missing/ambiguous/mixed/overlapping rows and 1995 rejection. The invented
`--primary-jel` fixture adds a 1996 JEL base of 915,000 HUF to the ordinary
2006–2025 career. `scripts/test-primary-jel-pdf.mjs` checks PDF.js extraction,
7,671 recognised/divisor days, 288,010 HUF simplified result and no detailed
refinement, cross-checked against independently assembled engine inputs.
No independent authority calculation, authentic export field validation or
full historical amendment-chain audit. All synthetic-only release gates
remain unchanged.
