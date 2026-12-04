# Favourable benefit comparison — experimental

Tny §22(2) makes specified benefits and, for the categories specified in point (h), earnings from insured work during their payment conditional on favourable treatment. The 2026-09-27 version of Tny was inspected on 2026-11-25. Vhr §§14–16 govern contribution/tax treatment and the divisor. This is not a rule permitting arbitrary low-earning years to be deleted. Recognition of service time is separate from selection of earnings for the pension average.

## Implemented boundary

`compareFavourable` compares inclusion and exclusion of **one independently reviewed legal group**. Unaffected years use the ordinary engine. Affected years must be supplied as two complete annual net alternatives after statutory contribution deductions and notional tax, before valorisation; `null` in the excluded alternative means confirmed absence of eligible earnings and divisor days. This is not the net cash actually received. The caller must establish the permitted grouping, included/excluded records, concurrent earnings, divisor and cap days and annual netting before confirming the alternatives. The engine cannot validate that legal classification from numerical inputs alone. In both branches it uses the same recognised service time, applies the year-specific valorisation, then recomputes the average, degression, service multiplier, pension minimum, delay increment and rounding. It selects on the final rounded monthly amount and reports ties.

Phase 384 validates and nets common rows without a premature pension computation, then checks each complete reviewed alternative against the half-coverage threshold and unscaled recognised service. Supplementation within the alternative comparison remains unsupported. The PDF preparation path still requires the excluded ordinary baseline to meet half coverage; this change does not broaden automatic PDF grouping. Duplicate years, overlap between ordinary and affected years, invalid amounts/days and unconfirmed inputs fail closed. No independent subset optimisation is attempted.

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

## Automatic isolated GYES scenario (phase 54, 2026-11-26; extended below)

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
both amount and divisor days with status `benefit-baseline` (originally `gyes-baseline`), not a missing or
zero source record. Service remains the authority's recognised total. Common
ordinary earnings alone must meet the existing half-coverage threshold.

`compareAssumedBenefit` and `netAssumedBenefit` (originally GYES-specific) share the existing comparison and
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
uv run --group fixtures python scripts/make-synthetic-pdf.py --gyes-career /tmp/synthetic-pension-gyes-career.pdf
npm run build
node scripts/test-gyes-career-pdf.mjs /tmp/synthetic-pension-gyes-career.pdf
```

## Phase 55: isolated GYET, GYED and ordinary jobseeker allowance (2026-11-26)

Rechecked Tny §22(2)(a,b,h) for the 2026 award and the MÁK earnings guide p. 2
and divisor guide p. 1 linked above (both page images inspected). They expressly
include GYET, GYED and unemployment benefits in the simplified omission rule;
the divisor guide excludes unemployment days and days outside insured work.
The [National Employment Service guidance](https://nfsz.munka.hu/cikk/3952/Allaskeresesi_jaradek)
and [Flt §27(3)](https://net.jogtar.hu/jogszabaly?docid=99100004.TV) identify
90 days as the maximum ordinary jobseeker award. This is a conservative limit
for one identified record, not an annual cap on all possible awards. New Tbj
§25(2), §37(1–2), Szja Annex 1 point 1.7 and Szja §3 point 21(b,d) and Vhr
§§14–16 support the existing BEN-02 netting scenarios; no new rates are added.
The underlying dated source audit and independent examples remain outstanding.

| Exact supported category | Automatic calendar/payment-year assumption | Record duration | Pension deduction | Notional PIT |
|---|---|---|---:|---:|
| GYES | 2021–2025 | Full year | 10% | Exempt |
| GYET / gyermeknevelési támogatás | 2021–2025 | Full year | 10% | Exempt |
| GYED / gyermekgondozási díj | 2021–2024 | Full year | 10% | 15% after pension deduction |
| Álláskeresési járadék | 2021–2025 | 1–90 days | 10% | 15% after pension deduction |

All rows retain the phase 54 guards, including exact matching dates and category
hints in both tables, one source pair only, complete document-year coverage,
full recognition for the stated interval, positive reported base and no other
income, benefit or absence record in that calendar year. For jobseeker allowance
the remainder of the year has no reported work or earnings; no additional service
is invented. Exclusion removes the benefit and its eligible days from the average,
not its recognised service. Generic unemployment labels, pre-retirement assistance,
ambiguous continuations, partial childcare years, multiple records in a year and
GYED from 2025 remain blocked in the automatic path. The latter is a deliberate
scope restriction even though baseline omission may be separately supportable;
the notional PIT treatment of the new GYED allowance remains unresolved. More
than one isolated benefit year retains the simplified result but withholds detailed
comparison because legal grouping has not been established. Both branches retain
ordinary detailed refinements and require sufficient common earnings coverage.
The same hypothetical gross/payment-year/no-special-exemption assumptions apply;
actual paid contributions do not determine the notional deductions.

The shared `benefit-baseline` trace contains the category, year, gross and days.
`netAssumedBenefit` and `compareAssumedBenefit` replace the GYES-specific assumed
helpers; independently reviewed APIs remain unchanged. The UI displays the actual
benefit label, netting and both alternatives without requesting missing historical
information. The synthetic-only gate remains unchanged.

Synthetic integration (2026-12-01 commencement, replace the 2024 wage row):

| Fixture | Reported base | Service days | Excluded/included divisor days | Simplified/excluded HUF | Included HUF |
|---|---:|---:|---:|---:|---:|
| GYET | 342,000 | 7,305 | 6,939 / 7,305 | 281,700 | 270,280 |
| GYED | 2,400,000 | 7,305 | 6,939 / 7,305 | 281,700 | 273,225 |
| Jobseeker allowance | 600,000 | 7,029 | 6,939 / 7,029 | 271,070 | 269,000 |

These are local synthetic engine outputs cross-checked with separately assembled
reviewed inputs, not independent authority observations. The jobseeker fixture has
90 recognised days in 2024 and no other recognised period in that year, hence
partial-pension service duration (19 years 94 days) unlike the full-year fixtures.

```sh
for kind in gyet gyed jobseeker; do
  uv run --group fixtures python scripts/make-synthetic-pdf.py --isolated-benefit "$kind" "/tmp/synthetic-pension-$kind-career.pdf"
done
npm run build
node scripts/test-isolated-benefit-pdf.mjs /tmp/synthetic-pension-gyet-career.pdf gyet
node scripts/test-isolated-benefit-pdf.mjs /tmp/synthetic-pension-gyed-career.pdf gyed
node scripts/test-isolated-benefit-pdf.mjs /tmp/synthetic-pension-jobseeker-career.pdf jobseekerAllowance
```

## Phase 56: sequential regular wages and one modern benefit (2026-11-26)

Rechecked the MÁK earnings guide p. 2 and divisor guide p. 1 (page images),
Vhr §§14(6), 15(1–3,6), 16(1) for the 2026 award. The simplified
method omits benefit earnings and nonworking/benefit days while retaining
ordinary paid periods. In the hypothetical included alternative, Vhr 15
annualisation is applied to the combined taxable contribution-reduced
amount, with tax-exempt benefit added after PIT (15(3)(f)). The rate and
category evidence remains BEN-02 / FAV-04; no new rate or effective date.
The treatment of mixed-year tax and benefit classification is a documented
scenario, not an independently verified authority calculation.

Automatic scope: calendar years 2021–2025 (GYED only through 2024),
exactly one benefit pair and one or more ordinary regular-wage pairs.
Each pair must have matching category and dates in the earnings and
insurance tables, all dates within the same fully covered calendar year,
full recognition for the stated period, positive base or regular wages,
no bonuses, unpaid days, special bases or other earnings, and pairwise
disjoint periods. Gaps remain excluded; a single ordinary unemployment
award is limited to 90 days. Partial childcare benefits are allowed only
with matched sequential employment in this extension. Overlapping
employment/benefits, unknown categories, multiple benefit years in the
favourable comparison, special regimes and supplementation remain open.
The ordinary and benefit payment-year assumptions and provisional whole-HUF
rounding remain unchanged. No historical questionnaire.

`benefitBaseline` returns the complete ordinary wage row alongside the
benefit trace. The simplified engine receives just that wage row. The
mixed helper in `benefit-netting.ts` uses the ordinary netting engine for
salary and existing benefit-specific contributions, then recalculates the
included year's taxable annualised income and notional PIT. For an exempt
benefit, only its contribution-reduced amount is added outside PIT. It
reports total annual tax, not an invented allocation of tax to the benefit.
The favourable comparator verifies the wage-only annual row against the
complete common baseline and replaces the annual net/valorised total once
in each alternative. Coverage is tested on the full excluded baseline and
both alternatives; no duplicate wage amount or days, no service change.
Earlier independently reviewed and isolated assumed APIs retain their
calculation behaviour. Other ordinary detailed refinements apply in both
branches. Multiple supported benefit years retain the simplified result
but withhold detailed grouping; invalid mixed detail cannot suppress an
otherwise valid baseline.

Fictional 2024 case: unemployment Jan 1–Mar 30 (90 days), gross 600,000;
regular wages Mar 31–Dec 31 (276 days), gross 2,700,000. Contributions
reduce wages to 2,200,500 and benefit to 540,000; excluded annual tax
330,075 and net 1,870,425; included annual tax 411,075 and net 2,329,425.
Service 7,305 days in both branches. Excluded 7,215 divisor days and
276,175 HUF/month; included 7,305 days and 274,175 HUF/month. Synthetic
outputs, not official oracle observations. Unit tests cover taxable and
exempt categories, favourable inclusion, gaps, ambiguous/overlapping rows,
coverage near the threshold and combination with mandate refinement.

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --mixed-benefit /tmp/synthetic-pension-mixed-benefit-career.pdf
npm run build
node scripts/test-mixed-benefit-pdf.mjs /tmp/synthetic-pension-mixed-benefit-career.pdf
```


## Phase 57: legal grouping research (2026-11-26)

### Evidence for the 2026 award

- [Tny §22(2)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV),
  consolidated version effective 2026-09-27, inspected 2026-11-26.
  Points (a)–(g) identify conditional income types; (h) includes earnings
  from insured work during payment of (a)–(f), not (g). The single
  favourable-treatment condition applies to the list independently of
  payment date. It does not expressly specify an all-career, per-point,
  per-benefit-type or per-period comparison algorithm. The paragraph's
  current structure alone does not establish an entitlement to choose
  arbitrary subsets.
- [Vhr §§14(6), 15, 16(1)](https://net.jogtar.hu/jogszabaly?docid=99700168.kor),
  consolidated version effective 2026-07-01, inspected 2026-11-26: benefits
  must be accounted for as earnings using the applicable annual netting
  rules and the divisor must match included income days. Annual netting
  is not evidence that calendar years are independently selectable groups.
- [1998 LXXVII §3 and §20](https://njt.jog.gov.hu/jogszabaly/1998-77-00-00):
  amendment effective 1999-01-01 for awards after 1998-12-31. The then
  wording explicitly included the combined amount (együttes összegét)
  of listed benefits and insured earnings during their payment in the
  favourable alternative. This is historical evidence for joint treatment,
  particularly of concurrent earnings, not a complete amendment audit
  or proof of the exact 2026 grouping granularity.
- [MÁK pension methodology](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa),
  inspected 2026-11-26, identifies the conditional income categories and
  the favourable condition but does not specify which separate benefit
  periods are grouped. The simplified guides already documented in FAV-03
  and FAV-04 omit these benefits; that baseline cannot validate detailed
  grouping through differential comparison.
- [NyugdíjGuru 2026 methodology](https://www.nyugdijguru.hu/nyugdij/oregsegi-nyugdij/mindent-a-nyugdijszamitasrol-2026-ban)
  describes two whole-pension calculations, with the listed benefits and
  associated wages included and excluded. This supports the collective
  interpretation more strongly than independent subset maximisation, but
  is professional commentary, not an authority ruling. Similar older
  commentary is not independent confirmation of the same interpretation.

The collective all-in/all-out interpretation is the leading research
hypothesis. The exact legally permissible group, including repeated
periods of one type, different types in the same statutory point, and
benefits across statutory points, remains unresolved (FAV-02, U). Neither
an explicit official grouping instruction nor a discriminating official
worked example was found in the sources inspected. Exact historical
intervals for a grouping rule have not been established. No new rule is
being enabled. A future primary-source clarification or official example
must distinguish the candidate interpretations, not merely show that low
benefits are generally excluded.

### Numerical counterexample

A synthetic engine-only scenario fixes recognised service at 7,300 days,
commencement 2026-12-01, full pension, no delay; ordinary regular earnings
of 1,200,000 HUF in each full year 2012–2022, no bonuses or exempt wages.
Two invented isolated benefits: full-year 2023 GYES gross 342,000 HUF
(net 307,800), full-year 2024 GYED gross 4,000,000 HUF (net 3,060,000).
Both are within the existing assumed benefit-netting windows. The engine's
reviewed-group interface is used with synthetic complete annual alternatives;
this is not authentic PDF data, a legally confirmed grouping or an oracle.

| Counterfactual earnings selection | Monthly amount (HUF) |
|---|---:|
| Exclude both | 89,275 |
| Include both | 88,145 |
| Include GYES only | 83,240 |
| Include GYED only | 94,085 |

Both benefits are within point (b). A collective or per-point comparison
selects 89,275; individual selection could yield 94,085 (4,810 more).
The numerical maximum cannot be assumed legally permissible. This also
illustrates why a test with two uniformly low benefits would not settle
grouping. Tests pin all four hypothetical outputs, unchanged service,
and order-independent whole-group evaluation. They do not enable a subset
optimiser or imply that independent selection is prohibited by proven law.

### Implementation decision

Retain the existing single supported automatic benefit comparison and
`compareFavourable` for a caller-established complete reviewed group.
Multiple supported benefit years keep the valid simplified result; the
UI explains the unresolved legal grouping rather than requesting missing
history. No new executable pension rules, grouping defaults, manual
questionnaire or release permissions. Same-year multiple benefits and
concurrent earnings remain separate preparation problems. In future, if
collective grouping is confirmed, build one complete included/excluded
annual alternative per affected year and evaluate all years together;
never add two independently annualised taxes for one calendar year.
Coverage/supplementation must remain valid in both branches. Continue
other supported PDF preparation work while FAV-02 is unresolved.

## Phase 102 — historical GYES exclusion-only scenario

For the 2026 award preview, rechecked [Tny §22(2)(b,h), (10), §38(1)(c)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and MÁK earnings-entry guide p. 2 / divisor guide p. 1 linked above (page images inspected 2026-11-27). These establish conditional inclusion and support the simplified exclusion of GYES money and days without reducing recognised service. This does not establish historical included netting. The existing BEN-01/BEN-04 research remains controlling for that question.

Restrict the new scenario to 1998–2000 calendar years (implementation window only), one exact, fully recognised GYES pair with positive reported base and one or more exact, disjoint ordinary employee salary-only pairs, no other income, no conflicting classifications, and all earlier reconciliation guards. Retain the unchanged wages only if within the existing daily aggregate ceiling (wage days alone); do not infer combined cap allocation. Use existing ordinary netting and the disclosed no-proportional-reduction fallback for mixed benefit years. Keep the entitlement total and amount-service baseline; the wage days alone form the divisor. No isolated historical benefit, missing base, unknown subtype, overlapping records or unverified tax treatment is admitted. Explicit `exclusionOnly` trace and separate `historical-gyes-exclusion` assumption; detailed favourable estimate withheld even if this is the only benefit year. No new rates, parser grammar or engine formulas. Synthetic tests only; authentic field and final amount validation pending. Existing synthetic-only gate unchanged. Evidence FAV-06.

## Phase 103 — historical benefit-only exclusion

For the 2026 award preview, [Tny §22(2)(a,b,h), (10), §38(1)(c,e,f,g)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) (2026-09-27 text) includes unemployment and childcare benefits conditionally, regardless of payment date; the [MÁK divisor guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-az-osztonapok-kiszamitasahoz-es-rogzitesehez), p. 1 (image checked 2026-11-27), explicitly excludes unemployment periods and gives zero divisor days for complete benefit-only years. No contemporary unemployment duration restriction is imported into historical periods. Historical contribution and tax treatment remains unresolved (BEN-01/03/04); no included benefit netting or grouping is enabled.

Recognise exact closed ruled unambiguous labels for `gyermekgondozási segély (GYES)` and historical `munkanélküli járadék` / `munkanélküli járadékban részesülő` (including hyphenated spellings). Keep the latter subtype distinct from modern `jobseekerAllowance`. For 1990–1992 unemployment and 1997–2000 GYES/GYED (implementation windows, not statutory benefit lifetimes), require fully recognised, nonoverlapping insurance with no service or layout issues; clip cross-year service intervals to the year. All earnings rows must be exact supported benefit classifications with no positive ordinary or other income components or conflicting issue. Each earnings row must belong to a single containing insurance interval of the corresponding benefit or employment category; reject overlapping or cross-year earnings rows. Every day of generic employment must be covered by an explicitly dated benefit earnings row; a missing wage record by itself never proves exclusion. Benefit-only recognised intervals may lack earnings rows or amounts; disclose incomplete reported base, never use it as an actual zero payment. Preserve the authority's service, emit no annual earnings row or divisor days, and keep the half-coverage guard. No ordinary wages are discarded. Mixed benefit/ordinary/contractual scenarios still require separate reconciliation; the earlier FAV-06 sequential wage path remains unchanged. Detailed favourable comparison is withheld. No historical rate, eligibility or payment reconstruction. Tests use fictional dates/amounts, including multi-year service, mixed childcare subtypes, missing amounts, exact full-year benefit coverage under employment and negative cases. Authentic post-patch validation and independent numerical validation pending. D status, release gates unchanged (FAV-07).

## Phase 106 — broad historical unemployment-benefit service label

For the 2026 award preview, rechecked [Tny §22(2)(a,h), (10)](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) and the [MÁK divisor guide](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-az-osztonapok-kiszamitasahoz-es-rogzitesehez), p. 1 (page image inspected 2026-11-27). The guide describes unemployment-related benefits in general, not exclusively the specific allowance. [1991 IV original text](https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.0), §§36, 43(3), distinguishes the broader category of unemployment benefits from individual benefits. Earlier historical schemes and their effective-date/amendment chain remain unaudited; the two source labels are not established legal synonyms or evidence of identical contribution/tax rules.

Add the exact closed, ruled, unambiguous source designation `Munkanélküli ellátásban részesülő` as `historicalUnemploymentBenefit`, distinct from `unemploymentAllowance`. In the existing 1990–1992 benefit-only exclusion window, a fully recognised broad-labelled insurance interval may contain a specifically labelled unemployment-allowance earnings row, or may have no reported payment. The broad label is trusted only for service/exclusion preparation, not as evidence of the exact payment subtype. Other earnings categories, generic payment subtype, partial recognition, overlaps, ambiguous labels, and out-of-window years remain blocked. Missing benefit amounts remain unknown. Preserve recognised service, exclude benefit amounts and associated days from the simplified average, withhold detailed favourable comparison and keep the coverage test. No new netting regime, statutory rate, inferred payment amount or public release approval. Independent legal/numerical and authentic preparation validation remain pending (FAV-08).

## Phase 115 — historical GYES research alternatives, no selection

See [HISTORICAL-BENEFITS](HISTORICAL-BENEFITS.md), phase 115 (BEN-05), for the 1998–2000 annual GYES contribution and tax candidate. A new court research checkpoint is [Legfelsőbb Bíróság Mfv.10.883/2006/6](https://eakta.birosag.hu/anonimizalt-hatarozat-pdf/?azonosito=AHK4T__718254&birosagName=K%C3%BAria&ugyszam=Mfv.10883%2F2006%2F6), judgment dated 2007-09-25 (pp. 2–3 inspected). It upheld the historical treatment of unemployment benefits concurrent with earnings for the award regime of a claim filed in 2000, relying on the then-current Tny §22(2) and Vhr §16(5). This is evidence against treating contemporaneous wage and benefit amounts as independent in that regime, but **not** authority for applying the former §16(5) to a 2026 award, nor does it resolve modern grouping of different benefit periods. The current §22(2)(h) and Vhr §14(6), §15, §16 remain controlling. FAV-02 unresolved.

In the existing conditional ordinary comparison only, display a collapsed local research reference for each fully reported 1998–2000 GYES-only or disjoint GYES/wage baseline year, including the selected mixed-1998 scenario only if there was no cap clipping. Use the actual detailed wage row (including the existing mandate refinement) and the existing fully reconciled benefit trace. Refuse missing bases, unknown/mixed benefit subtypes, out-of-window years and above-cap alternatives. The references contain annual included/excluded net earnings and divisor days, but never replace a calculation row or select a monthly amount. The original deferred-benefit-year list and both monthly results remain unchanged. Other historical benefits and lawful multi-period grouping remain unresolved, especially where payment amounts are missing. No new input requests, no network, no release approval. Independent credit/cap treatment and final-pension validation remain pending.

## Phase 116 — Conservative upper-bound comparison (research only)

For a fixed 2026 award, fixed recognised and amount-specific service, complete
excluded earnings with sufficient half-coverage (no supplementation), and a
hypothetical inclusion that changes only the identified complete calendar years:
let S and D be the excluded total valorised net and divisor; let U_y be a
complete upper bound on the gross eligible earnings of included year y and let
n_y be its extra disjoint earning days. Vhr §14(6), §15(1)–(6), §16(1) and
Tny §22(2),(4),(6),(9),(10) require netting, valorisation and matching days.
Under ordinary nonnegative deductions (no additional imputed income, payment
reallocation or subsidy added to gross), included annual net cannot exceed U_y.
In a mixed year this must bound **all** included earnings, not only the benefit:
annual taxation can change the net on the retained wage too. Let
V_y = round(U_y × factor_y / 1000) and E_y = excluded annual valorised net
(or zero if no excluded annual earnings). Using the engine's monotonic
whole-HUF valorisation convention, A = sum(V_y − E_y), N = sum(n_y).
Then (S + A)/(D + N) ≤ S/D iff A × D ≤ S × N. `BigInt` cross-products
compare the exact ratios, not rounded monthly amounts. Monthly conversion,
degression, service multiplier, minimum, delay and final rounding are monotone
at fixed service and award inputs. A lower or equal upper average cannot
improve that hypothetical pension. A larger upper average proves nothing
about actual favourable inclusion.

`benefitUpperBounds` (`src/benefit-upper-bound.ts`) reports each whole-year
hypothetical replacement and the all-years hypothetical replacement, not a
subset search or a legal group decision. The bound is intentionally loose:
zero deductions on all affected gross earnings, no application of an invented
historical deduction rate or cap. All values use the existing 2026 factor table.
Duplicate years, invalid amounts/days, incomplete coverage and 2026 partial
payment-year alternatives are rejected. A missing annual bound is null, not
zero; one unknown invalidates the combined bound. An isolated non-improvement
result does not decide the legally permissible group, and an aggregate result
does not rule out a different lawful grouping. Never select any alternative
from this research trace.

`benefitUpperBoundReference` uses only the existing conditional ordinary PDF
comparison and its detailed exclusion calculation. Existing benefit traces
must already reconcile disjoint periods; assume the reported base is a complete
eligible gross bound and paid in the recorded year. Mixed 1998 uses full
salary + mandate + benefit, but withholds a bound when clipping occurred.
Historical traces flagged incomplete (including partially reported amounts),
missing gross and clipped mixed scenarios yield null; never extrapolate from
paid days. No new historical or modern category accepted, no manual inputs,
no changes to either monthly result, days, service, GYES reference or deferred
year list. The local collapsed Hungarian UI displays the excluded average,
annual upper averages and statuses, and the combined upper average if all known.
No external data transfer. The ordinary-only comparison remains conditional.

Evidence: [Tny, 2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
§22 and [Vhr, 2026-07-01 text](https://net.jogtar.hu/jogszabaly?docid=99700168.KOR)
§§14–16 consulted 2026-11-27. The NJT .100 Vhr snapshot currently displays
2026-01-01, not 2026-07-01; the latter date was verified separately on Jogtár.
The mathematical inference is not new legislation or independent MÁK validation.
See FAV-10; `benefit-upper-bound.test.mjs` and PDF comparison regressions
cover the exact threshold, known isolated and mixed cases, inconclusive high
gross, unknown and clipped inputs and unchanged monthly calculations. No
independent benefit grouping, gross mapping or divisor evidence gained; public
release remains blocked. Missing benefit amounts remain unresolved.

## Phase 117 — Reverse thresholds for missing gross amounts (research only)

Under exactly the phase 116 conditions, for one affected year the largest
integer included annual valorised net that cannot improve the average is
`T_y = E_y + floor(S * n_y / D)`. Inverting the existing whole-HUF half-up
valorisation gives the largest whole-HUF gross sufficient for the zero-deduction
proof: `floor(((2*T_y + 1)*1000 - 1)/(2*factor_y))`. This is a mathematical
threshold on **all included annual eligible gross**, not a statutory maximum,
not an estimate of actual income and not necessarily attainable. A mixed year's
threshold may be below its known wages. Above the threshold the test is
inconclusive, not proof that inclusion is favourable. Unknown gross stays null.

For research only, also report the aggregate of the known-upper-bound years
(K), and the combined threshold on included annual valorised net of the
unresolved years (M). Write `A_K = sum(V_y - E_y for K)`, and `N` for extra
**all-years** days. Then a sufficient condition for the full hypothetical
alternative not to improve the average is
`sum(V_y for M) <= floor(S*N/D) - A_K + sum(E_y for M)`.
The right side is displayed in valorised net HUF, not historical gross HUF;
negative thresholds are reported as no nonnegative sufficient bound under
these known ceilings. This is not a proof of favourability. All known annual
bounds can be simultaneously used, without assigning missing values or
optimising any subset. Integer cross-products and exact rounding inversion
avoid reliance on rounded monthly averages. No new legal group, earnings,
service, deduction rate, public release approval or pension result. FAV-10
remains unchanged in evidence status; synthetic boundary and mixed/unknown
aggregate tests added. Historical ceilings still need actual legal evidence.

## Phase 118 — Contribution-only tightening (research only)

Retain the original gross-only FAV-10 diagnostic and thresholds verbatim.
For a second conditional bound, reuse only the whole-year contribution-reduced
amount from the existing 1998–2000 GYES research candidates (BEN-01/BEN-05,
FAV-09; see HISTORICAL-BENEFITS phase 115). No notional PIT deduction is used
in this bound, so the unresolved tax-credit interpretation cannot reduce it.
The conditional ordinary GYES rates are 7% in 1998 and 8% in 1999–2000; the
existing wage/mandate contribution assumptions, complete non-clipped bases,
disjoint days, payment year, ordinary regime and provisional rounding must
all hold. This is not a new verification of those assumptions. The adapter
requires matching whole-year gross, included/excluded days and excluded net
and valorised earnings against the detailed baseline. Unsupported or incomplete
rows retain the original bound or null; no missing amounts are inferred.
If the tightened calculation fails validation, retain the original diagnostic.

`BenefitUpperBoundYear.afterContributionsUpper` is a caller-supported ceiling
on the complete annual net before tax, never an actual payment or gross
replacement. The exact ratio calculation and valorisation rounding are reused;
known-year bounds can only decrease and the combined unresolved budget can only
increase. The original break-even gross thresholds are unchanged, as are both
pension amounts, service and deferred benefit years. A negative or unknown
bound is not a favourable-inclusion determination. The additional collapsed
Hungarian detail identifies the contribution assumptions and shows the updated
known-year average and unresolved budget. No legal grouping selected. Tests
cover input rejection, unchanged gross thresholds, mixed and isolated GYES,
missing and clipped records and budget relaxation; synthetic only. No
independent benefit oracle or release-gate change; FAV-10 remains D.

## Phase 119 — Separate benefit-family research scenarios

Tny §22(2)(a),(b),(h), 2026-09-27 text (consulted 2026-11-27,
https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103) enumerates jobseeker
and childcare categories separately but does not expressly prescribe a
separate comparison for each point, each claim or each year. Vhr §16(1),
2026-01-01 NJT snapshot (https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100)
and [MÁK calculation guidance](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
explain the relevant earnings/divisor relationship; no explicit grouping
method found. The historical Mfv.10.883/2006/6 decision already recorded
in phase 115 is not evidence for the 2026 grouping: it concerns a 2000
claim and the then-applicable Vhr §16(5), since replaced. Do not apply its
old concurrent-only rule to present-day isolated benefits. Independent
current MÁK grouping guidance remains required.

As a diagnostic only, additionally apply FAV-10 to the two whole-year
families (unemployment and childcare) separately against the same excluded
baseline. Use existing prepared benefit kinds, including the broad historical
unemployment label without narrowing its subtype. The confirmed 1998 mixed
scenario belongs to the childcare family. If an annual trace spans both
families, or only one family exists, omit the partition display. No intra-year
splitting, subset optimisation or assumption that family grouping is lawful.
Keep the combined diagnostic unchanged. Reuse contribution-only upper bounds
only for their existing reconciled annual cases.

For a family with exactly one missing year, invert its combined unresolved
valorised threshold using the existing exact half-up inversion from phase 117.
This yields a sufficient gross threshold for that missing year's complete
annual eligible gross, under the stated family and known-year assumptions;
not a benefit amount or legal maximum. If several years are missing, retain
only their combined valorised-net budget. Do not borrow margin from the other
family. Passing separate tests would prove non-improvement for the two
whole-family alternatives and their union under unchanged baseline assumptions,
not for arbitrary subdivisions within a family. No new historical rate,
legal group, missing amount, service assumption, pension selection or release
approval. Tests cover cross-family ambiguity, exact threshold boundary,
multiple missing years and PDF trace integration; independent validation pending.

## Phase 120 — Inverse threshold with conditional 1997 notional PIT

FAV-10 retains its gross and contribution-only bounds, original family
partitions and unresolved amounts. For exactly one missing family year,
when it is an isolated 365-day 1997 GYED-only trace without an excluded
annual earnings row, additionally invert the existing 1997 progressive tax
table with zero contribution deductions and a deliberately generous full
43,200 HUF notional credit. First invert valorisation exactly to the
allowable nominal net, then use a monotone binary search for the largest
integer gross whose conservative tax-adjusted upper bound does not exceed
that net threshold. See HISTORICAL-BENEFITS phase 120 for primary legal
checkpoints and the still unresolved classification and ceiling.

The result is a conditional sufficient threshold, not an actual or maximum
statutory benefit. It requires the complete amount to be taxable in 1997,
full-year divisor coverage, no concurrent or other income, and the same
baseline, grouping and known-year assumptions. It is not used to fill the
missing gross, to change any unresolved flag, to choose a legal group or
to alter either pension test amount. Non-1997, partial years, mixed types
and mixed income are not eligible for this extra diagnostic. Synthetic
boundary and guard tests only; no independent oracle or release approval.

## Phase 121 — Conditional daily GYED thresholds

For the same restricted phase 120 diagnostic, convert the sufficient
annual taxable gross threshold `G` to `d = floor(G / 365)`, and to
`b = floor(4*d / 3)` under a hypothetical 75% daily rate rounded upward
to whole HUF. Thus 365 daily gross payments not exceeding `d`, or
365 payments each no greater than `ceil(0.75*b)`, fit the annual bound.
The conversion requires no other or arrears payments. It is not a
verified statutory maximum or a new estimate. Both the tax classification
and preserved daily ceiling remain conditional (HISTORICAL-BENEFITS
phase 121). All grouping, baseline and contribution assumptions remain;
no change to pension results or missing amounts. Synthetic boundary tests.

## Phase 123 — Common daily unemployment gross threshold

For unambiguously partitionable early unemployment traces (1990–1992),
all isolated with entirely missing reported gross, no wage part and no
excluded annual earnings row, solve the family-specific gross-only budget
for the largest common integer daily amount `d` satisfying
`sum(round(d * additionalDays[y] * factor[y])) <= budget`.
Use exact integer valorisation rounding per year, not a single combined
factor. A 30-day equivalent is a mathematical illustration only; it is not
a legally calculated monthly benefit. This requires that each entire
included annual gross be no larger than `d * additionalDays[y]`, including
any other or late payments. The additional days are not verified payment
days. Do not infer the applicable award, preceding earnings, rate, floor,
ceiling or payment year. No borrowing of childcare headroom. The diagnostic
also works for an isolated early unemployment-only family. Missing values,
legal grouping and both pension outputs remain unchanged. See
HISTORICAL-BENEFITS phase 123 for why preceding annual registry earnings
alone cannot establish a legal ceiling. Synthetic tests only.

## Phase 153 — Whole-year unions and independent unemployment thresholds

Under the exact fixed-baseline conditions of phase 116, if every complete
annual replacement satisfies `(V_y - E_y)*D <= S*n_y`, summing these
inequalities proves that any union of those whole-year alternatives is
non-improving. A passing aggregate does not imply the converse: one year
can have a positive excess offset by another year's negative excess.
Report a sufficient whole-year-union status only when every individual
conditional upper bound passes (using the reconciled contribution-only
bound when available). Missing/inconclusive rows prevent this status.
No enumeration or selection of legal subsets and no claim about partial
years, mixed alternatives within a year, changed tax aggregation or
supplementation.

For isolated incomplete 1990–1992 unemployment financial-coverage traces,
also display each year's independent remaining gross/day threshold and,
where the existing 1991/1992 conditional tax classification guards hold,
its independent tax-adjusted threshold. Invert the same annual rounded
net/valorisation functions as phases 149–150 with only that year's
`floor(S*n_y/D)` budget. No other year's headroom is used, including within
the unemployment family. The 1991 sensitivity requires positive documented
base coverage; the 1992 sensitivity requires exclusively the explicit
ordinary allowance label. The thresholds are conditional, not payment
estimates or statutory maxima; they never replace missing upper bounds.
Any union proof still requires complete gross/payment mapping and all
individual inequalities. No new tax rate, selection, service/divisor or
monthly result; synthetic tests only, FAV-02 and release gates unchanged.
