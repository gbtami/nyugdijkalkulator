# EKHO pension earnings — phase 80 (ORD-25)

Research date: 2026-11-26. Scope: historical income for the 2026 award
preview. Diagnostic only; no automatic special-regime preparation.

## Statutory gross pension earnings

- [2005 CXX, original act, §§3–4, 7, 9, 13–14](https://njt.jog.gov.hu/jogszabaly/2005-120-00-00.0): the regime commenced on 2006-01-01. It is a taxation regime, not an employment relationship; the original act inserted the 50% rule into Tny §22(1)(g).
- [Tny, 2026-09-27 consolidated text, §22(1)(g), (6)–(7), (10)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103): qualifying remuneration subject to individual 15% EKHO contributes 50% of its base in 2006–07, and 61% from 2008-01-01. The amendment history identifies 2007 CXXVI §419(2). The January and July 2026 versions also contain this rule.
- These percentages define gross pension earnings, not a deduction rate, a service-time ratio or the final net amount. Do not equate actual EKHO deductions with the statutory pension netting under Tny §22(6). The historically applicable pension-specific deduction sequence, lower EKHO rates, private pension fund distinctions, ceilings, payment-year assignment and service-time interaction require further audit.

## Source-field evidence and its limits

The archived [NAV 0808 instructions](https://nav.gov.hu/pfile/file?path=%2Fnyomtatvanyok%2Fletoltesek%2Fnyomtatvanykitolto_programok%2Farchiv_programok%2Fnyomtatvanykitolto_2008%2F0808%2F0808), form 0808-12, printed pp. 107–109 (page images checked), distinguish the original base (line 610), lower-rate remuneration (line 614), and the individual EKHO and contribution components (lines 615–621). This is evidence of separate historical payroll reporting, not evidence that the exported MÁK decision's generic contribution-base field has the same meaning.

For synthetic qualifying 2008 remuneration of HUF 1,000,000, the statutory gross pension earnings amount is HUF 610,000. If the decision already reports that amount, reducing it again would produce HUF 372,100 incorrectly. An ordinary or combined base may also appear; do not identify the field from a numerical ratio, generic contractual label or concurrent insurance. Actual contribution amounts alone do not prove which transformation the authority performed. No authentic EKHO record or independent official numerical checkpoint was available.

## Preparation boundary

The geometry adapter recognises an explicit `EKHO` token or full `egyszerűsített közteherviselési hozzájárulás` phrase in a role label in either table as a coarse `ekho` blocking hint (existing positive benefit evidence retains precedence as a category, but the separate EKHO signal is also retained). These are invented lexical test examples, not verified authentic decision labels. Neither a generic mandate nor a broad contractual label implies EKHO. The original amount fields remain unchanged; raw identity and role text are not retained.

Any affected year receives `ekho-unresolved`. No complete or partial ordinary candidate, ordinary or divisor draft, automatic simplified preparation or incomplete/manual PDF prefill is produced for it. No change to calculation rates, pension formula or manual independently supplied annual inputs. The guard cannot identify an EKHO payment that the source does not explicitly identify; it is not legal validation of other rows.

Evidence D for the statutory gross rule and conservative diagnostic; U for the PDF field mapping and automatic pension-specific calculation. Synthetic tests only. Before enabling automatic preparation, obtain authoritative field definitions or a privately verified authentic comparison against separately known original remuneration and official pension earnings, establish how mixed and lower-rate amounts are represented, audit the applicable netting and service rules, and obtain independent validation. No real-user release approval.
