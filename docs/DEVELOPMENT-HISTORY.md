# Development history and research backlog

For the concise current release and architecture index see [CHANGELOG](../CHANGELOG.md)
and [ENGINEERING-0.3.0](ENGINEERING-0.3.0.md). This archival ledger retains the
provenance and open research obligations; it is not the current implementation guide.

Archived at the phase 182 maintenance checkpoint. See [the active maintenance roadmap](ROADMAP.md). All unchecked items and release gates below remain outstanding unless explicitly resolved by later evidence. Historical status statements are retained in their original context.

- [x] Establish scope, legal map, draft algorithm and source register.
- [x] Establish effective-date change-control policy and initial legal evidence register; see [LEGAL-EVIDENCE.md](LEGAL-EVIDENCE.md). Evidence labels are not release approval.
- [x] Transcribe 2026 valorisation factors and final checkpoint values; implement isolated final-stage helpers.
- [ ] Review all 31 example pages and transcribe full row inputs (including bonus and cap details), annexes 1–4, 7. Double-check every cell against authoritative law; compare effective versions and temporary rules.
- [ ] Resolve rounding, tax credit annualisation, historical ceiling and split-year handling, coverage days and supplementation.
- [x] Implement pure engine for supported ordinary paths, coverage, final-stage rules, explicit missing-data errors and exact rational rounding.
- [ ] Complete remaining special-case support and typed year-specific data packs. Fail closed on missing rule/data.
- [x] Reproduce all three MÁK final pension amounts from annual gross inputs; 8B/C match totals exactly, 8A differs by 8 HUF at 2001; 1992/93 fixture uses already-confirmed eligible gross.
- [ ] Resolve 2001 discrepancy and verify 1992–93 partial-month/mixed cap rules, capped-year minimum-wage supplementation, intermediate rounding and delay increase rounding against authoritative sources. The planned synthetic live comparisons are complete; additional targeted tests may be needed. Never send real records there for testing.
- [x] Prepare offline synthetic differential-testing suite and manual official form helper (28 cases, 27 live-eligible; see ORACLE-TESTING.md).
- [x] Record first independent live match (service-40, 414,320 HUF); adapt synthetic histories to the official coverage restriction and separate final-year date field.
- [x] Record live rounding-2001 match (250,150 HUF); retain current rounding policy, with the published intermediate discrepancy still open.
- [x] Record live partial-2026 match (235,435 HUF); add optional service-year widget selection to reduce manual work.
- [x] Record live supergross-2012 match (202,230 HUF); confirm service selector automation and attempt automatic period end date entry.
- [x] Record first live discrepancy (minimum-full, 25,035 vs statutory 28,500 HUF); retain statutory minimum; restore manual date selection after live converter rejection.
- [x] Record second live discrepancy (below-minimum, 10,730 vs statutory 20,245 HUF); keep 2026 minimum rules. Document parliamentary adoption of T/932.
- [x] Record live split-1992 match (248,475 HUF) for combined taxation of already eligible earnings; monthly ceiling allocation remains open.
- [x] Record live bonus-1988 match (241,805 HUF) for mixed taxable and tax-exempt earnings.
- [x] Record five further exact matches: bonus-2001, ceiling-1999, ceiling-2012, uncapped-2013 and degression-mid.
- [x] Record five further exact matches: minimum-partial, degression-low, degression-high, supergross-2010 and supergross-2011.
- [x] Record remaining nine service-year live outputs; all match. Planned 2026 differential round complete: 25 exact matches, two documented minimum-pension differences, zero pending, one local-only.
- [ ] Test 1992 split, leap years, 2010–12 supplement, 2013 ceiling removal, 2020 changes, partial years, 15/20/50-year boundaries, low averages, delayed retirement and missing/overlapping records.
- [x] Implement Hungarian single-page development preview with native form controls, editable annual rows, clear errors, breakdown and reset. No frameworks or additional runtime dependencies. Synthetic testing only; no real-user estimates yet.
- [x] Expose the supported 1992–93 period normaliser in the UI, retain explicit verified annual fallback, and add native Hungarian contextual help. Partial capped months and mixed above-cap allocation remain release gates.
- [ ] Verify layout, accessibility, keyboard interaction and offline/network/reset behavior in real browsers (see UI-PREVIEW.md). Extend UI for supported supplementation and delayed-retirement paths after legal review.
- [x] Prototype header-based positioned-text extraction for one registry layout; preserve numeric source columns and null/zero distinctions, with synthetic tests and fixture generator. See PDF-IMPORT.md.
- [x] Verify locked PDF.js in Node with the offline npm wheelhouse, and add conservative annual proposals, service statement candidates, review flags and a read-only synthetic browser review panel. See PDF-REVIEW.md.
- [x] Prototype two-branch favourable-benefit comparison for an independently reviewed group, isolated modern GYES demonstration, and conditional/overlap flags in PDF review. See FAVOURABLE.md; historical grouping, netting and PDF integration remain open.
- [x] Add restricted historical benefit-specific netting for independently reviewed isolated GYES, GYET, GYED and ordinary jobseeker allowance years (2014 onward, with GYED 2025+ blocked). See BENEFIT-NETTING.md. Earlier years, mixed netting, grouping and independent validation remain open.
- [x] Extend isolated netting to 2013 and implement independently confirmed historical benefit contribution-stage rules for selected 1992, 1996–2000 cases. See HISTORICAL-BENEFITS.md. Historical notional tax and grouping remain open.
- [x] Add explicit ordinary PDF prefill and manual per-year review workflow, with no-overwrite transfers, distinct no-earnings confirmation, invalidation after edits, calculation guard and full reset. Conditional benefits and structural/coverage failures remain blocked. Service time remains manual; synthetic development preview only. See PDF-REVIEW.md.
- [x] Improve wrapped role hints and retain uncertain benefit evidence, tolerate synthetic header variations, expose source/structural warning locations and add explicitly confirmed blank-year batch review. Generate complete fictional career PDF and verify actual PDF.js-to-engine integration; other authentic layout families and arbitrary continuations remain open.
- [x] Add horizontal and vertical table-rule evidence to the known-layout parser, with bounded fallback and structural crossing warnings. Verify synthetic career integration and compare one authentic layout locally. Horizontal- and vertical-border browser smoke tests confirmed; general continuation/layout support remains open. See PDF-IMPORT.md.
- [ ] Improve review usability and verify actual browser interactions; add more document layouts and legally supported resolutions without weakening the guard.
- [x] Add bounded geometry-backed descriptive joins across adjacent pages with repeated recognised headers, structural warnings for unanchored numeric cells and a split synthetic career integration fixture. Split fixture browser test confirmed at 274,490 HUF. Continuation-only pages and numeric-cell stitching remain open.
- [x] Add bounded headerless continuation schema inheritance with matching ruled geometry and consecutive serials; test four fictional career PDF variants. Combined headerless/split fixture browser smoke test confirmed at 274,490 HUF; additional authentic layouts remain open.
- [x] Add read-only annual source-record inspection with separate insurance/earnings records, raw numeric null/zero distinction, warnings and in-memory reset. See PDF-REVIEW.md. Dialog browser smoke test remains open.
- [ ] Test review panel/worker in real browsers, acquire additional layouts, reconstruct full categories and continuations, implement legally correct special-benefit and cap-day treatment, then extend the existing explicit review and prefill to the newly supported cases. Never silently accept ambiguous extraction; OCR deferred.
- [x] Distinguish ordinary insured nonemployee category hints from conditional benefits; add a narrow reviewed 1995–96 contribution and mixed annual tax prototype. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md).
- [x] Expose reviewed 1995–96 nonemployee input and stage a raw source base without automatic confirmation; include fields in review/reset and result trace.
- [x] Expand the reviewed nonemployee regime allowlist, form and raw PDF base drafts to 2005, 2007–08, 2009 H1 and standard unified 2020 H2–2026. See ORDINARY-INSURED-INCOME.md; evidence D.
- [x] Document historical JENYI/JEL form provenance, stage reviewed JENYI salary cells, and extend standard entrepreneur deductions through 2010–19 (restricted windows, evidence D).
- [x] Add reviewed insured mandate deductions for 2010–19, explicit selection when multiple regimes exist, and unconfirmed base-only PDF drafts. Evidence D; no automatic eligibility or overlap resolution.
- [x] Extend reviewed standard entrepreneur and insured mandate common-base deductions to 1997–2004. Evidence D; concurrent relationships, special bases and independent calculation validation remain open.
- [x] Add multiple independently reviewed nonemployee components, then a post-1996 concurrent divisor-day helper and conservative PDF day-only draft. See DIVISOR-DAYS.md; D, independent example and browser checks outstanding.
- [x] Research 36-hour payroll exemption chronology, including the 2006 gap, separate levy and base rules; see CONCURRENT-CONTRIBUTIONS.md.
- [x] Adopt the two-estimate product scope and missing-data policy, introduce the shared-engine comparison API and distinguish incomplete debug calculations from the intended simplified method. See [ESTIMATION-MODES](ESTIMATION-MODES.md).
- [x] Prepare a narrow automatic record-only ordinary baseline from the supported PDF review, with explicit scope/service assumptions, annual preparation provenance, withheld results for unresolved records and a separate synthetic preview. See [ESTIMATION-MODES](ESTIMATION-MODES.md).
- [x] Extend automatic simplified PDF preparation to supported 1992–93 ordinary aggregate ceilings, including explicit split/unsplit provenance; retain manual restrictions and block partial capped months and unresolved allocation. Local synthetic PDF test only; see ESTIMATION-MODES.
- [x] Extend the simplified PDF baseline to ordinary regular-only 1994–2012 above-ceiling records with unambiguous paid calendar days; explicit provenance, local synthetic tests only. Mixed, concurrent and absence cases remain unresolved.
- [x] Promote the automatic PDF result to the primary workflow, collapse manual review/form/results into developer tools, preserve separate status/reset behavior and synthetic-only gate. Browser interaction verification remains open.
- [x] Add narrow 2021–26 standard unified-rate simplified preparation for reported nonemployee bases in insured company-member and mandate records; retain source provenance and explicit assumptions, block generic sole proprietors and mixed/overlapping years. Synthetic tests only; see ESTIMATION-MODES.
- [x] Extend the uncapped reported-base scenario to 2013–19; explicitly distinguish the simplified annual rate from the documented historical standard regime rate in the trace. Synthetic tests only; no inferred detailed confirmation.
- [x] First automatic detailed refinement for 2013–19 insured mandates: explicitly assumed standard 17% deduction on the reported base subset, no inferred reviewed regime or payment dates; preserve all other baseline years. Display both test amounts and difference where supported.
- [x] Add uncapped concurrent ordinary baseline for distinct supported category families in 2013–19 and 2021–26; reconcile fully recognised interval union with the authority's statement, reuse conservative divisor draft, refine historical mandate subset and keep old manual guards. Synthetic career PDF integration; ambiguous overlaps and shared capped years remain blocked, independent validation outstanding.
- [x] Add narrow full-year isolated 2021–2025 GYES baseline exclusion and assumed single-group detailed favourable comparison, with explicit benefit trace, service unchanged and independent simplified fallback. Synthetic integration only; mixed/partial/grouped benefits and independent validation remain open. See FAVOURABLE and FAV-03.
- [x] Generalise isolated modern benefit baseline and assumed comparison to GYET, GYED and one short ordinary jobseeker allowance record; retain recognised service, category-specific tax netting, GYED 2025+ block, no arbitrary benefit subsets. See FAV-04; synthetic tests only.
- [x] Support one sequential modern benefit plus disjoint ordinary regular wages in the same year, retaining wages in the simplified estimate and recalculating mixed annual tax in the included alternative. See FAV-05. Overlap, multiple-benefit grouping and independent validation remain open.
- [x] Research multiple-benefit grouping (phase 57): collective interpretation is the leading hypothesis, not confirmed; document source limits and pin a discriminating synthetic case. Keep the simplified result and explain withheld detailed grouping. See FAV-02.
- [x] Support 2020 sequential reported nonemployee bases, including unsplit annual bases in the simplified scenario; refine separately reported H1 mandate amounts under an explicit standard-regime assumption. No inferred payment dates, no concurrent 2020 change. See ORD-13 and ESTIMATION-MODES; synthetic tests only.
- [x] Extend simplified reported nonemployee bases to 1997–2012: matching paid days and aggregate cap check, preserve amounts, withhold above-cap or overlapping cases. Category-specific rates informational only; authentic capped-field semantics and detailed allocation still unresolved (ORD-14).
- [ ] Obtain authoritative clarification or a discriminating official example for multiple-benefit grouping before enabling any automatic group selection.
- [ ] Extend automatic baseline preparation and detailed refinements to additional PDF record types, retaining assumption/coverage provenance. No mandatory reconstruction of missing payroll history.
- [x] Support fully paid, distinct-category concurrent ordinary records in 1997–2012 when combined earnings fit one shared ceiling. No allocation or clipping; see ORD-15, synthetic tests only.
- [x] Research pre-1997 primary-occupation rules and historical JEL/JENYI/TENYI provenance; support explicit 1996 JEL base in a fully matched nonoverlapping simplified scenario. Competing occupations, work-hour exceptions and generic JENYI remain unresolved (ORD-16, PRIMARY-OCCUPATION).
- [x] Support salary-shaped JENYI earnings for 1994–96 only when fully recognised employee periods match without overlap and reported regular/bonus totals fit the daily aggregate ceiling. Explicit simplified assumption, not primary-occupation proof; earlier years, unmatched records and competing occupations remain blocked (ORD-17).
- [x] Extend matched JENYI to March 1992–1993 with the existing monthly/daily aggregate ceiling scenario and separately reported uncapped Jan–Feb employee wages. No clipping, partial capped months or crossing March 1992 JENYI labels; independent comparison and authentic field validation pending (ORD-18).
- [x] Extend explicit matched JEL to 1992–1995; distinct early 1992 company-member ceilings, preserve reported bases and reject crossing/unmatched records (ORD-19).
- [x] Trace the July 1989–1991 JEL ceiling through the 1988, 1989, 1990 and 1992 provisions; support explicit matched JEL within the whole-month aggregate scenario (ORD-20).
- [x] Support matched sole-proprietor-only reported bases in 1997–2012 within aggregate ceilings; explicit assumption, no KATA inference, no historical tax reconstruction or detailed deduction (ORD-21).
- [x] Support isolated March 1992–1996 sole-proprietor bases within category-specific whole-month aggregate limits and applicable general ceiling, with primary-occupation assumption (ORD-22).
- [x] Add assumed proportional amount-specific service for single matched whole-month ordinary wage periods, 2017–19 and 2021–26; official 2017 day-count example, both automatic methods share amount time. See PROPORTIONAL-SERVICE, SRV-01.
- [x] Extend matched ordinary proportional service to 2014–16, partial months and explicit ordinary sickness days; reproduce MÁK 2014 example. See PROPORTIONAL-SERVICE, SRV-01.
- [x] Support positive amount-specific service below 15 completed years, retaining independent entitlement and minimum-pension checks (Tny annex 2, SRV-02; synthetic tests only).
- [x] Extend matched ordinary proportional service to 1997–2013 under the 2026 award rule; cross-check all 17 ordinary minimum wages with KSH. See PROPORTIONAL-SERVICE, phase 71.
- [x] Support January–August 2020 matched ordinary wages for proportional service; statutory pandemic relief protection and minimum wage checked. See SRV-01 / PROPORTIONAL-SERVICE phase 72.
- [x] Research the September 2020 employee contribution floor and implement the single complete month assumption for earnings and proportional service; explicitly flag unresolved employee years (SRV-03).
- [ ] Resolve multi-month/partial-month employee floor allocations, exemptions, authentic PDF base semantics, §39 interpretation and independent final amount validation.
- [x] Check general statutory monthly minima for 1997 and 1999–2019 against their decrees; resolve the general February 1995 date and document the 1995–97/1999 sector exceptions (phase 74, [MINIMUM-WAGE-EVIDENCE](MINIMUM-WAGE-EVIDENCE.md)).
- [x] Audit available 1988–94 wage legislation (phase 75, MINIMUM-WAGE-EVIDENCE): distinguish direct, corroborating and missing originals; document 1990 retroactivity rulings and 1992–93 sector exceptions without changing the table.
- [ ] Obtain remaining original wage provisions (1988–90) and unresolved sector follow-up (including 1992 agriculture/forestry); finish amendment/exception and pension-reference applicability review. Phase 73 checked general 2020–26 values; none of these audits establish every exception.
- [x] Research concurrent proportional service grouping, record the Tny §§39/43 and Vhr §56 interaction, and explicitly disclose the existing no-reduction assumption for concurrent years (SRV-04, phase 76).
- [ ] Establish legally permissible concurrent base grouping and rounding, including partly overlapping periods and category/working-time exceptions, before implementing an automatic reduction.
- [ ] Extend proportional service to multiple records, other absences and special categories; verify authentic amount-service statement formats.
- [ ] Investigate pre-March 1992 sole-proprietor contribution classes, partial-month settlements, post-2012 special tax regime labels, proportional service and actual pension-base field semantics before broadening sole-proprietor scenarios.
- [ ] Audit early JEL partial-month settlements, excluded days, detailed historical deduction and authentic field semantics; no inference of competing primary occupations.
- [ ] Verify reported historical pension bases and shared ceiling days/allocations where available and relevant to estimates; investigate NYENYI field semantics as needed.
- [ ] Deferred: resolve pension-specific treatment of concurrent contribution exemptions and establish PDF input availability or defensible fallback before enabling the rates; full historical payroll reconstruction is out of scope.
- [ ] Audit remaining ordinary insured regimes, resolve remaining JENYI/mandate classifications and complete year aggregation, verify the new browser controls, and obtain independent validation; do not reclassify nonemployee bases as employee salary; the narrow simplified scenarios, including historical rate differences, are explicitly documented.
- [ ] Production build, offline/network tests, security review, privacy notice, independent pension-law review, release.

2027 release gate: verify promulgated T/932 and implementing amendments; adapt minimum-pension eligibility and cap as well as amount, examine 2027 notional tax and other changes, and obtain official 2027 coefficients. See [2027-CHANGES.md](2027-CHANGES.md).

Annual maintenance: add new year pack only after official coefficients published, compare legal versions, record source dates and checksums, rerun fixtures; do not extrapolate. Explicitly label supported award year. Choose repository license before publication.

- [x] Handle merged insurance date/employer text runs and the narrowly recognised final administrative closing page. Private second-layout check and synthetic parser regressions passed; no new public-use approval. See PDF-IMPORT.md.
- [x] Recognise exact public-employee labels in both PDF tables; preserve ordinary preparation safeguards and keep broad contractual and EKHO regimes unresolved (ORD-23).
- [x] Research contractual insurance eligibility, distinguish the exact broad work-relationship label from mandates, and flag absent matching recognised insurance (ORD-24). No automatic eligibility or exclusion.
- [ ] Resolve contractual monthly/payer evidence, narrative exclusions and special regimes (including 2026 registered long-term mandates).
- [x] Establish the statutory EKHO gross pension earnings percentages and add a blocking diagnostic for explicit regime hints without transforming reported amounts (ORD-25, phase 80, [EKHO](EKHO.md)).
- [ ] Verify authentic EKHO PDF field semantics, historical pension-specific netting, mixed/lower-rate earnings and service treatment before automatic preparation.
- [ ] Investigate additional historical public-sector relationship labels, partially recognised service periods, non-insured additional income and historical absence/earnings combinations using private diagnostics and independently invented regression cases.

- [x] Add explicit partially recognised insurance diagnostics and support a narrow reconciled unpaid-leave scenario for uncapped ordinary earnings in 2013–2019 (SRV-05, [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md)); other causes and authentic field validation remain unresolved; low wages addressed in phase 90.

- [x] Support explicitly classified pension-contributory exempt bonuses in ordinary wage rows from 1988–1990, combining both exempt columns for netting without changing service or divisor days; match the published 1988 annual netting checkpoint (ORD-26, [EXEMPT-BONUSES](EXEMPT-BONUSES.md)).
- [ ] Verify authentic populated exempt-bonus columns, standalone awards and other historical classifications.
- [x] Diagnose same-family overlapping earnings and identical-looking source rows across insured category hints; prohibit partial/manual omission and preserve raw sources (ORD-27).
- [ ] Verify authentic overlapping earnings and relationship/correction provenance before enabling aggregation or deduplication; see OVERLAPPING-EARNINGS.md.

- [x] Support a disclosed pre-ceiling ordinary profit-sharing mapping (1988–1991), retaining the original source cells and treating the amount as nonregular taxable earnings without adding days (ORD-28, [PROFIT-SHARING](PROFIT-SHARING.md)).
- [ ] Verify authentic populated profit-sharing fields, payment-year provenance, standalone awards and capped-year treatment before extending the mapping.

- [x] Reconcile disjoint explicit sickness benefit and unpaid leave in the narrow 2013–2019 ordinary scenario, and guard separately labelled paid sick leave without reconstructing pay (SRV-06, [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md)).
- [ ] Verify authentic separate sick-leave reporting, authentic accident/passive/child sickness labels, historical exceptions before further expansion.

- [x] Support a fully recognised ordinary full-year sickness period with explicit complete absence evidence, no other contributory earnings and zero divisor (2013–2019, SRV-07). Preserve half-coverage and service; authentic PDF and independent amount validation pending.

- [x] Support exact accident sickness labels in the existing matched ordinary proportional-service, mixed absence and full-year sickness scenarios, 2013–2019 (SRV-08). Preserve subtype and other guards. Authentic validation pending.
- [x] Investigate passive sickness outside employment and child-care sickness (SRV-09, SRV-10); do not infer service or earnings from label alone.

- [x] Support separately recognised passive sickness with no contributory earnings and optionally one disjoint ordinary wage pair, 1999–2011-06-30 (SRV-09, [PASSIVE-SICKNESS](PASSIVE-SICKNESS.md)); no service double counting.
- [ ] Verify authentic passive sickness records, historical transition, other dates and capped/low-wage combinations.

- [x] Support exact child-care sickness in matched ordinary employment, 2013–2019 (SRV-10); preserve subtype, restrict unknown labels and reject conflicting records.
- [ ] Verify authentic GYÁP labels and independent pension amounts.

- [x] Support guarded 2013–2019 proportional service with exact unpaid leave and optional sickness (SRV-11); only paid-day reductions reduce already recognised service.
- [ ] Verify authentic combined low-pay absence records, unknown working-time exceptions, and independent combined service/amount calculations. The standard reconciliation decision does not determine amount-specific service (phase 91).

- [x] Establish reconciliation statement scope from official calculator guidance and Kúria; distinguish reported entitlement from estimated amount-service in preview (SRV-12).
- [ ] Investigate proportional service for explicitly reported contribution bases and special regimes without assuming all low-pay relationships are ordinary employees.
- [x] Support guarded proportional amount-service preparation from a single matched ordinary mandate's reported contribution base in 2013–2019 (SRV-13); disclose unresolved mandate fallback elsewhere.
- [ ] Verify authentic mandate base semantics and independently calculated service/amount; investigate historical capped and post-2019 mandate periods, split/combined records and special regimes. Investigate entrepreneur and company-member applicability separately (do not extrapolate mandate rules).

- [x] Document the exclusion of ordinary insured company entrepreneurs from Tny §39(1); trace the conditional no-reduction reason for already prepared company-only years in 2013–2019 (SRV-14).
- [ ] Verify authentic company labels and regime distinctions (including KATA), historical applicability outside the trace window and independent amounts; investigate sole-proprietor preparation separately.
- [x] Document ordinary sole-proprietor no-reduction treatment for already prepared 1997–2012 years (SRV-15); explicitly block unresolved generic post-2012 regimes in automatic and incomplete preparation.
- [ ] Investigate explicit KATA labels, statutory benefits-base semantics and historical netting/service treatment; establish reliable ordinary-regime classification before extending generic sole-proprietor earnings coverage.

- [x] Record KATA monthly benefit-base references, compare published proportional-service checkpoints and guard explicit KATA hints (SRV-16, [KATA](KATA.md)); no automatic calculation.
- [x] Document MÁK simplified regular-gross KATA mapping and sequential baseline netting; add research-only full-year helper and pending oracle cases (ORD-29).
- [ ] Resolve 2016/2021 day discrepancies, detailed KATA deduction treatment, authentic PDF labels/base and paid-month semantics, historical exemptions and 2022 transition before automatic preparation. Obtain independent netting observations; do not infer actual service from the oracle form.

- [x] Research KATA partial months, suspended insurance and pandemic relief; add diagnostic reference for explicitly confirmed monthly bases and separate earning intervals; reproduce three 2022 transition checkpoints (SRV-17). No automatic preparation.
- [ ] Resolve actual partial-month benefit bases, service-only periods, authentic field semantics and grouping, and audit historical relief eligibility.
- [ ] Future (post-2026 rule pack): review final promulgated 2027 KATA reform and transitions; do not extend 2026 rates or enable new rules until verified.

- [x] Document the distinct 2008 agricultural producer proportional-service boundary, add a confirmed-base diagnostic reference and fail-closed PDF review guard (SRV-18, [AGRICULTURAL-PRODUCER](AGRICULTURAL-PRODUCER.md)).
- [ ] Verify agricultural producer netting components, actual PDF base/divisor semantics, historical contribution regimes and independent amounts before automatic preparation.

- [x] Establish repeal of the reduced producer 6%-of-revenue pension award rule effective 2025-01-01; add full-year 2013–2019 netting comparison for confirmed eligible bases (ORD-30). No automatic selection or estimate.
- [ ] Verify authentic producer contribution/earnings fields (including legacy reduced figures), category-specific notional deductions and independent amounts; investigate partial-year and post-2019 treatment separately.

- [x] Document AM/EFO regimes including 2010 transition, add guarded daily benefit-base references (final AM schedule, fixed EFO and 2022–2026 percentage-based EFO), explicit source classification and blocking diagnostics (ORD-31, [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md)).
- [ ] Audit earlier AM schedules and exceptions, EFO/AM pension-specific deductions, recognised service and divisor days, historical ceilings and authentic base fields; obtain independent pension amounts before automatic preparation.

- [x] Add opt-in structural blocked-year probe to distinguish raw annual review warnings from actual automatic preparation failures (phase 101).
- [ ] Prioritise authentic-document blocker categories: historical conditional benefits, recognised insurance without reported earnings, historical sole-proprietor coverage, pre-1997 occupation rules and unmatched contractual records. Use locally inspected records and synthetic regressions; no private data in fixtures. Resume AM/EFO netting research after this investigation.
- [x] Add narrow historical GYES/wage exclusion-only baseline for 1998–2000 (FAV-06), and diagnose exact pre-1997 sole-proprietor monthly/daily aggregate guards without disclosing amounts.
- [ ] Verify unknown historical benefit labels, benefit-only/no-earnings coverage, historical included netting and disjoint pre-1997 mixed-income preparation; validate authentic outcomes before broadening.
- [x] Recognise historical unemployment and parenthesised GYES labels; support narrowly reconciled benefit-only exclusion (1990–1992, 1997–2000) and exact isolated partial-month sole-proprietor bases (1994–1996), FAV-07/ORD-32.
- [ ] Verify remaining real-document blockers: missing ordinary wages, sequential historical mixed income, concurrent historical benefit/wage/mandate treatment and unmatched insured contractual records. Validate the simplified estimate locally before extending historical included netting.
- [x] Document missing service/earnings evidence and half-coverage distinction; expose amount-free prepared-row coverage and interval diagnostics (phase 104, [MISSING-EARNINGS](MISSING-EARNINGS.md)). No new automatic omission or fallback.
- [ ] Reconcile missing service with official evidence separately.
- [x] Add an explicit local known-earnings-only development scenario for confirmed wholly missing pre-1997 ordinary employment earnings, with unchanged automatic guards and half-coverage requirement (phase 105, [MISSING-EARNINGS](MISSING-EARNINGS.md)).
- [ ] Verify authority treatment of unprovable actual wages before any public use or automatic fallback; exact remaining unknown benefit labels and partially covered historical income remain unresolved.
- [x] Support the exact broad historical unemployment service label in the existing 1990–1992 exclusion-only scenario, including specifically identified allowance earnings contained in the broad interval (FAV-08). Preserve subtype uncertainty and verify authentic preparation outcomes; included netting remains unresolved.
- [x] Add an explicit local 1996 sequential JENYI/JEL conditional scenario with disjoint insurance, per-row aggregate ceiling checks and transparent uncovered service days (ORD-33). Default automatic preparation remains blocked.
- [ ] Establish historical eligibility/primary status and the cause of uncovered company-member days; investigate concurrent mandate and GYES earnings and historical ceiling treatment separately before complete automatic calculation.

- [x] Add an explicit, narrow 1998 mixed wage/mandate/GYES development scenario with combined cap trace (ORD-34); can combine with earlier selected scenarios, default automatic guards unchanged.
- [ ] Verify actual mandate insurance, cap settlement, GYES interaction and independent pension calculation before enabling automatic preparation; resolve missing earnings and sequential JENYI/JEL assumptions. Maintain synthetic-only release gate.
- [x] Add local read-only annual input and intermediate-result audit for successful simplified PDF test scenarios (phase 109); no real-data oracle integration or release approval.

- [x] Add opt-in private local console expression for the already prepared simplified result, independent of the synthetic oracle ledger (phase 110); manual external comparison only, no automatic submission.
- [x] Record first user-reported exact final-amount match against MÁK from an authentic-document conditional scenario, without private financial data (phase 111, [ORACLE-TESTING](ORACLE-TESTING.md)). No independent validation of PDF assumptions, legal evidence upgrade or release approval.
- [x] Add a separately labelled conditional ordinary-detailed development comparison using identical accepted scenario inputs and existing documented mandate refinements (phase 112, [ESTIMATION-MODES](ESTIMATION-MODES.md)). Preserve simplified result and export; explicitly defer every favourable-benefit year and disclose retained annual assumptions. Authentic detailed output and interactive checks pending.
- [ ] Prioritise historical entrepreneur/mandate deduction refinements, GYES/GYED and unemployment included netting and legally required benefit grouping; verify historical contribution ceilings and missing amounts independently. Use synthetic fixtures, not a private pension history.
- [ ] Obtain the first complete detailed conditional calculation and independent evidence for its refinements. Resolve remaining conditional assumptions before fully automatic preparation; all existing public release gates remain in force.

- [x] Apply an assumed 10% personal deduction to already prepared isolated 1995 April–December sole-proprietor / 1996 JEL bases and the selected sequential 1996 JEL portion (ORD-35). Preserve simplified output and all service, cap and benefit assumptions. Independent historical detailed validation pending.
- [x] Apply an assumed standard 10% deduction to the separately identifiable mandate portion of the confirmed non-clipped mixed 1998 scenario (ORD-36). Disclose unknown working hours and the 36-hour health-contribution exemption; no allocation after clipping. Keep the simplified baseline and GYES exclusion.
- [ ] Verify the historical mandate exemption, cap settlement, other historical mandate periods, earlier entrepreneur windows and category-specific notional credits before broadening detailed treatment.
- [ ] Research historical GYES/GYED favourable netting and legally required grouping (including benefit-only periods and mixed 1998); do not infer missing benefit amounts or silently select an arbitrary favourable subset.
- [x] Add 1998–2000 GYES annual included-netting research candidates and read-only conditional comparison trace (BEN-05/FAV-09). Distinguish special historical tax reduction from exemption; record historical court evidence without importing the old award regime. No pension selection.
- [ ] Establish historical notional credit applicability, verify full amendment chain, resolve missing historical benefit bases and GYED/unemployment netting, and confirm legally required grouping before changing the detailed monthly result.
- [x] Add conservative gross upper-bound diagnostic for existing conditional comparison (FAV-10), with complete annual replacements and exact rational comparison; no benefit selection or changed pension results.
- [ ] Investigate legally defensible maxima for missing unemployment/GYED payments, including award-date transitions and exceptions, and tighten bounds using verified deductions only where necessary. Confirm grouping and authentic gross/day evidence before relying on any exclusion.
- [x] Add inverse gross thresholds, known-years aggregate and unresolved combined valorised-net budget to the existing benefit research diagnostic (phase 117, FAV-10); document pre-2000 GYED transition. Missing values and legal grouping remain unresolved, neither pension result changes.
- [x] Add an optional contribution-only tighter upper bound using existing reconciled 1998–2000 GYES research cases (phase 118, FAV-10), retaining the gross-only diagnostic, missing values and both monthly amounts. Document 1992–93 GYED earnings-base research without inventing a statutory 1997 ceiling.
- [x] Add separate hypothetical unemployment/childcare family upper-bound diagnostics with exact single-missing-year gross thresholds (phase 119, FAV-10). No legal grouping selected, no changed pension results; obtain current authority grouping evidence before relying on these scenarios.
- [x] Add conditional inverse 1997 notional-tax threshold and corresponding sufficient daily payment/75% earnings-base thresholds (phases 120–121, FAV-10). Document the preserved-rule amendment chain and 1997 general-ceiling sensitivity. No verified GYED ceiling, new tax classification, missing amount, grouping or pension selection.
- [x] Audit original and amended early unemployment earnings-reference rules and certificate evidence; add isolated missing early unemployment common daily gross threshold (phase 123, FAV-10). Do not reconstruct labour-law average earnings from annual registry totals; award/payment data, legal grouping and independent validation remain open.
- [x] Record phase 128 reassessment of the remaining detailed calculation gaps in [ESTIMATION-MODES](ESTIMATION-MODES.md); implement isolated historical reported-base standard-rate assumptions (ORD-37) using existing full-year windows only. Preserve simplified inputs/export, cap, service, coverage and benefit exclusions; synthetic regression only.
- [x] Phase 129 (ORD-38): extend isolated standard historical assumptions to existing 2009 H1 entrepreneur and 2010 post-January-10 mandate windows only; require complete matching sources within one window, no prorating, unchanged simplified calculation and release gates. H2 2009, early 2010 and sequential mixed categories remain open.
- [x] Phase 130 (ORD-39): extend historical standard-rate detailed assumption to complete disjoint company-member and mandate rows sharing a documented full-year rate in 1997–2004. Keep simplified input/export and all service and benefit assumptions unchanged.
- [x] Phase 131 (ORD-40): support complete disjoint company-member and mandate reported bases with different documented standard rates in 2011/12; aggregate and round separately by regime, then one annual tax calculation. Preserve simplified inputs, export and release gates.
- [x] Phase 132 (ORD-41): extend standard mandate deduction to complete non-clipped concurrent wage/mandate bases in 2011/12. Explicit unknown 2011 hours/exemption and 2012 payment transition; unchanged simplified input/export, service and release gates.
- [ ] Next ordinary-income milestone: assess earlier distinct concurrent bases with historical 36-hour exemptions and any unresolved cap allocation or component rounding; resolve remaining 2009/2010 transition windows separately. Keep unsupported cases explicit; do not infer payment dates or historical payroll.
- [ ] Seek independent detailed calculation evidence and missing historical ordinary/benefit records and authoritative favourable grouping. Do not treat phases 116–127 research diagnostics as resolution; all existing release gates remain open where previously outstanding.
- [x] Phase 133 (ORD-42): reuse standard nonemployee rates for matched non-clipped concurrent wage/mandate in 1997–2004; disclose unresolved 36-hour health exemption and payment transition; unchanged simplified input/export, service and release gates.
- [x] Phase 134 (ORD-43): document standard insured mandate rates in 2005–2009, including the Tny 22(7) pension-specific 2006 override; reuse isolated reported-base refinement and shared reviewed windows. No concurrent/sequential extension or entrepreneur transition resolution; existing release gates remain open.
- [x] Phase 135 (ORD-44): reuse standard insured mandate rates for complete non-clipped concurrent wage/mandate in 2005–2009, including 2006 statutory health override and exemption-change disclosures. Preserve 2010 fallback, simplified input/export, service, benefit exclusions and release gates.
- [x] Phase 136 (ORD-45): support the 2006 standard isolated entrepreneur common-base window at 17.1%, applying the Tny 22(7) health override and unchanged 4% entrepreneur levy. Preserve mixed cases, 2009 H2 fallback, simplified input/export and release gates.
- [x] Phase 137 (ORD-46): extend existing sequential distinct-rate company-member/mandate assumption to full-year standard windows 2005–2008, including 2006 statutory health override. Keep 2009/2010 fallback, simplified inputs/export, service, benefit exclusions and release gates.
- [x] Phase 138 (ORD-47): support complete disjoint wage/mandate bases for 1997–2009 and 2011–2012 with unchanged aggregate ceiling, simplified employee rate and detailed separate standard rates. Disclose mixed proportional-service fallback; retain 2010 block and release gates.
- [x] Phase 139 (SRV-20): conditionally calculate separate amount-specific service for exactly matched disjoint wage and mandate intervals in 1999–2009 and 2011–2012; both modes/export share the revised amount-years. Preserve earnings, divisor, entitlement and coverage; disclose unsupported shapes, ordinary assumptions and outstanding independent grouping/rounding validation. No concurrent grouping or release approval.
- [x] Phase 140 (SRV-21): extend isolated exactly matched mandate proportional service to 1999–2012, including already prepared 2010 bases independently of contribution netting. Preserve earnings, coverage, divisor and entitlement; retain unresolved source/early/late fallbacks and release gates.
- [x] Phase 141 (SRV-22): extend isolated exactly matched ordinary mandate proportional service through 2025, including unsplit 2020 bases independent of netting. Keep employee floor separate; document the distinct 2026 long-term mandate regime without enabling it. Synthetic tests only; release gates unchanged.

- [x] Phase 143 (SRV-24): verify original 1998 minimum-wage decree in NJT and extend exactly matched isolated 1998 mandate service; sector applicability and mixed/2026 fallbacks unchanged.
- [x] Phase 142 (SRV-23): audit original pre-Tbj ordinary mandate classification and proportional service, extend exactly matched isolated 1997 mandate service. Original 1998 wage decree still unresolved (MW-01); retain 1998, mixed and 2026 fallbacks. Synthetic tests only; release gates unchanged.

- [x] Phase 145: recover and audit selected original legislative sources via NJT direct links and repeal chains; update MW-01 and BEN-03 and record unresolved effective versions and archive requests in [PRIMARY-SOURCE-AUDIT](PRIMARY-SOURCE-AUDIT.md). Documentation only; no legal or numerical release-gate change.
- [x] Phase 146: catalogue locally retained NJT exports, verify exact bytes and document dated unemployment checkpoints and provisional GYED/PIT versions. No runtime or calculation change; [local source archive](legal-sources/README.md).
- [ ] Next: review the narrow sequential wage/mandate proportional-service scenario for 1997–1998 against SRV-20/23/24 and the recovered general minimum-wage evidence; keep pre-Tbj eligibility, sector exceptions and independent grouping validation explicit.

- [x] Phase 147 (FAV-10/BEN-04): inspect archived 1996 maternity/GYED branches and 1997 PIT exemptions, add conditional remaining taxable gross thresholds for partially documented isolated full-year 1997 GYED. No verified universal cap, inferred payment, new deduction or pension selection.
- [x] Phase 148: archive 1997-01-01 and 1997-12-31 consolidated 1975 II; audit GYED contribution-base exclusion and add narrow confirmed early unemployment contribution-only windows. No automatic netting.
- [ ] Confirm NJT-06/07 effective intervals, complete 1991 tax classification and historical benefit payment/base semantics and independent grouping validation.
- [x] Phase 149: archive dated 1991 and year-end 1997 PIT texts, audit monthly versus notional credits, add conditional conservative 1991-only tax sensitivity to the partial unemployment family threshold (BEN-04/FAV-10). No automatic netting, inferred payments or changed pension results.
- [x] Phase 150: catalogue missing 1991 PIT snapshot and original/year-end 1992 PIT versions; confirm explicit 1992 ordinary unemployment tax classification and add a conditional leap-year annualised tax-bound diagnostic (BEN-04/FAV-10). No automatic netting or pension change.
- [ ] Recover original/effective 114/1988 MT and dated Flt award rules to audit statutory benefit ceilings, continued awards and exceptions; clarify actual benefit classification and payment records before full included-benefit netting.

- [x] Phase 153 (FAV-10): distinguish passing aggregate from all independently passing complete annual upper bounds; add independent conditional early unemployment remaining-day thresholds with no cross-year headroom. No legal grouping, missing amounts, pension change or release approval.

## Product usability and retirement planning (phase 154 onward)

Prioritise the applicant workflow and practical usefulness over further
historical edge-case research. Earlier open items remain open, not resolved
or waived; defer the 1997–98 sequential service investigation and missing
historical benefit reconstruction until evidence or material discrepancies
justify returning to them. All synthetic-only and statutory release gates
above remain in force.

- [x] Phase 154: overview-first PDF test results, collapsed calculation details,
  separate expert diagnostics and conditional scenario actions; preserve both
  estimates, explicit blockers and assumptions. No calculation changes.
- [x] Phase 155: concise import coverage/service summary, visible supported
  combined conditional test with explicit one-click acceptance of visible assumptions, separate blocking,
  bidirectional and potential favourable benefit messages. No rule changes.
- [x] Phase 156: separate recent ordinary employment test (2025–26, whole months
  in document-external calendar years, one continuous relationship), with wage/hour
  changes, annual aggregation, proportional service, and explicit uncovered days.
  Same-year PDF merges, partial months, multiple relationships and benefits remain
  unsupported; no future rule pack or public release approval.
- [ ] Phase 157: planned retirement preview (2027 date, employment through 2026,
  assumed 2027 service days without earnings implemented); future wage and
  benefit amounts, eligibility and partial months remain deferred.
- [x] Phase 158: explicitly hypothetical future valorisation scenario with editable
  growth assumption and unchanged 2026 final-stage mechanics; never
  label forecast factors official or enable an unverified award-year rule pack.
- [x] Phase 159: explain baseline, supplements and forecast sensitivity; three
  hypothetical wage-growth scenarios (central ±2 percentage points, clipped
  at supported bounds), separate simplified attribution, visible uncovered
  employment days. Historical and legal uncertainty remain outside the range.
- [x] Phase 160: prioritise the retirement forecast, move the 2026 supplemental
  comparison behind an optional disclosure, prevent cutoff errors before the
  action, shorten visible explanations, and improve mobile layouts and keyboard
  access to the forecast table. No numerical changes.
- [x] Phase 161: one prominent simplified amount, optional detailed comparison
  and scenario table, plain-language Hungarian labels and shorter visible
  warnings without removing uncertainty or changing numerical rules.
- [ ] Follow-up: verify the phase 160–161 layout and interactions in real browsers
  (including narrow screens, keyboard and screen reader), audit network and
  reset behavior, and reassess independent legal validation and public release
  gates separately.

- [x] Phase 162 (research first step): amount-free EKHO ratio corroboration in blocked-year probe; no change to preparation. See [EKHO](EKHO.md).

- [x] Phase 163: compare both EKHO reporting hypotheses independently (3.9% and 15%) in the private probe. No automatic preparation or legal evidence promotion.

- [x] Phase 164: explicit conditional 2015–2021 EKHO scenario for fully
  matched ordinary employment plus distinct concurrent full-rate EKHO records.
  Shared hypothetical netting, no extra days, blocked MÁK prefill, local
  availability probe. See [EKHO](EKHO.md). Independent official validation,
  mixed earlier years, other blockers and public release remain open.

- [x] Phase 165: opt-in 2002–2003 distinct-payment overlapping wage scenario,
  unique paid days and unchanged aggregate below the existing cap. Default guard
  and release restrictions unchanged; see [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md).
  Actual payment identity, allocation and independent validation outstanding.

- [x] Phase 166: privacy-safe PDF probe failure stages; no calculation changes.
- [x] Phase 167: conditional 1997/1998/2006 concurrent mandate bases under
  full-year recognised ordinary employment, separate standard rate in the
  detailed scenario, unchanged shared cap and unique days. Default guard
  and private MÁK export restriction retained. See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md).
  Actual eligibility, exemptions, payment identity and cap allocation remain
  unverified; independent validation and public release gates unchanged.
- [x] Phase 168: conditional capped 2009 ordinary wage and reconciled explicit
  unpaid leave, unchanged gross below reduced daily ceiling and preserved
  recognised service. No above-cap or low-pay extension; default guard, private
  prefill restriction and release gates unchanged. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).
- [x] Phase 169: conditional 2014 EKHO with overlapping ordinary wage records,
  distinct-payment assumption, unique days and existing uncapped netting.
  See [EKHO](EKHO.md) and [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md).
  2011–13, official netting and independent validation remain open.
- [x] Phase 170: conditional 2007 unidentified absence alongside explicit unpaid
  leave, exact service deficit reconciliation, unchanged gross below reduced
  cap and preserved recognised service. No parser reclassification; default
  guard, private prefill restriction and release gates unchanged. See
  [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md). Actual absence type and independent
  legal/numerical validation remain outstanding.
- [x] Phase 171: conditional 2004 mandate with exactly reconciled unidentified
  non-earning absence, no mandate overlap with absence, reduced shared cap,
  preserved recognised service and existing separate standard deductions.
  See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md). Default guards,
  private export restriction and release gates unchanged; legal classification,
  actual eligibility and independent validation outstanding.
- [x] Phase 172: opt-in 2010 combined wage/bonus, other-work and reconciled
  unpaid leave scenario, explicit post-Jan-10 payment assumption and no
  added earning days during leave, reduced shared cap, unchanged service.
  See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md). Actual payment
  provenance, insurance, leave-day ownership and independent validation
  remain open; public release gates unchanged.
- [x] Phase 173: amount-free first-failed-guard diagnostic for conditional
  2010 mandate preparation; no calculation or release-gate change.
  See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md).
- [x] Phase 174: extend conditional 2010 mixed income preparation to an
  unexplained recognised-day deficit, explicitly assume non-earning days,
  retain stricter wage minimum and conservative mandate/annual cap checks,
  disclose the deficit locally before/after opt-in. No inferred dates or
  service changes; default guard, private export restriction and release
  gates unchanged. See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md).
- [x] Phase 175: conditional 2013 EKHO with overlapping wages and explicit
  unpaid leave, assuming no qualifying earnings on the documented leave days
  in concurrent relationships; preserve recognised service and subtract the
  exact leave days once from the divisor. See [EKHO](EKHO.md). Default guard,
  prefill restriction, independent validation and public release gates unchanged.

- [x] Phase 176: restricted conditional capped 2012 EKHO with partial insurance,
  reported absence reconciliation, original-base ceiling screens and safe
  failure diagnostics. See [EKHO](EKHO.md). Default guard, MÁK prefill
  restriction, independent validation and public release gates unchanged.

- [x] Phase 177: opt-in 2011 combined EKHO and other-work income, overlapping
  wages and exact unpaid leave. Separate detailed mandate deductions, one
  annual tax, reduced original-base ceiling check and amount-free failure
  diagnostic. Preserve recognised service and default blocks; independent
  legal and official amount validation and all public release gates remain.


- [x] Phase 178: correct conditional EKHO ratio corroboration for exact
  whole-forint rounding on small bases; retain bounded aggregate tolerance,
  unambiguous rate match, all other guards and existing release gates.
  See [EKHO](EKHO.md).
- [x] Phase 179: opt-in 1993 salary-shaped JENYI with exact ordinary sickness
  intervals, reduced hybrid aggregate ceiling, unchanged recognised service,
  safe failure diagnostics and one-click conditional offer. See
  [PRIMARY-OCCUPATION](PRIMARY-OCCUPATION.md). Partial capped months and excess
  earnings remain blocked; independent validation and release gates unchanged.
- [x] Phase 180: allow restricted opt-in 1993 sickness partial-month aggregate
  ceiling screening; disclose the assumed partial-month limit and preserve all
  other paths, service and default blocks. See PRIMARY-OCCUPATION. Actual
  monthly settlement and independent validation remain open.

- [x] Phase 181: local two-mode annual reconciliation and strict MÁK helper compatibility check; add independent synthetic ordinary-form control as a pending observation. No rule or release-gate changes. See ORACLE-TESTING.
- [ ] Obtain independent EKHO pension-specific netting evidence and validate the conditional combined histories against authority calculations; an ordinary-form control cannot establish special-regime correctness.

- [x] Phase 182: record the observed synthetic ordinary-control match; document competing EKHO netting interpretations and a synthetic discriminating question. Independent EKHO numerical evidence still outstanding. No release-gate changes. See ORACLE-TESTING and EKHO.

- [x] Phase 201: agricultural cooperative historical reporting and two date
  boundaries; amount-free source-period diagnostic, retaining category evidence,
  recognised service and calculation blocks. See AGRICULTURAL-COOPERATIVE.
  Modern PDF mapping, earnings selection, netting and divisor remain unresolved.

- [x] Phase 202: reconstruct intervening R. §99 amendments and document
  historical versus modern paid-sick-leave and tax-period rules. Exact
  1996-12-31 consolidation remains to be obtained; no runtime changes.
  See AGRICULTURAL-COOPERATIVE.

- [x] Phase 203: archive and audit the exact 1996-12-31 consolidation;
  confirm reconstructed R. §99 and primary-occupation rules, distinguish
  recognised service, coverage, divisor and tax period. Documentation
  only; calculation guards and public release gates unchanged.

- [x] Phase 204: add amount-free post-1992 cooperative source-shape screen,
  compare reported salary and contribution base without summing them, retain
  all calculation blocks. See AGRICULTURAL-COOPERATIVE.

- [x] Phase 205: restricted opt-in 1994–96 cooperative regular-income
  scenario, arithmetic corroboration, explicit simplified deduction fallback,
  amount-free availability flag and official-form export guard.
- [x] Phase 206: trace historical Flt employment definition and employee levy
  amendments; retain phase 205 assumption pending consolidated 1994–96 texts
  and independent subtype evidence. Documentation only.


- [x] Phase 207: document a Firefox bookmarklet for version-specific NJT
  PDF filenames; no calculator or archive integrity changes.
- [x] Phase 208: archive three requested Flt consolidated snapshots and
  validity screenshots; verify §§41 and 58 and relevant amendment notes.
  Retain the conditional cooperative fallback and all release gates;
  investigate historical reporting subtype evidence next.

- [x] Phase 209: inspect historical TENYI/JENYI reporting instructions and
  the 1997 register transition; identify the official legacy reporting
  software as a potential source of subtype metadata. Keep the cooperative
  conditional scenario and release guards unchanged.

- [x] Phase 210: statically extract original ONYF manuals from the official
  framework installer; identify 8892, TBJAR96 and later NYENYI code
  namespaces, verify cooperative subtype codes 15/16 and the limits of
  TBJAR96. Archive selected manuals locally; no runtime or gate changes.

- [x] Phase 211: preserve explicit cooperative employment and enterprise-like
  wording as bounded source hints, separate generic and agricultural evidence,
  expose hints in local source inspection and amount-free diagnostics; retain
  all calculation and release guards.

- [x] Phase 212: inspect original TBJAR96 earnings and contribution field
  semantics; distinguish maximum/minimum bases and combined payable
  contributions from actual pension income. Separate legacy JEL/JENYI
  column-group checks in the amount-free blocked-year probe, retain all
  preparation and release guards.

- [x] Phase 213: inspect original 8892 record definitions and actual reporting
  interval; document annual earnings, mandate intervals, payment-only code
  99 and dated/count-only absences. Add reverse earnings-to-insurance
  calendar coverage to the local blocked-year diagnostic, without changing
  calculation or release gates.

- [x] Phase 214: document statutory post-termination contribution liability,
  attribution and the separate pension-year/earning-day question. Add
  regression coverage for unmatched payments and zero-day annual netting;
  retain all calculation and release guards.

- [x] Phase 215: trace the historical bonus-only award-year exception and
  current divisor guidance; add isolated synthetic official-form probes
  outside the supported calculation ledger. Keep zero-day guards intact;
  independent results pending.

- [x] Phase 216: record four screenshot-supported synthetic zero-day oracle
  outcomes; independently reproduce both controls and preserve statutory
  rejection of positive zero-day rows. No runtime or release-gate changes.

- [x] Phase 217: verify existing positive-day irregular-payment netting,
  compare NAV 2508 reporting guidance and add a narrow later bonus source
  shape diagnostic for 2021–25. Preserve unmatched-payment preparation and
  zero-day guards; no calculation or release-gate changes.

- [x] Phase 218: inspect original TBJAR96 and NYENYI import replacement,
  deletion and repeated export workflows; document the limits of historical
  relationship serials and add source-order/serial regression tests. Retain
  overlap and unmatched-payment guards and all release gates.

- [x] Phase 219: refocus active roadmap on applicant-visible coverage,
  legislation and available PDF evidence. Add a local aggregate coverage audit
  comparing default and all existing conditional engine paths, including
  incomplete wage scenarios and deferred benefits. No rule or gate changes.
  Authentic-document coverage has not been measured at this checkpoint.

- [x] Phase 220: recognise the exact three-footnote administrative closing
  page variant after a closed ruled earnings table. Synthetic positive and
  negative regressions; fresh local anonymised documents remain parseable.
  Original-document verification pending; no calculation or release changes.

- [x] Phase 221: replace exact closing-page wording with a closed earnings
  table boundary and continuation-aware trailing-page checks. Support footer
  text below the table or spanning adjacent administrative pages. Keep structural
  review for possible additional data and incomplete table geometry. Phase 220
  confirmed by the applicant on the original 20-page layout; both fresh local
  anonymised documents have unchanged extraction and coverage in Phase 221.
  Original-document verification of the generalised boundary remains pending.
  No calculation or release changes.

### Phase 222 — exact unpaid leave with 2000 wage and bonus

Extend the existing conditional historical unpaid-leave preparer to the
2000 full-year shape, retaining a distinct taxable bonus and checking the
combined amount against the reduced daily ceiling. See PARTIAL-INSURANCE
and LEGAL-EVIDENCE. No new statutory engine rules or release gate changes.

### Phase 224 — conditional nested 2019 wages

Extend the existing overlapping-wage scenario to the observed uncapped
2019 structure with two fully recognised adjacent wage anchors and a
strictly nested third wage row. Preserve the explicit additive-payment
assumption, unique earning days, service and export guards. Local
anonymised coverage improves from one to zero remaining blockers with all
scenarios enabled; automatic preparation remains blocked. See
OVERLAPPING-EARNINGS and ORD-27. No new statutory engine rule or release
approval.

### Phase 225 — preparation architecture generalisation

Audit the whole-year preparation branches and their date/shape restrictions.
Extract common structural source checks, calendar geometry and date/money
validation; consume the existing fixed EFO reference rather than duplicate its
rates. Test unobserved years without broadening legal eligibility. See
[PREPARATION-ARCHITECTURE](PREPARATION-ARCHITECTURE.md) for the incremental
migration and test plan. Existing calculations, consent and release gates
remain; composable component decisions are the target, not yet implemented.


### Phase 226 — independent review and preparation contracts

Apply PREPARATION-HANDOFF's three findings: synthetic contributor acceptance
criteria, assumption-and-source-specific confirmations and whole-cell monetary
accounting per alternative. Expose a scoped acceptance path through existing
preparation/estimate entry points, preserve legacy year-only UI/CLI callers,
and test independently confirmed rules through complete synthetic careers.
Introduce a field-accounting validator and compare a synthetic ledger against
existing prepared annual values; runtime component aggregation is still pending.
No legal evidence upgrade, calculation coverage increase or release-gate change.

### Phase 227 — first general ordinary absence migration

Separate interval/count reconciliation from the 2013–2019 uncapped ordinary
income adapter. Aggregate wages and bonuses via the monetary ledger at runtime;
retain source contributions as corroboration, not earnings. Reconcile service
and divisor independently; count-only absence with full-period minimum covered
by regular pay needs no fictional dates. Reject ambiguous ownership, conflicting
service, unknown low-pay reference or unresolved bonus/service treatment. Test
complete invented careers in every year of the window, including partial and
leap years, and legacy parity. Other monetary regimes and clean exact/full-year
sickness remain on existing paths. No release-gate change.

### Phase 228 — general early ordinary absence preparation

Shared historical gross-cell mapping between review and runtime ledger;
combine the pre-ceiling monetary adapter with reusable absence reconciliation
for all 1988–1991 income years. Fully recognised cross-year insurance can be
sliced without guessing dates; no proportional-service reduction before 1997.
Synthetic full-career tests and private coverage check, with no change to the
statutory engine or release gates. See SICKNESS-ABSENCES and PREPARATION-ARCHITECTURE.

### Phase 229 — general daily-ceiling ordinary absence preparation

Extend the existing ordinary ledger and absence geometry across the
1994–2012 daily-ceiling income interval, using a distinct, record-scoped
conditional assumption. Derive ceiling days separately from recognised and
divisor days; check whole regular/bonus gross against the annual limit,
without allocating excess. Preserve the existing historical low-pay guard,
2000/2009 legacy numerical results, the 2007 unclassified-absence guard
and the public release restrictions. Integrate scoped acceptance in the
local review UI and amount-free coverage audit. Synthetic end-to-end cases
span every income year, partial periods, count-only and exact absence,
cap boundaries, multiple exact absences, independent acceptance and
malformed/ambiguous evidence. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md).

- Phase 230: general ordinary absence transition-ceiling component for 1992–93; preserves money under a conservative per-bucket bound, count-only handling within homogeneous uncapped/daily periods, scoped confirmation, source ledger and local diagnostics. No new historical rates or independent official results; existing adapters and release gates retained.

- Phase 231: modern ordinary absence preparation (2020–2026 income, 2026
  award), using the existing monetary ledger and a reusable monthly-floor
  screen. Distinguish the July contribution transition and September floor;
  no inferred monthly allocation or uplift. Explicit scoped confirmation,
  trace and UI support, synthetic generalisation and negative tests. No
  independent official results or release-gate change.

- Phase 232: first disjoint ordinary relationship composition in the uncapped
  1988–91 and 2013–19 absence preparation regimes. Reuse relationship-level
  reconciliation, account for every annual monetary cell once, preserve
  recognised service, and reject unresolved ownership or low-pay aggregation.
  Shared-month minimum bound and complete synthetic estimation tests; legacy
  clean paths, shared caps/floors, concurrent rules and release gates unchanged.

- Phase 233: extend disjoint ordinary absence preparation to the 1994–2012
  daily ceiling regime. Reuse matched relationship evidence and the full
  annual ledger; defer the cap to annual aggregation, preserve gross below
  or at the combined ceiling and reject excess without allocation. Retain
  record-scoped acceptance, historical evidence restrictions, service guards
  and legacy paths; synthetic complete careers across all 19 years.

- Phase 234: compose disjoint ordinary absence components for 2020–2026.
  Evaluate monthly floor evidence per relationship, preserve local traces,
  propagate an unresolved aggregate fallback, and retain shared-month
  service guard, annual ledger/netting and scoped acceptance. No new uplift
  or low-pay composition, legal evidence promotion or release-gate change.

- Phase 235: compose disjoint ordinary absence components in the 1992–93
  transition, using shared monthly and daily allocation bounds with explicit
  conditional source attribution. Preserve uncapped amounts, original gross,
  pre-1997 service and single-source behaviour. No partial monthly allocation,
  new rates, independent official result or release-gate change.

- Phase 236: compose independently accounted EFO bases with disjoint ordinary
  employment components in the uncapped regime (2013–2026). Reuse dated
  statutory references, shared minimum/floor checks and annual ledger; require
  separate scoped EFO and monthly-floor assumptions. Retain legacy adapters,
  explicit unresolved EFO netting and independent EFO-day/ceiling restrictions.

- Phase 237: extend uncapped EFO composition to independently recognised
  EFO-only and between-job intervals. Require exact disjoint source pairing,
  preserve statement service, and separately scope the provisional additional
  divisor-day interpretation. Retain the EFO netting fallback, source ledger,
  monthly-floor guards and capped-period restriction. Synthetic tests only
  for the new source shape; no independent award or release-gate change.

- Phase 238: compose qualifying fixed-base EFO from August 2010 through
  2012 with ordinary earnings. Separate ordinary gross/ceiling days from
  the EFO pension base/divisor days, retain scoped cap interpretation and
  the existing netting and independent-day assumptions. Validate explicit
  capped EFO subset in both estimation modes; no ordinary excess allocation,
  pre-August 2010 migration, independent official result or release change.

- Phase 239: verify the ordinary versus special-levy distinction in April–July
  2010 EFO. The special benefit base is paid net wages, not the later daily
  amount. Expose date-reference windows and test the unresolved boundary
  end to end; retain source-classification and netting guards. Defer further
  migration of this short regime pending usable source evidence. No new
  numerical preparation or release change.

- Phase 240: recheck Tny §§4,22, Vhr §15 and Efo §§8–10; no explicit
  pension-specific EFO deduction resolved. Extract the existing annual tax
  stage and quantify synthetic sensitivity to hypothetical deduction rates
  without changing either estimate. Document a targeted authority question;
  no independent validation or release-gate change.

## Phase 241 — composable mandate preparation

First uncapped old-Tbj mandate component (2013–2019); reuse ordinary absence
components, monetary ledger, scoped acceptance and existing standard rates.
No extra divisor or service days from unmatched mandate earnings. See
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md#phase-241--composed-ordinary-employment-and-mandate-20132019).

## Phase 242 — modern mandate composition

Extend phase 241 to 2020–2026, separate timing and ordinary-floor scopes,
preserve annual tax and independent ordinary floor checks. Retain the
explicit long-term mandate boundary. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md).

## Phase 243 — historical mandate composition

Extend the independent mandate monetary component across 1997–2012 using
shared annual ceiling aggregation, standard deduction references and separate
scoped eligibility, cap and historical-standard assumptions. Do not infer
36-hour exemptions or allocate above-cap income. January 2010 boundary and
legacy adapters preserved. See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md).

## Phase 244 — independent mandate earning days and amount service

Extend composed mandate preparation to matched disjoint recognised mandate
periods, including mandate-only years, with independently reconciled divisor,
cap and proportional-service evidence. Require separate record-scoped service
acceptance, preserve entitlement and legacy paths. See
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md).

## Phase 245 — independent pre-1997 mandate preparation

Extend composed preparation to disjoint fully recognised ordinary mandates
from March 1992 through 1996, with a separate main-occupation assumption,
conservative per-source/annual cap checks, no proportional service reduction,
and an explicitly assumed standard 10% mandate deduction. Earlier and
concurrent historical mandate cases remain blocked. See
[CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md#phase-245--independent-primary-occupation-mandates-march-19921996-d).

## Phase 246 — early independent mandates

Extend conditional disjoint primary-occupation mandate composition to
1988–February 1992, using the documented 10% standard pension deduction
before the health/pension split. Keep uncapped early earnings distinct from
capped later 1992 earnings, reject a single crossing mandate envelope,
and preserve scoped assumptions, full recognised service and annual tax.
See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md#phase-246--independent-primary-occupation-mandates-1988february-1992-d).
Concurrent pre-1997 and long-term mandate composition remain open.

## Phase 247 — conditional historical secondary mandate exclusion

Extend mandate composition to the full statutory working-time primary-wage
hypothesis before 1997, using an explicit excluded monetary-cell decision,
separately scoped confirmation, and unique service-day reconciliation.
Retain existing independent components and cap screens; no extra divisor or
service days and no deductions on excluded income. The UI displays the
excluded base. See PRIMARY-OCCUPATION and CONCURRENT-CONTRIBUTIONS phase
247. Part-time supplementation, competing or partially overlapping
occupations, unverified exemptions and real historical payroll reconstruction
remain unresolved; do not turn these into mandatory applicant questions.
Next planned regime: separately registered long-term mandates from 2026.

### Phase 248 — Long-term mandates from 2026

Add a distinct exact label and conditional reported-base component with
standard unified netting, full recognised amount-service, aggregate
floor screening and separate scoped acceptance. Compose with absence-free
fully recognised wages (including overlap) and disjoint ordinary mandates;
keep unverified monthly uplifts, exceptions, missing bases, ambiguous
registration and overlapping mandate records unresolved. See
[CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md#phase-248--separately-registered-long-term-mandates-2026-conditional-d).
Synthetic tests only; no release-gate change. Next planned regime: general
EKHO composition.

### Phase 249 — general uncapped EKHO composition, first migration

Replace year-specific shape selection for the newly covered ordinary-paid-day
subset with a reusable EKHO original-base component and shared source ledger.
Aggregate before converting to pension gross; use the existing annual netting
hypothesis for 2013–2021 and distinct record-scoped acceptance including any
ordinary monthly-floor fallback. Extend UI and amount-free coverage audit;
preserve legacy adapters and the official-form restriction. See [EKHO](EKHO.md).
Next: audit 2022–2026 and earlier capped EKHO windows, then cross-regime
composition. No independent validation or release-gate change.

### Phase 250 — later uncapped EKHO composition

Audit the 2022–2026 full-rate individual EKHO provisions and distinguish
payer-side relief. Extend the existing scoped preparation, annual netting
and amount-free ratio diagnostics through the supported 2026 award year.
Retain all phase 249 limitations and provisional netting. Synthetic
regressions for new years, transitions, partial periods and rejection
boundaries. Next: capped 2008–2012 EKHO. No release-gate change.

### Phase 251 — historical capped EKHO composition

Extend conditional ordinary-paid-day EKHO composition back to 2008 with
original-base annual and interval ceiling checks, a distinct historical
assumption scope, and defensive alternate-rate rejection. Preserve the
legacy 2011–2012 shapes and the 61%/5.5% provisional calculation. Extend
arithmetic-only diagnostics and regressions. See [EKHO](EKHO.md). Next:
original 2006–2007 regime. No independent validation or release-gate change.

### Phase 252 — original EKHO regime

Extend conditional wage-plus-EKHO composition to 2006–2007 with 50% gross
conversion, half-original-base ceiling screening, 4%/15% corroboration
and explicitly provisional 4% deduction on converted gross. Share regime
parameters with annual netting; retain later results, scoped confirmations,
conservative evidence guards and private export restriction. Update the
amount-free diagnostics, Hungarian explanations and synthetic boundary tests.
Evidence D and release gates unchanged. Independent EKHO service and mixed
special regimes remain pending.

### Phase 253 — independent EKHO divisor days

Extend conditional wage-plus-EKHO composition to separately recognised,
disjoint EKHO insurance/earnings pairs, with full recognition and a conservative
converted-gross minimum check. Require an independent source-scoped assumption
for paid days and full amount-service; retain the authority's recognised total.
No inference of days from earnings alone. Preserve the existing conversion,
netting, cap and release gates. See [EKHO](EKHO.md). Next: remaining independent
EKHO source shapes if supported by evidence, then cross-regime composition.

### Phase 254 — overlapping EKHO insurance periods

Extend conditional separate EKHO periods to fully recognised overlaps with
ordinary wages using the existing unique-service proof. Require separately
scoped paid-days confirmation, count only uncovered EKHO days additionally,
and retain explicit recognised/overlap/additional day traces. Preserve
same-family overlap, absences, ambiguous payments and low-base restrictions.
Historical caps use the unique divisor, and annual netting is unchanged.
See [EKHO](EKHO.md). Evidence D and release gates unchanged. Next: cross-regime
composition, with EKHO-only and other evidence-dependent service cases open.

### Phase 255 — uncapped cross-regime monetary composition

Compose any two or three mandate/EFO/EKHO monetary components with ordinary
wages through one ledger, one EKHO conversion and the shared annual tax
engine. Cover 2013–2026, excluding 2020 mandate timing and long-term
mandates; support EFO plus EKHO in 2020. Preserve baseline/detailed
mandate rate separation and the EFO/EKHO provisional netting. Payment-only
special records cannot add service or divisor days; require fully paid
ordinary relationships and individual family scopes plus distinct-payment
and applicable monthly-floor confirmation. Add UI, amount-free availability,
coverage-audit and private export checks. No change to historical caps,
independent periods or existing adapters. Evidence D/U, release gates
unchanged. Next: 2020 mandate attribution and capped cross-regime composition,
then reconcile separately recognised periods before retiring adapters.

### Phase 256 — 2020 cross-regime mandate transition

Extend the phase 255 orchestrator to separately dated ordinary mandate
records in 2020 with the phase 242 timing hypothesis. Preserve simplified
18.5% netting; detailed netting applies 17% to the aggregate H1 mandate
subset, including when EKHO is present. Retain one annual PIT calculation,
unique wage days, separate record-scoped timing/family/floor confirmations,
and reject crossing records. Add Hungarian timing explanation and tests.
Evidence D/U and release gates unchanged. Next: capped cross-regime years.

### Phase 257 — historical capped mixed regimes

Extend cross-family composition to 2006–2012 using the existing historical
mandate, EFO and EKHO rules. Verify the shared annual ceiling once in
preparation and again in netting, excluding EFO and applying the original
EKHO base fraction (50% before 2008, 100% thereafter). Preserve the
conservative EKHO envelope screens and historical standard mandate rates,
including the 2010 Jan 11 boundary. Add a scoped cap assumption, explicit
engine guard, UI explanations and synthetic boundary/combination tests.
Evidence D/U and release gates unchanged. Next: independent mixed periods.

### Phase 258 — disjoint independent mixed periods

Compose separately recognised mandate, EFO and EKHO periods with ordinary
wages through the existing ledger. Require exclusive matching full records
and separate family day assumptions; retain the authority's entitlement
service total, reduce amount-service only for one eligible low mandate,
exclude independent EFO days from the ordinary historical cap. Annual
netting validates the explicit cap-day difference and retains the original
EKHO base check. Preserve timing, ordinary floor, overlap, absence and
release/export restrictions. Evidence D/U, no new rates or independent
validation. Next: long-term mandate integration and remaining overlap cases
before retiring adapters.

### Phase 259 — long-term mandate mixed composition

Extend the phase 258 path to 2026 registered long-term mandates, with
separate exact matches and scoped reported-base acceptance. Reuse the
standalone floor screen; retain full recognised amount-service for the
long-term period and ordinary mandate reductions separately. Aggregate
money once, preserve existing tax engine and release gates. Cover mixed
family combinations, partial/full months, multiple distinct mandates,
missing evidence, pre-2026 and overlap rejection, dispatcher/UI/audit
integration. See CONTRACTUAL-ELIGIBILITY and LEGAL-EVIDENCE phase 259.
Next: overlapping recognised periods in mixed composition.

### Phase 260 — overlapping mixed-regime insurance periods

Generalize phase 258–259 matched recognised periods across distinct
categories. Reconcile the authority's unique service total, require
exact paid-envelope matches and separate record-scoped overlap acceptance.
Reuse the reviewed divisor with two unions (all matched periods and
non-EFO periods), including historical cap boundaries and triple overlaps.
Preserve full amount-service screens for overlapping ordinary and EKHO
relationships, ordinary disjoint reductions, long-term floor treatment,
2020 timing, and existing EFO hypotheses. Reject ambiguous owners, missing
matches, same-category overlaps and low overlapping ordinary bases. Add
annual trace, Hungarian explanation and synthetic integration regressions.
No new legal values, authentic/official validation, or release permission.
Next: audit remaining legacy adapters against the component architecture
before removing any of them (see LEGAL-EVIDENCE phase 260).

### Phase 261 — legacy retirement readiness

Add explicit synthetic legacy-versus-component comparisons and preserve
legacy-only cases across all ten conditional assumption families. Common EFO,
EKHO, historical mandate and exact leave fixtures produce equal calculations,
not necessarily equivalent evidence. Document legacy-only payment/absence
shapes, the mandate cap-screen discrepancy and the stricter ordinary-wage
minimum screen. No production calculation changes, adapter deletion, new
legal rule or evidence promotion. See [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md)
for the audit and staged retirement plan.

### Phase 262 — independent preparation review corrections

Resolve the four findings in PREPARATION-HANDOFF-PHASE-261: monetary
minimum-wage screens independent of rounded amount-service days, atomic
combined scenario offers preferring record-scoped acceptance, EFO in a
separate year of a reconciled overlapping-service career, and the private
mode-comparison absence filter. Explicitly label the private unchanged-row
comparison when no detailed refinement is prepared. Add independent
boundary, confirmation, multi-year and diagnostic regressions. Document
remaining global service guards in PREPARATION-ARCHITECTURE; no wholesale
relaxation or adapter retirement. No new legal rules or release approval.

### Phase 263 — retire the concurrent EFO adapter

Compare the old and composed EFO implementations before removal; preserve
valid sampled old-domain rows and frozen synthetic annual/final calculation
checkpoints. Reject duplicate source references and impossible negative
workday counts rather than preserve malformed legacy acceptance. Remove
old dispatch, rule ID, UI and diagnostic fallbacks; require explicit scoped
EFO acceptance, including the modern floor assumption where applicable.
Keep result status and diagnostic names, all other legacy adapters and the
EFO official export guard. No new legal rule, evidence promotion or release
approval. See [LEGACY-RETIREMENT](LEGACY-RETIREMENT.md).

### Phase 264 — historical mandate ceiling guard audit

Recheck old T. and Tbj annual shared cap, relationship-duration and refund
provisions. Preserve the legacy reporting-window restriction; add explicit
record-scoped acceptance and trace/UI disclosure when the already supported
post-1996 capped composition uses a mandate base above its reporting-window
reference. Both standalone and mixed paths retain their existing shared
annual ceiling and monetary/day formulas. Add synthetic boundary and
acceptance regressions. Historical payroll settlement and source-field
semantics remain unresolved; no legal evidence promotion, adapter removal
or release approval. See CONCURRENT-CONTRIBUTIONS and LEGACY-RETIREMENT.

### Phase 265 — general distinct overlapping wage payments

Added a shared, scoped payment-identity hypothesis for exact ordinary anchors
and additional regular wage reports. Reused in standalone, EKHO and mandate
preparation without changing pension calculation rates or service formulas.
Retain legacy adapters for ambiguous anchors and absence combinations; no
source identity or actual payroll ceiling validation claimed. Synthetic tests
cover legacy equivalence, monetary accounting, threshold/cap boundaries,
confirmation, UI and coverage audit. See OVERLAPPING-EARNINGS and LEGACY-RETIREMENT.

### Phase 266 — unidentified non-earning absence composition

Reuse a scoped exact-interval absence hypothesis for capped post-1996 ordinary
relationships, including mandate and EKHO preparation. Preserve source
classification, recognised totals, minimum screens and cap guards. Compare
2007 absence and 2004 mandate reference calculations, add independent boundary,
ownership, malformed-source, scope, UI and export regressions. Retain the
legacy 2012 EKHO wage-overlap/absence scenario and all other adapters. No
new legal rate, evidence promotion or release approval. See PARTIAL-INSURANCE
and LEGACY-RETIREMENT.

### Phase 267 — overlapping wage payments with exact absences

Compose the phase 265 wage identity hypothesis with the phase 266 and
existing ordinary absence reconciliation. Add exact record-scoped acceptance
and trace/UI disclosure, keep all minimum, cap, service and special-payment
screens. Test independent histories, multiple anchors, reduced ceiling and
minimum guards, exact/unknown absence acceptance, malformed or conflicting
sources, aggregate reference parity, coverage audit and official export.
No new legal rule, evidence promotion or adapter removal. Original legacy
fixtures with conflicting dates/recognition or ambiguous anchors remain
blocked on the general path. See OVERLAPPING-EARNINGS and LEGACY-RETIREMENT.

### Phase 268 — EFO and mixed-regime distinct wage integration

Reuse the shared wage identity and exact absence preparation in the last two
general income paths. Additional wages supply monetary cells but no paid days,
minimum or monthly floor evidence. Mixed exact absence geometry requires
disjoint insurance, rejects special payments covering absences and computes
separate divisor and non-EFO ceiling unions. Retain all effective-date,
service, family ceiling, acceptance and export safeguards. Add synthetic
historical/modern comparisons, scope, UI, negative and cap-boundary tests.
No adapter removal or new legal rule. See OVERLAPPING-EARNINGS.

### Phase 269 — same-window wage-payment groups

Generalize distinct wage matching to multiple exact-window records for one
fully recognised relationship in absence-free years, with an additional
record-scoped acceptance and group monetary minimum/ceiling screens. Reuse
the prepared group in ordinary, mandate, EKHO, EFO and mixed preparation;
include all original source cells and modern floor refs. Synthetic 2003
legacy numerical parity and family-wide reference comparisons. No new
statutory rates, legal interpretation, adapter removal, evidence promotion
or release change. See OVERLAPPING-EARNINGS and LEGACY-RETIREMENT.

### Phase 270 — additional wage reports spanning exact absences

Extend the existing exact-absence wage group to distinct money-only extras
spanning reconciled absence dates of one owner, with an additional record
scope, a nonempty paid window and conservative reduced historical window
screen. Keep minimum/floor, service, annual cap, special-family and export
guards. Test all five callers against equivalent independent synthetic
references, missing acceptance, historical one-forint boundaries, multiple
absence intersections and confirmation UI. No new statutory formula, source
identity proof, release promotion or legacy removal. See OVERLAPPING-EARNINGS
and LEGACY-RETIREMENT.

### Phase 271 — retire legacy overlapping wages

Compared the old and composed paths in 432 synthetic variants: 31 common
identical rows, 98 legacy-only (86 malformed, ten low wage, two combined
window-cap discrepancies), 303 neither. Freeze the three old pension
checkpoints and common-domain matrix; retire `overlapping-wages` and the
fallback rather than translate old acceptance into new scopes or bypass
minimum/cap/identity guards. Existing supported composed cases retain
calculation results; the old-only well-formed cases are explicitly
unresolved. Eight legacy rule IDs remain. See LEGACY-RETIREMENT phase 271.
No legal evidence upgrade or public/official-export gate changes.

### Phase 272 — retire legacy historical unpaid leave

Pre-removal comparison of 336 synthetic variants: 13 common identical
annual calculations, 26 legacy-only malformed records, 19 composed-only
existing supported bonus/count-only records, 278 neither. Freeze the
2000/2007/2009 legacy checkpoints and retire the historical opt-in branch
and acceptance ID in favor of exact component scopes. Keep the separate
automatic 2013–2019 fallback, diagnostic names and all evidence/release
restrictions. Seven legacy assumption families remain. See
LEGACY-RETIREMENT and PARTIAL-INSURANCE.

### Phase 273 — distinct overlapping mandate payment envelopes

Generalize payment-only ordinary mandates in standalone and mixed
preparation without adding insurance or earning days. Require an exact
record-scoped distinct-payment hypothesis and common ordinary owner for
all overlapping pairs, with distinct windows and no mandate insurance or
absence intersection. Compare original 1997/98 legacy histories and a
minimum-compliant 2006 variant; retain low-wage, ambiguous and historical
cap restrictions. No new legal rules or legacy retirement. See
CONTRACTUAL-ELIGIBILITY, PREPARATION-ARCHITECTURE and LEGACY-RETIREMENT.

### Phase 274 — special payment absence envelopes

Separate monetary inclusion from paid-day evidence for ordinary mandate
and EKHO records spanning reconciled exact ordinary absences. Add the shared
scoped reporting-envelope component, reduced historical mandate and EKHO
window checks, and Hungarian disclosures in standalone and mixed preparation.
Keep all legacy adapters, legal classifications and export gates. See
CONTRACTUAL-ELIGIBILITY, EKHO, PREPARATION-ARCHITECTURE and LEGACY-RETIREMENT.

### Phase 275 — collective wage coverage

Extend shared wage-group preparation to fully recognised, absence-free
insurance intervals exactly partitioned by consecutive regular earnings
records with month-start interior boundaries. Screen each segment's
monetary minimum, historical cap reference and modern floor; account for
original cells, reconcile days once and require scoped confirmation. Pass
matched wage groups to all five preparation paths instead of rematching
individual exact-date rows. Preserve the uncomplicated ordinary split-wage
baseline. The original 2011 cross-owner wage envelope remains unresolved;
no new legal rule, legacy retirement or release change. See
PREPARATION-ARCHITECTURE and LEGACY-RETIREMENT.

### Phase 276 — same-window wage groups with exact absences

Combine exact-window payment groups with reconciled exact ordinary absences
in all five preparation paths. Account all original monetary cells, reuse
record-scoped acceptance with absence refs, screen paid-period minimum and
reduced historical cap on the group before extras. Keep inconsistent service,
count-only absences, ambiguous owners and duplicate-looking rows blocked.
Original 2013 EKHO legacy recognition conflict persists; retain all seven
adapters. See PREPARATION-ARCHITECTURE, OVERLAPPING-EARNINGS and
LEGACY-RETIREMENT. D/U and all release restrictions unchanged.

### Phase 277 — cross-owner wage reporting envelopes

Allow one fully recognised, otherwise unmatched ordinary relationship to
use a single report covering its entire interval and spilling into one
adjacent uniquely anchored ordinary owner. Explicitly confirm whole-payment
ownership; account original monetary cells once, independently screen each
owner's minimum and cap/floor, and reconcile paid days on insurance intervals.
Integrate all five preparation families and UI disclosures. Keep gaps,
ambiguous ownership, absence and partial recognition cases blocked in the new
path. Original 2011 EKHO legacy fixture remains unresolved; all seven legacy
adapters and D/U/release restrictions retained. See PREPARATION-ARCHITECTURE
and LEGACY-RETIREMENT.

### Phase 278 — recognition versus absence discrepancy audit

Recheck historical insurance suspension exceptions and the award-date
service/divisor provisions. Add amount-free, relationship-specific recognition
comparison to blocked-year diagnostics and disclose the unresolved legal
basis of full recognition despite unpaid leave in the legacy EKHO UI.
Preserve the 2011–2013 legacy checkpoints and strict composed reconciliation;
no new statutory rule, preparation arithmetic or retired adapter. See
PARTIAL-INSURANCE and LEGACY-RETIREMENT. D/U and release restrictions unchanged.

### Phase 279 — generic annual absence reconciliation audit

Close the generic complete/document-boundary and partial ordinary proposal
bypasses for fully recognised leave, unclassified unpaid rows, unsupported
sickness hints, overlapping absence records and ambiguous absence ownership.
Keep supported sickness examples and all dedicated absence/legacy contracts;
add a review issue, Hungarian explanation and draft restriction. Supersede
older regression expectations that accepted unclassified or duplicate
absences and accident sickness outside its implementation window. No new
legal rule, evidence upgrade or retirement; see PARTIAL-INSURANCE and
PREPARATION-ARCHITECTURE.

### Phase 280 — ambiguous other-work classification

Add a scoped ordinary contractual regime alternative for corroborated
payment-only broad labels in 2010–12. Preserve source category and monetary
references, reuse mandate/mixed preparation, require ordinary coverage and
all existing day/cap/identity guards. Compare equivalent labelled mandate
histories; retain legacy contracts and D/U/release restrictions. See
CONTRACTUAL-ELIGIBILITY and PREPARATION-ARCHITECTURE.

### Phase 281 — concurrent baseline absence consistency

Share phase-279 fully recognised employee sickness evidence with the
relationship-level divisor draft and hence the concurrent automatic baseline.
Reject unclassified/full-recognition leave, duplicate/overlapping sickness,
ambiguous ownership and invalid source geometry before counting days. Preserve
classified sickness and fully paid reference calculations, capped restrictions,
service reconciliation and dedicated legacy/composed paths. No new rule,
evidence upgrade or adapter retirement; see PARTIAL-INSURANCE.

### Phase 282 — special-income envelopes spanning successive employment

Add a shared contiguous ordinary coverage screen and record-scoped crossing
hypothesis for payment-only ordinary mandate and EKHO envelopes, including
corroborated 2010–12 other-work and distinct overlapping mandates. No money
allocation or new days; preserve historical cap, contribution transition,
absence and separate-insurance guards. Existing standalone cross-job EKHO
now requires the explicit scope. Retain original 2011 legacy fixture and
all release restrictions; see PREPARATION-ARCHITECTURE and LEGAL-EVIDENCE.

### Phase 283 — concurrent mandate retirement audit

Freeze eight legacy calculation checkpoints and a 290-variation synthetic
compatibility matrix. Three unchanged original histories compose; 2006
low pay and 2010 bonus/recognition/contribution discrepancies still prevent
retirement. Reject malformed annual source references and inappropriate
ordinary ten-hour workday counts even on the legacy path; 53 previously
legacy-only matrix cases are now rejected by both. Retain the seven legacy
families, existing scoped and year-only compatibility contracts, legal
evidence statuses and release/export gates. See LEGACY-RETIREMENT.

### Phase 284 — bonus-bearing overlapping wage composition

Generalise the shared distinct ordinary wage ledger to preserve taxable
bonuses independently of regular pay. Maintain regular-only minimum/floor
checks and include bonuses in reporting-window, paid-owner and annual
ceilings, including EFO's ordinary-only ceiling. Keep original source-cell
accounting, scoped acceptance, all day/service decisions and release gates.
The original 2010 exact-leave mandate fixture now composes with numerical
parity; 33 of the 290 Phase 283 samples compose through both paths, 29 remain
legacy-only. Retain the seven legacy families. See PREPARATION-ARCHITECTURE,
LEGAL-EVIDENCE and LEGACY-RETIREMENT.

### Phase 285 — unexplained recognition deficit composition

Add opt-in residual recognition reconciliation to the ordinary relationship
component, initially only for capped single-owner overlapping wage/mandate
compositions. Retain the known-leave minimum upper bound and check additional
wage and mandate envelopes under worst-case residual placement, as well as
the reduced annual ceiling. Require exact annual source-scoped confirmation,
disclose the assumption before and after acceptance, and preserve reported
service and original monetary cells. The original 2010 additional-deficit
fixture now composes with numerical parity, leaving 23 legacy-only samples
in the unchanged 290-case audit. Retain all seven legacy families and
existing legal/evidence/release gates. See PREPARATION-ARCHITECTURE,
LEGAL-EVIDENCE and LEGACY-RETIREMENT.

### Phase 286 — concurrent mandate proportional-service evidence audit

Recheck Tny §39/43 and Vhr §56 for the 2026 award and 316/2005 minimum
wage; locate and inspect the 2021 ELTE law textbook pp. 90–91, which
explicitly supports pooling overlapping eligible proportional incomes.
Document the distinction from historical insurance eligibility, the 2006
fixture's missing mandate insurance records, and exact threshold/rounding
arithmetic. No executable changes or fixture edits. Retain all guards,
legacy adapters, checkpoints and release restrictions. See PROPORTIONAL-SERVICE,
LEGAL-EVIDENCE and LEGACY-RETIREMENT for the conditional implementation handoff.

### Phase 287 — pooled contribution-base service composition

Implement the narrow Phase 286 conditional full-year threshold case in
mandate composition, with complete monetary accounting, source-scoped
pooling confirmation, explicit trace and Hungarian UI disclosures. Keep
shared wage minimum guards and all existing eligibility and cap checks;
reject even a one-forint shortfall in this first no-reduction slice.
Original 2006 numerical parity closes the last original fixture gap;
eight matrix cases gain composed compatibility. Retain all seven legacy
families and release/export restrictions. See PROPORTIONAL-SERVICE,
LEGAL-EVIDENCE and LEGACY-RETIREMENT for boundaries and evidence status.

### Phase 288 — below-minimum pooled proportional service

Use the existing exact proportional-period helper for the same narrow,
source-scoped annual pooled mandate cases below the monetary minimum.
Share the amount-service reduction between preparation and UI; preserve
recognised, divisor and ceiling days. Disclose monetary threshold and
rounded days independently and hide the legacy UI fallback where the
composed scenario reduces service. Preserve the legacy API and original
checkpoints. Six more matrix cases gain monetary preparation coverage
with intentional service divergence, not pension parity. Add independent
ratio, rounding, leap-year, cumulative-reduction, multiplier, UI and
acceptance regressions. See PROPORTIONAL-SERVICE, LEGAL-EVIDENCE and
LEGACY-RETIREMENT for boundaries; release/export restrictions unchanged.

### Phase 289 — other-work contribution discrepancies

Recheck 2010 state/private-fund pension components, the November due-date
transition, health-only 36-hour exemption, special service exemption and
shared cap/refund rules. Do not infer the cause of an unsupported reported
ratio. Reuse the Phase 280 corroboration screen in the legacy 2010 mandate
adapter; preserve existing diagnostic precedence and add an amount-free
unresolved-contribution reason. Test both acceptance contracts and UI,
coverage audit, exact rounding and original checkpoints. The 290-input
matrix now has zero legacy-only cases, nine intentional new rejections,
and six intentional amount-service divergences from Phase 288. This is
not exhaustive proof of retirement readiness; retain seven adapters and
all legal/release restrictions. See CONTRACTUAL-ELIGIBILITY, LEGAL-EVIDENCE
and LEGACY-RETIREMENT.

### Phase 290 — expanded concurrent mandate retirement reassessment

The larger 756-input synthetic matrix discovers 205 previously unsampled
legacy-only cases: 181 exact-window mandate groups with different bases,
24 2010 residual deficits consuming an extra wage's paid window. Retain
the adapter pending the exact-window payment-identity audit. Align the
legacy 2010 residual wage ceiling with the composed conservative bound
and prevent unreduced full-year legacy service when even the pooled base
implies a rounded reduction under the Phase 286–288 hypothesis. The
original 290-input matrix preserves all six checkpoints; the expanded
matrix now has 144 legacy-only, 236 both, 115 composed-only and 261 neither.
Check year-only and scoped acceptance, UI, diagnostic and export surfaces;
no new statutory rule, evidence promotion or release gate change. See
LEGACY-RETIREMENT, PROPORTIONAL-SERVICE and CONTRACTUAL-ELIGIBILITY.

### Phase 291 — same-window mandate payment composition

Separate exact-window payment identity from different-window overlap via
`distinct-mandate-same-window` in standalone and mixed preparations. Reject
identical bases, independent overlapping insurance and above-reference
combined payments; use exact absence and residual-deficit bounds, retain
one annual cap and all existing eligibility/service scopes. Prevent legacy
confirmation bypass; disclose the new assumption in Hungarian. In the
756-input Phase 290 domain 129 legacy-only cases migrate, 15 are
intentionally withheld (combined window excess), 37 formerly unsupported
cases gain composition, and no existing composed annual row changes.
Reassess retirement next; no legal rate or release-gate change.

### Phase 292 — concurrent mandate adapter retirement

Remove the legacy concurrent-mandate preparation, dispatch, confirmation
ID, UI action and detailed-plan branch. Keep the composed proposal and
all record-scoped assumptions unchanged. Freeze pre-removal synthetic
observations as data (not an executable legacy path), including the
290- and 756-input matrices, and exercise the eight Phase 283 numerical
checkpoints through composed acceptance only. Reject the obsolete
confirmation API for these years. Update diagnostics to report composed
availability rather than the old first-failed guard; retain private MÁK
export restrictions. Six legacy assumption families remain. No statutory
change, independent validation or public release approval. See
LEGACY-RETIREMENT Phase 292.

### Phase 293 — remaining EKHO compatibility reassessment

Freeze the four original legacy synthetic EKHO numerical checkpoints and
recheck the current standalone/mixed alternatives. Only the unchanged
2014 original currently composes. Diagnostic counterfactuals isolate
recognition conflicts in 2012/13 and cross-owner plus absence constraints
in 2011; record the separate legacy other-work contribution discrepancy.
No runtime code, confirmation, evidence status or release-gate change.
See LEGACY-RETIREMENT Phase 293 for the observations and next steps.

### Phase 294 — fully recognised non-earning periods legal evidence audit

Recheck historical insurance suspension and 2026 award rules, ELTE textbook
and MÁK calculator/decision guidance. Document the separate service/divisor
measures and the distinction between an authority decision and preliminary
registry data. No established exception for the conflicting 2011–2013 EKHO
leave rows. Preserve strict preparation and frozen legacy observations; no
runtime change. Next: source provenance review before a decision-reliance
hypothesis, with independent mixed other-work contribution corroboration
available first. See PARTIAL-INSURANCE Phase 294.

### Phase 295 — mixed EKHO contribution corroboration

Reuse the Phase 280/289 exact rounded standard other-work contribution
screen in the 2011 legacy mixed EKHO adapter. Reject positive mismatches
without inferring an alternative regime; retain structural/ceiling
failure precedence and the amount-free diagnostic. Fifteen new synthetic
regressions cover both payment records, rounding, acceptance, private
exports and the absence-free composed counterpart. All four Phase 293
numerical checkpoints unchanged. No new rate, legal evidence promotion,
recognition rule or release approval. Next: authority decision/service
statement provenance audit (Phase 296). See LEGACY-RETIREMENT and
CONTRACTUAL-ELIGIBILITY Phase 295.

### Phase 296 — authority decision and service statement provenance audit

Revisited Tny §67, reconciliation and finality rules, the Phase 91 Kúria
judgment and official calculator guidance. The parser extracts entitlement
without legal provenance; the anonymizer replaces the authority narrative
with a synthetic summary. Documented a future conditional decision-reliance
contract in PDF-IMPORT, with eight characterization tests. No runtime or
legal-status change. Next: independent evidence and amount-service/absence
reconciliation before migration of disputed EKHO fixtures.

### Phase 297 — document-neutral estimation policy

Maintainer clarified that an ÉRTESÍTÉS and a HATÁROZAT containing the same
numerical information are equivalent inputs to our estimator. Supersede the
proposed final-decision contract from Phase 296; retain its legal research
and parser characterization tests. Do not require administrative finality.
Next: investigate a conditional recognition-preserving absence component
with independent amount-service, divisor and ceiling treatment. Documentation
only; no calculation, evidence-status or release gate change.

### Phase 298 — recognition-preserving absence composition

Added opt-in exact leave reconciliation preserving fully reported service
for composed EKHO (2006–2019, 2026 award). Full-envelope ordinary regular
pay must reach the minimum; earnings and ceiling days exclude documented
leave, without adding or removing recognised days. Added a source-scoped
assumption and Hungarian disclosure. The original 2012/13 pension and
service checkpoints match, bringing three of four original EKHO fixtures
into composition. The remaining 2011 mixed case requires cross-owner absence
composition. No provenance prerequisite, statutory rule change or release
approval. See PARTIAL-INSURANCE and LEGACY-RETIREMENT Phase 298.

### Phase 299 — cross-owner wage envelopes with absences

Use actual insurance owner dates for the shared ordinary absence component
while retaining each original wage report in the monetary ledger. Extend
cross-owner source scopes to include exact absence records; reconcile
recognition, paid days, minimum and historical ceilings independently.
Five composition families benefit; mixed EKHO additionally supports the
Phase 298 recognition-preserving assumption and Hungarian disclosure.
The original 2011 wage component composes; an isolated special-payment
counterfactual reproduces the original pension amounts. Special payments
crossing both owners and leave remain withheld. See PARTIAL-INSURANCE,
EKHO and LEGACY-RETIREMENT Phase 299. No statutory rule or release change.

### Phase 300 — cross-owner special-payment envelopes with absences

Compose the existing cross-relationship and exact special-payment absence
hypotheses (see EKHO, CONTRACTUAL-ELIGIBILITY and LEGACY-RETIREMENT Phase 300).
Use a contiguous ordinary owner envelope, independently reconcile exact
absences with one owner each, retain the original amounts and require both
source scopes. The reduced payment-window and annual screens remain binding.
All four original EKHO fixtures now have composed numerical equivalents;
the unchanged 2011 mixed fixture requires the mixed component scopes rather
than legacy year-only acceptance. The private mode comparison function can
consume already-issued mixed scopes; the year-only CLI cannot authorize them.
Exact non-overlapping mixed wage anchors with absences remain an outstanding
combination. No new legal rule, independent validation or release approval.

### Phase 301 — expanded EKHO compatibility audit

Freeze per-case legacy/composed observations for 1,347 labelled synthetic
variations (1,030 distinct review/year inputs) in the legacy 2011–21 domain.
803 common cases agree on annual amounts, days and simplified netting;
105 legacy-only, 57 composed-only and 382 withheld by both. Actual year-only
annual dispatch still admits all 105 legacy-only cases. Isolate historical
annual vs owner-window cap with two counterfactuals; do not alter original
fixtures or use counterfactual redistribution in production. Remaining
structural/ratio guards, amount-service/minimum/floor and owner ceilings
need separate review before retirement. See LEGACY-RETIREMENT Phase 301.
No runtime code, statutory rates or release restrictions changed.

### Phase 302 — legacy EKHO structural and ratio safeguards

Shared capped alternative-rate rounding ambiguity screen; require explicit
EKHO marker and valid unique table-scoped source references, and reject
same-window/same-base duplicate candidates irrespective of contribution
reporting convention in legacy preparation. Immutable Phase 301 comparison:
803 both, 54 legacy-only, 57 composed-only, 433 neither (1,347 labelled
variants); 51 intentional legacy rejections, no composed coverage or
monetary-row changes. Nine focused regressions check diagnostics, acceptance,
UI and private tools. Keep six legacy families and all release restrictions.
Next: EKHO proportional-service legal evidence audit.

### Phase 303 — EKHO proportional-service legal evidence audit

Separate tax-election eligibility, pension earnings conversion, historical
cap consumption and the amount-specific service ratio. Recheck Tny §§22,
39,43, Vhr §56, historical EKHO Act and ELTE textbook pp. 90–91,98. No
explicit EKHO service numerator established. Two test-only sensitivity
regressions compare ordinary, converted and original-base arithmetic and
partition 49 low-wage discrepancies (7 complex, 30 pre-floor, 12 modern
floor); existing compatibility counts unchanged. The 2015 ordinary
bonus-inclusive full-service candidate does not depend on the EKHO
numerator. No production calculation, evidence status, release or export
change. Next investigate that narrower ordinary base evidence before
conditional EKHO proportional-service composition.

### Phase 304 — ordinary bonus-inclusive service threshold

Add opt-in corroborated bonus full-service support to the shared ordinary
relationship preparation, enabled initially for the simple EKHO case in
2013–2019. Match the ordinary reported contribution to the provisional
10% on regular + taxable bonus; both amounts together must meet the
actual period minimum independently of EKHO. Keep the bonus separate in
netting, add exact scope and Hungarian disclosures, and block legacy
confirmation for the newly available proposal. The frozen Phase 301
low-wage variant has inconsistent synthetic contributions; do not migrate
it by relaxing the evidence check. Twenty-two focused synthetic tests
cover seven years, leap year, exact threshold, one-forint/ratio failures,
partial period, separate base, exemptions, absence, multiple records,
regime boundaries, scopes, private export and UI. No new legal rate,
EKHO service numerator, release permission or document provenance rule.
Next: EKHO-specific proportional-service evidence.

### Phase 305 — EKHO-specific proportional-service evidence

Broaden the Phase 303 source search to original EKHO amendments, Tbj,
NAV/MÁK guidance and expert commentary. Record the separate benefit-specific
rehabilitation earnings definition as a non-transferable analogy. No
explicit §39 EKHO service numerator located; the original bill rationale
was inaccessible. Preserve all runtime guards and observations. Add one
synthetic regression over 30 independently corroborated pre-floor wage
variants (24 legacy-only, one composed-only, five neither), including
hypothetical completed-service-year sensitivity. Continue independent
mixed-wage/absence and owner-window ceiling work, then revisit the remaining
unsupported low-wage legacy path before retirement. No evidence promotion,
public release or private export changes.

### Phase 306 — exact mixed wage anchors with absences

Allow the mixed-regime preparation to reconcile exactly matching wage and
insurance intervals even when no overlapping/partitioned wage proposal
exists. Reuse ordinary absence reconciliation, exact ownership, regular-only
full-service screening, the conservative owner paid-window ceiling and the
annual monetary ledger/ceiling. Issue the existing exact-absence scope with
all ordinary owner, wage and absence references, without inventing a distinct
wage overlap. Preserve the existing recognition-preserving leave and
unidentified-absence scopes. Initial extension: 2006–2019, ordinary insurance
owners only; no count-only/residual dates, independent special insurance,
modern contribution floors or new proportional-service numerator. The 2011
exact-anchor counterfactual now agrees with the unchanged original mixed EKHO
row. Twenty-three new synthetic regressions cover eight years, single and
successive owners, special envelopes, source-scoped acceptance, recognition,
minimum/ceiling boundaries and UI. Phase 301 observations remain immutable.
Next: owner-window ceiling evidence audit.

### Phase 307 — owner-window ceiling evidence audit

Recheck Tbj §§24,31, implementing decree §§4/A,7/A, historical EKHO §4(2)
and contemporary NAV 1108/1208 instructions. Distinguish annual pooling
from a relationship-duration cap and conservative PDF window checks. No
verified basis for unrestricted successive-owner pooling. Isolate all five
remaining owner-cap observations: each exceeds even the unreduced first
owner's calendar cap, and the first ordinary contribution is inherited
from a lower-wage synthetic control. Add five focused regressions including
hypothetical contribution sensitivity; keep Phase 301 observations and
runtime guards unchanged. No legal evidence promotion, new payroll
allocation, adapter retirement or public/export approval. Next: modern
contribution-floor evidence and composition, then reassess unresolved legacy
full-service/ceiling acceptance before retirement.

### Phase 308 — modern contribution-floor evidence reassessment

Recheck Tbj §§23(3),27,38,77,104(7), Tny §22(1)(h), and contemporary NAV 2008/2108 instructions. Employer-funded difference counts for benefit calculations; payroll fields separately report it and floor exemptions. PDF field mapping remains unresolved. Three new synthetic regressions show identical annual ordinary pay can yield different floor-adjusted bases and all twelve modern low-wage EKHO probes fail the ordinary full-service screen even at hypothetical maximum uplift. Keep original Phase 301 observations and runtime unchanged. Next investigate month-resolved ordinary floor preparation independently of EKHO pooling; preserve evidence and release gates.

### Phase 309 — month-resolved ordinary contribution-floor composition

Extract monthly floor arithmetic, reusing it for the old single complete
month. Add an exact monthly wage partition proposal for one fully recognised
ordinary relationship, with separate reported wage/adjustment accounting and
one proportional-service rounding. Scoped conditional UI, private export
guards and coverage-audit integration; no new rates or evidence promotion.
Tests cover 2020 and 2021 transitions, partial/leap months, threshold, scope,
invalid partitions and monetary ledger. Existing annual fallback remains,
no mixed-income uplift or unknown monthly allocation. Next integrate the
ordinary component in mixed preparation where independently supported.

### Phase 310 — mixed-income contribution-floor integration

Extract the complete monthly wage partition from the ordinary-only
proposal and reuse it for single-owner, absence-free EKHO, mandate, EFO
and multi-family payment-only compositions. Screen the full-period minimum
using adjusted ordinary earnings alone and keep the original wage ledger
and additional pension base separate. Exact scoped acceptance, both mode
calculations and UI disclosure; no legacy EKHO bypass, separate special
service, proportional EKHO numerator or public/private MÁK release change.
51 new focused tests cover all seven special-income combinations, modern
transitions, partial months, bounds, monetary accounting, confirmations and
UI/export behavior. Next reassess the remaining legacy-only low-wage and
owner-window ceiling cases, rather than preserve unsupported full-service
calculations solely for compatibility.

### Phase 311 — remaining legacy EKHO acceptance reassessment

Require an equivalent composed proposal before legacy EKHO preparation can
succeed. Retain earlier structural and ratio guards and their diagnostics.
Do not perpetuate the unsupported unreduced amount-service or owner-window
ceiling treatment. Immutable Phase 301 matrix: 803 both, zero legacy-only,
57 composed-only, 487 neither. All 54 previously legacy-only observations
and 24 corrected-contribution Phase 305 legacy-only sensitivity cases now
withheld; existing composed observations and four original numerical
checkpoints retained. Eight new workflow tests cover the confirmation,
UI, amount-free diagnostics, coverage and private export routes. No new
legal rule or evidence promotion; no new payroll or document-provenance
requirements. Retain six legacy families until the separate EKHO adapter
retirement audit. Existing release gates remain.

### Phase 312 — EKHO adapter retirement

Freeze 1,077 Phase 311 synthetic review/year observations before deleting the
legacy EKHO adapter. Preserve all 1,347 labelled matrix observations (860
composed available, 487 withheld) and four original pension checkpoints;
verify full composed proposal hashes, including scope and ledger. Remove
legacy dispatch, assumption ID, detailed branch and batch UI; keep composed
status and pure-engine arithmetic fixtures. Private comparison accepts exact
issued standalone EKHO and mixed scopes only, while MÁK export remains
blocked. Diagnostics now reflect composed availability. Five legacy families
remain. No new legal rules, evidence promotion or release changes.

### Phase 313 — cross-year monthly-floor reconciliation

Address findings 1 and 2 of PREPARATION-HANDOFF-PHASE-312. Share the
other-year overlap reconciliation gate between ordinary-only and
special-payment monthly floors. Narrowly align the mandate and EKHO caller
service guards for the monthly branch; do not broaden their non-monthly
branches. Ten new whole-career synthetic regressions: eight combinations
of ordinary monthly wages and all special-income families with a 2018
EKHO overlap, a reduced ordinary monthly service case, and a 2020
non-EKHO mixed overlap followed by monthly EKHO. Preserve complete annual
proposals, the 8,300 HUF adjustment, service counts and final confirmation
requirements. Verify the one-day statement mismatch and withheld overlap
confirmation. Migrate the Phase 278 2012/2013 recognition assertions to
issued scopes and explicitly reject year-only confirmation (also checked
for 2011). Finding 3 (monetary minimum vs rounded full service) is a
separate policy decision for Phase 314; five legacy families remain.

### Phase 314 — consistent ordinary monetary minimum safeguards

Address finding 3 of PREPARATION-HANDOFF-PHASE-312. All four special-income
callers use the same independently sufficient ordinary base predicate,
including the existing corroborated bonus exception. Preserve pre-1997
handling, capped mandate pooling and the explicit monthly floor screen.
Nine synthetic tests reproduce the rounding inconsistency across seven
special-income combinations and verify the corroborated bonus and
ordinary-only controls. Compare 10, 4,599, 4,600 and 4,601 HUF for the
one-day 2018 example; no new legal formula or source scope. Previously
accepted below-minimum rounded-full-day combinations are withheld, not
classified as legally ineligible earnings. Next, reorganise the monolithic
PDF estimation regression file without reducing coverage; retain the
immutable matrices and verify test identities and count before profiling.

### Phase 315 — PDF estimation test organisation

Replace the 9,942-line `pdf-simplified-estimate.test.mjs` with 24 domain
suites and two shared, non-test helper modules. Keep domain-local fixture
builders with their consumers; isolate the frozen retirement observation
loaders from the general synthetic fixtures. See [test guide](../tests/README.md).
The historical leave, mandate and EKHO retirement matrices can now run in
separate Node workers. No change to production source, test runner, frozen
observations, legal evidence or release gates.

Verify all 930 original top-level test registration statements (including
parameterized loops) verbatim and compare the complete runtime test-name
multiset. On Node 22.16.0 in a sandbox with a four-CPU quota, sequential
`npm test` measurements including TypeScript compilation were 96.51 s before
and 44.69 s after (one run of each, both 4,076 passing, zero failures). This
is a wall-time improvement from file-level parallelism, not a reduction in
regression coverage; total CPU time increased. Timings are environment-specific.

### Phase 316 — whole-career composition compatibility audit

Test 18 individually supported synthetic annual histories (1993–2025) in
all 153 distinct pairs, keeping table references stable and rebuilding the
hypothetical service statement from disjoint recognised counts and fully
recognised overlap unions. 135 pairs calculate; 18 do not. Successful
pairs retain their complete prepared annual entries and issued scope
requirements, and agree with independently assembled annual pension inputs
and additive amount-service reductions. Compare the detailed calculations
using separately assembled annual plans, except for career-dependent
favourable benefit choices (verify the existing favourable/deferred route).
The 16 disjoint histories also calculate together, as do the nine histories
with two overlap years and no incompatible fragments. The full 18-history
combination remains withheld. Verify stale tokens, missing confirmations,
ordinary monthly fallback and incorrect aggregate service statements.

Eight blocked pairs reflect the all-rows-full-recognition restriction in
`concurrentServiceEvidence()`; the four disjoint partly recognised years
(2004, 2009, 2010, 2012) each fail with either overlap year (2018, 2019).
Ten further pairs retain a valid concurrent proof but fail the global
service-issue guards of JENYI sickness, cooperative, mixed 1998, non-monthly
pooled mandate and overlapping wages. These are frozen observations of
current limitations, not desirable outcomes or evidence of legal
ineligibility. Preserve the controls when fixing them. No production code,
legal rule, release gate or prior frozen observation has changed.

### Phase 317 — concurrent proof with disjoint partial recognition

Allow the concurrent recognised-day proof to sum disjoint partially
recognised counts alongside the calendar union of fully recognised overlap
groups. The sorted sweep tracks the maximum group end and rejects any
partial record involved in an overlap, including nested and inclusive
endpoint cases. Retain the positive integral count and span validation and
the existing aggregate service statement and annual preparation gates.
Add geometry and whole-career regressions (including the 2012 EKHO + two
independent overlap years, missing scopes and statement totals ±1 day).
Update the Phase 316 observations: 137/153 pairs now calculate; all eight
former proof failures reconcile, but six still hit annual guards alongside
the ten previous guard-only failures. The full 18-fragment history has no
service-proof blocker but eight annual years remain unavailable. No change
to statutory calculations, annual guards, evidence status or release gates.

### Phase 318 — consistent cross-year preparation guards

Extract the existing concurrent service reconciliation to a dependency-light
module, preserving the old export for callers. Share
`disjointYearServiceAvailable(review, year)` across annual preparers and
matching descriptive screens: allow no service issues, or the final career's
reconciled unique-day proof with no overlap in the selected year. Keep local
source, recognition, monetary and absence checks; do not authorize any
own-year overlap through this predicate. Existing overlap-specific preparation
and final accepted-overlap-year checks remain unchanged. Replace the 16
remaining blocked observations in the 153-pair Phase 316 matrix with exact
annual parity; all 153 now calculate, as does the full 18-fragment history.
Check the coverage audit, incorrect totals, unrelated diagnostic flags,
missing proof and absent overlap scopes. No statutory or release gate change.

### Phase 319 — cross-regime insured overlap compatibility

Expand the Phase 316–318 whole-career audit with eight independently
supported overlap fragments: 1995 secondary mandate, 2007 capped ordinary,
2008 capped mixed, 2015 uncapped ordinary, three alternative 2020 geometries
(standalone EKHO, mixed with EKHO, and mandate/EFO), and 2026 long-term
mandate. Of 41 additional distinct-year overlap pairs, 25 originally
calculated and 16 were blocked by narrower career-wide proof flags in the
ordinary concurrent, mandate and EKHO preparers. The local annual rules
were already sufficient. Share `overlapYearServiceAvailable(review, year)`
with the final reconciliation policy while retaining local year/category,
geometry, contribution, absence and scope checks. All 41 new pairs and
153 original pairs now calculate with exact annual parity; three complete
24-fragment careers (one for each 2020 alternative) also pass. Keep
negative controls for unsupported ordinary 2020 overlap, a valid geometric
proof with an unsupported annual proposal, and missing overlap scopes.
No statutory rate, formula, evidence classification or release gate change.
The audit is representative, not exhaustive. Next: agricultural cooperative
compatibility assessment, preserving the whole-career regression controls.

Phase 320: resume legacy retirement with an audit of the narrow agricultural
cooperative fallback. Add 19 synthetic regression tests: 235 labelled
compatibility variations plus three original numerical checkpoints. Of
these variations, 60 have valid-reference legacy coverage, 18 malformed
references are accepted by the legacy year gate, and 157 are withheld.
No composed counterpart is available. Preserve the existing conditional
11.5% deduction, separate corroboration, exact days and service statement;
next migrate to a scoped cell-accounted component rather than infer an
ordinary employee or broader historical regime. No production changes.

Phase 321: migrate the conditional 1994–1996 cooperative fallback to exact
issued source scope and shared monetary-cell accounting. Preserve the 60
valid Phase 320 observations, the three frozen pension checkpoints, and
existing whole-career composition controls; keep all 157 unsupported cases
withheld and reject the 18 malformed references previously accepted by legacy
year confirmation. UI and local coverage/comparison helpers use the scoped
component; no legacy-token translation or MÁK export. Four legacy assumption
families remain. Legal evidence and release gates unchanged.

Phase 322: freeze 232 synthetic sequential JENYI/JEL observations and both
pension checkpoints, including 74 supported annual proposals and 33 defective
legacy acceptances; no production changes.

Phase 323: migrate sequential 1996 to exact scoped consent and the shared
14-cell monetary ledger. Retain separate occupation ceilings, 213 recognised
and 152 earnings days in the original fixture, and both conditional netting
checkpoints. Reject the 33 defective cases while preserving the 74 supported
and 125 previously withheld observations. Migrate the UI, probe and private
helpers; preserve exact scoped private simplified-form export without automatic
legacy-token translation. Three legacy families remain. Evidence and release
gates unchanged.

Phase 324: freeze 358 synthetic mixed 1998 observations and the exact-cap /
one-forint-clipping checkpoints, including both pension modes and GYES
research. No runtime changes.

Phase 325: migrate mixed 1998 to scoped consent and a complete 28-cell
ledger. Retain 102 valid proposals, close 35 defective acceptances and keep
221 unsupported observations withheld. Separate benefit exclusion from the
aggregate ceiling reduction without inventing allocation; preserve both
pension modes and research diagnostics. Update UI, probe and private helpers;
keep private simplified export with exact consent. Two legacy families
remain. No evidence or release gate change.

Phase 326: freeze 342 synthetic JENYI sickness observations and five
pension checkpoints, including the hybrid ceiling transition, exact/excess
boundaries, both modes, ordinary JENYI fallback and private export refusal.
Identify 28 defective acceptances for the next scoped migration. No runtime,
evidence or release gate change.

Phase 327: migrate JENYI sickness to source-scoped consent and a complete
variable-size monetary ledger. Preserve 108 supported proposals and both
modes for 107 complete careers; reject 28 defective acceptances, retain
ordinary JENYI and the hybrid ceiling screen. Update UI, probe and private
comparison; retain official-form export refusal. Only missing earnings
remains a legacy assumption family. No evidence or release gate change.
Phase 328: freeze 169 missing-earnings observations before the final legacy
migration. Identify 55 supported proposals and 15 defective acceptances;
preserve 99 non-proposals, the independent ordinary wage route, cross-year
insurance slices, both modes, exact half-coverage and private export guards.
No runtime, legal evidence or release gate change.

Phase 330: audit proposal discovery across the engine, UI, coverage audit,
blocked-year probe, private comparison and MÁK form helper. Freeze 40 synthetic
histories (50 annual proposals, 107 scope requirements) and replay 41 audit
regressions. Document distinct dispatch/selection and export policies, including
optional monthly floors and the grouped UI blocker filter. See
[PROPOSAL-DISCOVERY](PROPOSAL-DISCOVERY.md). No runtime or legal/release gate change.

Phase 331: introduce a typed lazy annual proposal inventory with all twelve
conditional families, normalised exact scopes and native payloads. Retain
ordinary absence's automatic and unresolved decisions and JENYI's failure
diagnostic. Missing earnings remains incomplete evidence. Add 45 regression
tests against the unchanged Phase 330 discovery observations (40 histories,
50 proposals and 107 scope requirements), plus local cache and consent checks.
No engine/UI/probe/private-helper call sites have migrated yet; no legal evidence
or release gate change. See [PROPOSAL-DISCOVERY](PROPOSAL-DISCOVERY.md).

Phase 333: integrate the shared inventory into UI, coverage audit and
blocked-year diagnostics. Preserve independent selection order, optional
alternatives, grouped blocker gate, explicit consent and amount-free output.
Freeze and replay 40 additional full lightweight UI observations from Phase
332, including confirmation prompts and reset. Four of six consumers now
use the inventory; private helper policies remain unchanged. No legal or
release gate change. See [PROPOSAL-DISCOVERY](PROPOSAL-DISCOVERY.md).

Phase 335: checkpoint the completed Phase 332–334 integration of all six
proposal consumers. Add a compile-only exhaustive-kind check and 42
architecture regressions covering the direct discovery boundary, all twelve
families, 50 proposals and 107 requirements, including exact scope matching
and selected-family private policy. Keep independent direct-preparer tests,
frozen fixtures, consumer priorities and the grouped UI gate intact. Refresh
the active roadmap for local coverage and v0.2.0 development-preview review.
No runtime calculation, legal evidence or release gate change. See
[PROPOSAL-DISCOVERY](PROPOSAL-DISCOVERY.md).

Phase 365: compare four isolated 1991 cooperative netting references at
explicit hypothetical divisor exclusions, with a source-scoped whole-career
sensitivity path when no other year remains blocked. Add a private local
CLI for zero/30-day stress points and an amount-free availability diagnostic.
Keep active preparation, official export, evidence status and public release
gates unchanged. See [AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md).

Phase 366: add disjoint pre-1991 cooperative/ordinary annual sensitivity,
shared progressive-tax aggregation and monetary accounting, private annual
references and amount-free availability. Preserve isolated 1991 career
research and all active preparation/release gates. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md).

Phase 367: add separately reported 1992 cooperative transition annual
research, 10%/6% pension contribution corroboration before/after March,
post-March base ownership and conservative aggregate ceiling screen, four
annual tax/deduction references and private diagnostic projection. Unsplit
records remain blocked; no active estimate or gate changes.

Phase 370: add an amount-free cooperative compatibility diagnostic using the
existing annual and combined reference functions and unchanged coverage
selection. Separate annual and career-stage failures from ordinary estimate
availability. Private sensitivity remains local; authentic compatibility is
not measured by synthetic tests. No rule or release gate changes.
