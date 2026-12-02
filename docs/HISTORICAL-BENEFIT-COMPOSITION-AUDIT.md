# Disjoint historical unemployment and wages — Phase 347

Scope: diagnostic investigation of disjoint ordinary employment and unemployment
benefit periods in 1994–1997 (a research window within the existing daily-cap
implementation, not a statutory effective interval). No newly prepared years,
netting rates, benefit mappings or calculation eligibility changes. All test
records are independently invented.

## Legal and evidence boundary

The controlling 2026 award provisions are [Tny §22(2)(a), (h)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV)
and [Vhr §16(1), (3)](https://net.jogtar.hu/jogszabaly?docid=99700168.KOR)
(consulted 2026-12-02). The former provides favourable treatment for specified
benefits and earnings during their receipt; it does not identify an unknown
registry label as a particular benefit. The latter ties the divisor to counted
income days, with additional restrictions for concurrent insurance. Disjoint
ordinary wages must not be discarded merely because a different part of the
year contains a benefit. The legal eligibility of a broad historical benefit
label, the actual benefit contribution/tax regime, and the complete favourable
comparison remain unresolved. See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md).
No new historical rate or verified effective interval is asserted.

`benefitBaseline` currently has narrow modern and historical GYES paths;
`historicalBenefitOnly` does not accept ordinary wages. Extending either by
changing its date range alone would fail to account for ordinary bonuses,
multiple disjoint employment records and unidentified benefit labels.

## Opt-in amount-free checks

`--residual-blockers` adds `historicalBenefitChecks` where the annual sources
contain a historical unemployment insurance label and ordinary or mixed-insured
earnings in the diagnostic window. It does not modify `--coverage-audit` or
`--blocked-years`, select a proposal or issue consent. The screen checks valid
references, complete reviewed year, source dates, full recognition, disjoint
insurance/earnings geometry and unsupported evidence. Cross-year insurance
intervals are clipped only for day geometry, never to prorate money. Every
reported financial row must have a unique compatible owner for `allRowsOwned`.
That flag alone does not establish complete earnings coverage.

- `wageChecks`: one result for each ordinary insurance interval, requiring a
  single exact wage interval within the year. Ordinary monetary accounting
  preserves the regular and bonus distinction, including reported contributions
  as corroboration, and checks the existing daily aggregate ceiling separately
  per owner. No cap clipping or implied payroll reconstruction. JENYI-like
  `mixed-insured` earnings remain `legacy-mapping-required`.
- `benefitChecks`: one result per unemployment insurance interval. Report
  explicit, broad, absent, conflicting or unidentified labels separately,
  financial interval coverage, base-only field shape and positive reported base.
  A missing amount is not a zero payment; even complete date coverage and a
  positive base do not prove the benefit's subtype or a valid included net.

The new projection contains only fixed status strings and booleans, not dates,
amounts, source references, raw labels, or inferred benefit amounts. It remains
a local developer diagnostic, not legal confirmation. An unavailable or absent
screen does not establish that no other component could eventually be supported.

## Next implementation decision

First distinguish a recognizable statutory label from a genuinely broad or
unidentified one. If the printed category is explicit but the parser does not
recognize its wording, audit that normalization independently with synthetic
PDFs. Do not equate any other generic benefit label with unemployment allowance.
Then investigate an exclusion-only scoped component preserving ordinary gross,
bonus, day and ceiling accounting and full service, while clearly deferring
favourable comparison. Missing or unmatched ordinary earnings must remain
blocked. A broad source label would require a separately defensible evidence
rule, not just consent to an unknown classification. A mixed-insured wage needs
its own historical mapping evidence. Do not introduce a fixture-specific rule
based on the year, row count or values in a local document.

No release-gate change; independent legal and award validation remain required.

## Further classification lead

The promulgated [1997 LXXX §5(1)(d), §26(2)](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0)
explicitly groups keresetpótló juttatás, munkanélküli járadék and nyugdíj előtti
munkanélküli segély under the collective unemployment-benefit term; all three
are named by current Tny §22(2)(a). This is a useful group-level classification
lead, potentially sufficient for the exclusion branch without identifying the
individual subtype. However, the Tbj regime begins in 1998, not 1997; it does
not itself establish the meaning of a pre-1998 registry label. The
[1996 LXXXVII §13](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00) amendment to
1975 II §103/C also refers to unemployment allowance and earnings-replacement
support. Verify its effective text, coverage of other historical categories,
and the authority's mapping of JENYI/older reporting into the present label.
This is a research lead only; no new mapping or contribution rate is enabled.
