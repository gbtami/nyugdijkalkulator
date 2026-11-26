# Favourable benefit comparison — experimental

Tny §22(2) makes specified benefits and, for the categories specified in point (h), earnings from insured work during their payment conditional on favourable treatment. The 2026-09-27 version of Tny was inspected on 2026-11-25. Vhr §§14–16 govern contribution/tax treatment and the divisor. This is not a rule permitting arbitrary low-earning years to be deleted. Recognition of service time is separate from selection of earnings for the pension average.

## Implemented boundary

`compareFavourable` compares inclusion and exclusion of **one independently reviewed legal group**. Unaffected years use the ordinary engine. Affected years must be supplied as two complete annual net alternatives after statutory contribution deductions and notional tax, before valorisation; `null` in the excluded alternative means confirmed absence of eligible earnings and divisor days. This is not the net cash actually received. The caller must establish the permitted grouping, included/excluded records, concurrent earnings, divisor and cap days and annual netting before confirming the alternatives. The engine cannot validate that legal classification from numerical inputs alone. In both branches it uses the same recognised service time, applies the year-specific valorisation, then recomputes the average, degression, service multiplier, pension minimum, delay increment and rounding. It selects on the final rounded monthly amount and reports ties.

Unchanged ordinary years must alone satisfy the coverage threshold. This deliberately conservative restriction means that supplementation and some cases where both full alternatives would meet the threshold are not supported yet. Duplicate years, overlap between ordinary and affected years, invalid amounts/days and unconfirmed inputs fail closed. No independent subset optimisation is attempted.

`isolatedBenefitYear` delegates benefit-specific annual netting to `netIsolatedBenefit`. The independently confirmed isolated GYES/GYET and ordinary jobseeker allowance cases are supported for 2013–2026, and GYED for 2013–2024. The original `isolatedGyesYear` remains a compatibility adapter. See [BENEFIT-NETTING.md](BENEFIT-NETTING.md) for dated sources, calculation details, and earlier historical research gaps. Mixed years remain unsupported; see the later narrow automatic GYES scenario below.

The fixed Hungarian demonstration uses entirely invented figures, never the form or PDF. Expected inclusion: 224,130 HUF/month; exclusion: 239,640 HUF/month; difference: 15,510 HUF/month. These are engine outputs, not an official comparison case.

## PDF review

Coarse conditional-benefit hints are now considered in both insurance and earnings tables. Source references identify the table, page and serial. A conditional benefit hint blocks ordinary annual proposals even when only insurance evidence was recognised. Dates overlapping employee earnings are flagged separately for review of Tny §22(2)(h). A date overlap alone is not proof of concurrent benefit payment or legal grouping. Missing, fragmented and unknown labels remain unresolved. No PDF record is automatically converted to a confirmed benefit alternative.

## Next gates

- Verify statutory grouping and concurrency treatment (including which categories fall under point (h)) and historical benefit-specific contribution and tax rules, using effective-date primary sources and independent examples.
- Reconstruct complete employment and benefit labels across page breaks, associate actual payment periods, and build both whole-year alternatives without double counting income or days.
- Address the half-coverage threshold and supplementation independently for both alternatives.
- Extend automatic scenarios only where the PDF supplies adequate evidence or a documented defensible assumption is available. Do not require historical reconstruction from applicants, prefill unresolved years or claim real-record readiness.

## Evidence status

The [2026 NyugdíjGuru explanation](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/mindent-a-nyugdijszamitasrol-2026-ban) describes a double calculation, supporting the existing reviewed inclusion/exclusion model. It is professional commentary, not official validation of grouping or netting. See FAV-01/FAV-02 in [LEGAL-EVIDENCE.md](LEGAL-EVIDENCE.md). No change to the algorithm or release restrictions follows from this secondary evidence.

## Automatic isolated GYES scenario (2026-11-26)

For the 2026 award preview only, a narrowly supported 2021–2025 calendar-year
GYES record can now be prepared automatically. The 2026-09-27 Tny §22(2)(b,h)
text was rechecked on 2026-11-26 at https://net.jogtar.hu/jogszabaly?docid=99700081.TV .
Tny §38(1)(c) concerns recognised benefit service separately. The official
MÁK [earnings entry guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-a-kereseti-adatok-rogzitesehez),
p. 2, expressly tells calculator users not to enter pension-contributory
benefits including GYES. Its [divisor guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=%2Fnyugdij%2Fjogszabalyi-hivatkozasok%2Futmutato-az-osztonapok-kiszamitasahoz-es-rogzitesehez),
p. 1, prescribes zero divisor days for a full GYES year. Both pages were
inspected on 2026-11-26. The [MÁK pension methodology](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
separately explains conditional inclusion. These sources establish the
baseline exclusion and the need for the detailed comparison, not authentic
PDF field semantics or independent numeric validation.

`benefit-baseline.ts` requires exactly one earnings row and one fully
recognised service row for the full calendar year, both with the exact GYES
hint, no other amounts except a positive reported contribution base (and
possibly reported paid pension contribution), no absence or overlap, and
no unresolved structural/coverage issue. The simplified preparation omits
both amount and divisor days with status `gyes-baseline`, not a missing or
zero source record. Service remains the authority's recognised total. Common
ordinary earnings alone must meet the existing half-coverage threshold.

`compareAssumedGyes` and `netAssumedGyes` share the existing comparison and
netting internals without creating an `alternativesConfirmed` or
`isolatedConfirmed` flag. The included scenario assumes that the reported
base is the full gross benefit, payment and calendar year coincide, there
is no special contribution exemption, the standard 10% pension deduction
and exempt tax treatment apply (see BENEFIT-NETTING, new Tbj §25(2), §37(1)
and Szja Annex 1 point 1.7), and all 365/366 days are eligible in that
branch. No actual contribution amount is used as a notional deduction.
The excluded scenario omits the benefit and its days. Both branches retain
service and any supported ordinary detailed refinements. Select by rounded
monthly pension, display both amounts and divisor counts, and display the
excluded branch on a tie. Multiple supported isolated GYES years retain
the simplified result but do not produce a detailed result yet. Do not
optimise arbitrary subsets or infer mixed-year or concurrent benefit
payment. Unknown classifications and missing/ambiguous amounts remain blocked.

The automatic window is a conservative implementation boundary, not a
new historical legal effective date. Earlier/later payment years, partial
benefit years, GYET/GYED/unemployment, concurrent income, benefit-specific
service adjustments, alternative-dependent coverage and supplementation,
multiple-group selection and independent legal/official example validation
remain open. No manual historical questionnaire, no production release.

Synthetic integration: replace 2024 salary in the standard 2006–2025
career with full-year GYES base 342,000 HUF; recognised service 7,305 days.
Simplified/excluded 281,700 HUF (6,939 divisor days); included 270,280 HUF
(7,305 divisor days), with 307,800 HUF pre-valorisation net. Both numbers
are local engine outputs, not MÁK oracle observations. Tests cover an
inclusion-favourable fictional case, a combined mandate refinement,
unsupported inputs and multiple benefits preserving only the baseline.

```sh
uv run --with reportlab python scripts/make-synthetic-pdf.py --gyes-career /tmp/synthetic-pension-gyes-career.pdf
npm run build
node scripts/test-gyes-career-pdf.mjs /tmp/synthetic-pension-gyes-career.pdf
```
