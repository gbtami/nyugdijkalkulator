# Legal evidence register and change-control policy

Baseline: 2026-11-25. This is an index of evidence for the current development preview, not a new legal opinion or a complete effective-date audit. Detailed source links and exact conditions live in the referenced documents. A supported prototype is not a production-approved rule.

## Two legislative timelines

For a calculation, establish the applicable pension commencement-date rule set first (including transition clauses). Then, where that set refers to historical law, resolve the actual income/payment dates and the applicable historical regime. Keep these axes independent. Tax annualisation and notional tax deductions are part of the award methodology; historical tax brackets and classification are historical inputs. Do not substitute actual withholding for notional tax or assume an income category has the same treatment in successive years.

For legislation cited from a consolidated website, record its effective version, not merely the date it was read. A mutable current-law URL alone is insufficient evidence of historical applicability. For a promulgated act, inspect commencement, amendments, repeal and transitional provisions. When the exact effective range is not established, explicitly mark it unknown rather than inventing an interval.

## Evidence levels

| Level | Meaning |
|---|---|
| Verified (V) | Applicable primary rule established for the stated narrow scope and an independent official worked example or reference observation validates the relevant calculation. State exactly which outputs were checked; an end-to-end match does not prove all intermediate steps. |
| Documented (D) | Relevant primary provisions identified, but effective-date audit, interpretation, independent calculation evidence or some combination of these is incomplete. Experimental implementation may exist only with explicit boundaries and release gates. |
| Unresolved (U) | A material rule, effective interval, classification, interpretation or source is missing or conflicting. No automatic assumption or silent fallback. |

These levels describe evidence, not implementation status. Local regression tests verify software behaviour, not the correctness of the legal interpretation. An isolated contribution rule can have stronger evidence than complete annual benefit netting. A user-reported official result tied to synthetic inputs is useful reference evidence but is not an independently inspected form submission. Preserve that distinction.

## Initial evidence register

The following entries summarise existing research and tests, without upgrading unreviewed historical coverage. The exact supported ranges and conditions in the linked documents and code remain controlling.

| ID | Scope / evidence | Level | Implementation and limitations |
|---|---|---|---|
| ORD-01 | 2026 ordinary calculation, three published MÁK examples 8A–C; 25 matching live synthetic cases | V, tested scenarios only | `pension.ts`, `net-earnings.ts`; `tests/pension.test.mjs`, `tests/oracle.test.mjs`; 8A final amount matches but intermediate total differs by 8 HUF. See [PENSION-ENGINE](PENSION-ENGINE.md), [ORACLE-TESTING](ORACLE-TESTING.md). Full date-version and table audit still open. |
| ORD-02 | 1992–93 historical monthly/daily ceiling transitions | D | `early-ceilings.ts`; published fixtures use confirmed eligible gross, and the live split-1992 probe is below cap. Phase 47 adds a documented MÁK-guide aggregate ceiling scenario to automatic simplified PDF preparation only; no verified monthly allocation or new independent match. Partial capped months and mixed above-cap allocations remain unresolved. See [ESTIMATION-MODES](ESTIMATION-MODES.md), [NET-EARNINGS](NET-EARNINGS.md), [PENSION-ENGINE](PENSION-ENGINE.md) and [UI-PREVIEW](UI-PREVIEW.md). |
| ORD-03 | 2026 minimum pension and low-average exception, Tny §20 and Vhr §11 | D | Local statutory tests; two live official form differences consistent with omission of these adjustments, not independent validation of the statutory amounts. See [LEGAL](LEGAL.md), [ORACLE-TESTING](ORACLE-TESTING.md). |
| ORD-04 | 2001 intermediate rounding, additional award-date versions, delayed increase rounding and incomplete supplementation/cap paths | U for open details | Preserve existing tests and explicitly block unsupported inputs. See [NET-EARNINGS](NET-EARNINGS.md), [PENSION-ENGINE](PENSION-ENGINE.md), [ROADMAP](ROADMAP.md). |
| BEN-01 | Selected historical contribution-only cases: 1992-03-01 onward in 1992; amended GYES regime 1996-04-15–1997; specified categories 1998–2000 | D | `historical-benefit-contributions.ts`; local tests, category/date confirmation required. This does not establish full netting. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md). |
| BEN-02 | Isolated GYES/GYET/jobseeker allowance 2013–2026 and GYED 2013–2024 | D | `benefit-netting.ts`; local synthetic tests, historical year-by-year audit and independent examples outstanding. See [BENEFIT-NETTING](BENEFIT-NETTING.md). |
| BEN-03 | 1991 unemployment contribution and January–February 1992 bridge | U for complete applicable interval | 5% provision and transition documented; intervening amendments and March 1991 not established. No extension of executable rate table. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md). |
| BEN-04 | Historical GYES/GYET special tax reduction and 1991 unemployment tax classification; 2025+ GYED notional tax | U | Complete netting blocked in unresolved periods. Distinguish actual tax law from Vhr §15 treatment. See [BENEFIT-NETTING](BENEFIT-NETTING.md), [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md). |
| FAV-01 | Tny §22(2), including (h) concurrent earnings for categories (a)–(f) | D | `favourable.ts` compares one independently reviewed group with two complete annual alternatives. No official worked example yet. See [FAVOURABLE](FAVOURABLE.md). |
| FAV-02 | Legally permitted grouping of multiple benefit periods, mixed-year tax and divisor treatment, coverage/supplementation per alternative | U | Phase 57: 2026-09-27 Tny, 2026-07-01 Vhr, 1998 LXXVII §§3,20 and MÁK guidance rechecked; collective comparison is supported by professional commentary but exact legal grouping is unresolved. No automatic multi-year grouping or subset optimisation; synthetic discriminating test only. See [FAVOURABLE](FAVOURABLE.md). |
| FAV-03 | MÁK simplified earnings/divisor guides pp. 2/1; Tny §22(2)(b,h), §38(1)(c); 2026 award with isolated 2021–2025 GYES | D | Guide directly supports baseline exclusion. Detailed hypothetical full-year inclusion reuses BEN-02; precise category/base/day evidence required, no independent numeric or authentic-field validation. See [FAVOURABLE](FAVOURABLE.md). |
| FAV-04 | MÁK earnings/divisor guides pp. 2/1; Tny §22(2)(a,b,h); Flt §27(3); 2026 award, isolated GYET and ordinary jobseeker allowance 2021–25, GYED 2021–24 | D | Same BEN-02 rate/tax evidence; MÁK guide page images rechecked 2026-11-26. Exact category/base/date pair, full-year childcare or one 1–90-day ordinary jobseeker record; no mixed years, no independently reviewed flags. `benefit-baseline.ts`, `netAssumedBenefit`, synthetic PDF/unit tests. See [FAVOURABLE](FAVOURABLE.md), phase 55; no independent authority or authentic-field validation. |
| FAV-05 | MÁK earnings/divisor guides pp. 2/1; Vhr §§14(6), 15(1–3,6), 16(1); 2026 award with sequential wages and one 2021–25 benefit (GYED through 2024) | D | Same BEN-02/FAV-04 rates. Explicit hypothetical combined annual taxable netting and exempt-benefit addition, exact disjoint date pairs, full baseline coverage, no tax allocation or overlapping benefits. Guide images rechecked 2026-11-26; synthetic tests only, independent legal interpretation/authority and authentic-field validation outstanding. See FAVOURABLE phase 56. |
| ORD-05 | Ordinary insured nonemployee relationships; reviewed 1995/96, 1997–2004 standard entrepreneur/insured mandate, selected 2005–09, 2010–19 standard entrepreneur/insured mandate and 2020 H2–2026 standard regimes | D | `ordinary-insured-contributions.ts`, `net-earnings.ts`; dated sources and synthetic integration tests in [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md). Reviewed form, multiple distinct independently reviewed annual income components, unconfirmed PDF base draft and explicitly reviewed JENYI salary draft available; phase 50 adds a narrow standard-rate 2021–26 reported-base simplified scenario (ORD-09); full amendment audit and independent authority result still pending. |
| ORD-06 | Vhr §16(1)–(4), post-1996 concurrent ordinary insured earning days, 2026 award preview | D | Reviewed interval counting and conservative, unconfirmed day-only PDF drafts; no automatic relationship identity, benefit handling, ceiling allocation or contribution exemptions. See [DIVISOR-DAYS](DIVISOR-DAYS.md). |
| ORD-07 | Historical concurrent 36-hour contribution exemptions, separate entrepreneur levy and base rules | D payroll sources; U pension application | [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md); January–August 2006 gap and 2012 transition documented; no executable deduction change or independent pension example. |
| ORD-08 | 1994–2012 daily ceiling aggregate for ordinary employee PDF baseline, 2026 commencement | D | Existing daily values checked against MÁK earnings guide pp. 1–2; 1993 VIII §29, 1996 LXXXVII §12, 1997 LXXX §24 support annual daily-ceiling framework; narrow paid-days assumption, not general ceiling-day or mixed-income allocation. Local synthetic tests only; full amendment audit and independent above-cap checks pending. See [ESTIMATION-MODES](ESTIMATION-MODES.md). |
| ORD-09 | Automatic simplified reported nonemployee base, 2021–2026, 2026 commencement | D | Tny §22(1)(b–c), Tbj 2019 CXXII §§23,25, Vhr §16 and MÁK annex 2 (visually verified); standard common-rate assumption for unmixed insured company-member and mandate records, not verified taxable eligibility. `reported-base-baseline.ts`, synthetic tests, [ESTIMATION-MODES](ESTIMATION-MODES.md). No independent authority result. |
| ORD-10 | Automatic simplified reported nonemployee base, 2013–2019, 2026 commencement | D | ORD-05 historical standard regimes, MÁK earnings entry guide pp. 1–2 and annex 2 p. 1 (images rechecked); uncapped record-only assumption, simplified 18.5% with trace of distinct 17% standard mandate rate. `reported-base-baseline.ts`, synthetic tests, [ESTIMATION-MODES](ESTIMATION-MODES.md). No independent authority result or confirmed detailed regime. |
| ORD-11 | First assumed detailed mandate refinement, 2013–2019, 2026 commencement | D | Same ORD-05/ORD-10 sources; Tbj 25/A(a), 5(1)(g), 19; Tny 22(6)(a). No new rate. `assumedMandateBase` is a subset of annual regular gross, not reviewed income. Explicit standard-regime and payment-year assumption; no official detailed comparison. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 52. |
| ORD-12 | Uncapped concurrent ordinary PDF preparation, 2013–19 and 2021–26, 2026 commencement | D | ORD-06, ORD-09–11; Tny §43(1), 2026-07-01 version checked 2026-11-26, supports counting each service period once. Reconcile fully recognised calendar union to statement, verify all overlapping years; use conservative Vhr §16(3) divisor draft and sum regular wages and eligible assumed reported bases. No new rates or confirmed regime; explicit assumptions and exclusions in [ESTIMATION-MODES](ESTIMATION-MODES.md). Unit and synthetic PDF tests only; independent authority and field validation outstanding. |
| ORD-13 | 2020 sequential reported nonemployee bases and assumed H1 mandate refinement, 2026 commencement | D | 1997 LXXX §§18,19,25/A, 2019 CXXII §§24–25,97,99–100, MÁK annex 2, 61/2020 and 2020 LVIII relief caveat. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 58. Baseline 18.5%, explicit old-law subset assumption 17%; crossing records keep baseline, no inferred payment dates or verified regime. Unit and synthetic PDF tests only; independent pension validation outstanding. |
| ORD-14 | Simplified reported nonemployee bases, 1997–2012, 2026 commencement | D | ORD-05, MÁK earnings guide pp. 1–2 and annex 1 (page images rechecked), Tny §22, historical daily ceiling provisions; generic exported field not proven capped. Accept unchanged under explicit eligible-base/paid-day assumptions if aggregate within ceiling; no inferred detailed rates or actual contribution reconstruction. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 59. Unit and synthetic PDF tests only. |
| ORD-15 | Shared ceiling check for concurrent ordinary income, 1997–2012, 2026 commencement | D | 1996 LXXXVII §12, 1997 LXXX §§24,31 historical versions, ORD-06/08/12/14. Fully paid uniquely matched periods; combined reported amounts must fit single daily limit times unique insured days. No allocation, clipping or detailed historical exemptions. See [ESTIMATION-MODES](ESTIMATION-MODES.md), phase 60; synthetic tests only, independent legal/field validation outstanding. |
| ORD-16 | Explicit 1996 JEL primary company-member base; 2026 commencement | D | Tny §22(1)(a), Vhr §14(2), 48/1992 Korm. §62 and 39/1993 annexes; ORD-05 standard 1996 rate and existing daily ceiling. Narrow matched nonoverlapping reported-base assumption only, no primary selection from competing occupations. See [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md); original 1990 text not verified as 1996 consolidation, synthetic tests only. |
| FUT-01 | 2027 award rules and coefficients | U | Parliamentary adoption/draft recorded, final promulgation and implementing rules not verified in this baseline; no 2027 engine enabled. See [2027-CHANGES](2027-CHANGES.md). |

## Rule change record (required for new or changed rules)

Use this checklist in a detailed research document or register entry. Mark unknown items explicitly.

```text
Rule ID / scope:
Award-date applicability and transition provisions:
Historical income/payment date range (inclusive/exclusive stated):
Benefit or employment category; special regimes/exclusions:
Primary source, section/annex, effective version and retrieval date:
Amending/repealing acts and transition checks:
Formula, units, rounding, and treatment of missing data:
Implementation module and exact boundary conditions:
Independent evidence (source, inputs, date, outputs compared, differences):
Local regression tests (before/on/after transition, unsupported cases):
Evidence level and unresolved questions:
Release implications:
```

For annual data packs also record the source edition, table/row and file checksum where available. Retain synthetic input and observed result as separate records. Never commit a real person's pension records or a link to such records. External sources are development references only, never fetched by the application.

## Release review

Review all documented and unresolved rules that can affect a supported result; restrict unsupported inputs rather than relaxing the gates. An independent pension-law review, complete privacy/security verification and browser checks remain mandatory under ROADMAP. Neither a V label nor successful automated tests alone authorises a public release.
