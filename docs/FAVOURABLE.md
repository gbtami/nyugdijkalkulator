# Favourable benefit comparison — experimental

Tny §22(2) makes specified benefits and, for the categories specified in point (h), earnings from insured work during their payment conditional on favourable treatment. The 2026-09-27 version of Tny was inspected on 2026-11-25. Vhr §§14–16 govern contribution/tax treatment and the divisor. This is not a rule permitting arbitrary low-earning years to be deleted. Recognition of service time is separate from selection of earnings for the pension average.

## Implemented boundary

`compareFavourable` compares inclusion and exclusion of **one independently reviewed legal group**. Unaffected years use the ordinary engine. Affected years must be supplied as two complete annual net alternatives after statutory contribution deductions and notional tax, before valorisation; `null` in the excluded alternative means confirmed absence of eligible earnings and divisor days. This is not the net cash actually received. The caller must establish the permitted grouping, included/excluded records, concurrent earnings, divisor and cap days and annual netting before confirming the alternatives. The engine cannot validate that legal classification from numerical inputs alone. In both branches it uses the same recognised service time, applies the year-specific valorisation, then recomputes the average, degression, service multiplier, pension minimum, delay increment and rounding. It selects on the final rounded monthly amount and reports ties.

Unchanged ordinary years must alone satisfy the coverage threshold. This deliberately conservative restriction means that supplementation and some cases where both full alternatives would meet the threshold are not supported yet. Duplicate years, overlap between ordinary and affected years, invalid amounts/days and unconfirmed inputs fail closed. No independent subset optimisation is attempted.

`isolatedBenefitYear` delegates benefit-specific annual netting to `netIsolatedBenefit`. The independently confirmed isolated GYES/GYET and ordinary jobseeker allowance cases are supported for 2013–2026, and GYED for 2013–2024. The original `isolatedGyesYear` remains a compatibility adapter. See [BENEFIT-NETTING.md](BENEFIT-NETTING.md) for dated sources, calculation details, and earlier historical research gaps. Mixed years and automatic PDF classification remain unsupported.

The fixed Hungarian demonstration uses entirely invented figures, never the form or PDF. Expected inclusion: 224,130 HUF/month; exclusion: 239,640 HUF/month; difference: 15,510 HUF/month. These are engine outputs, not an official comparison case.

## PDF review

Coarse conditional-benefit hints are now considered in both insurance and earnings tables. Source references identify the table, page and serial. A conditional benefit hint blocks ordinary annual proposals even when only insurance evidence was recognised. Dates overlapping employee earnings are flagged separately for review of Tny §22(2)(h). A date overlap alone is not proof of concurrent benefit payment or legal grouping. Missing, fragmented and unknown labels remain unresolved. No PDF record is automatically converted to a confirmed benefit alternative.

## Next gates

- Verify statutory grouping and concurrency treatment (including which categories fall under point (h)) and historical benefit-specific contribution and tax rules, using effective-date primary sources and independent examples.
- Reconstruct complete employment and benefit labels across page breaks, associate actual payment periods, and build both whole-year alternatives without double counting income or days.
- Address the half-coverage threshold and supplementation independently for both alternatives.
- Add an explicit user review workflow, then integrate confirmed annual alternatives with the calculator; do not prefill unresolved years or claim real-record readiness.

## Evidence status

The [2026 NyugdíjGuru explanation](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/mindent-a-nyugdijszamitasrol-2026-ban) describes a double calculation, supporting the existing reviewed inclusion/exclusion model. It is professional commentary, not official validation of grouping or netting. See FAV-01/FAV-02 in [LEGAL-EVIDENCE.md](LEGAL-EVIDENCE.md). No change to the algorithm or release restrictions follows from this secondary evidence.
