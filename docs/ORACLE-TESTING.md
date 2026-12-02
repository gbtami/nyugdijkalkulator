# Official calculator comparison (2026-11-25)

Reference: https://kalkulator.onyf.hu/kalkulacio.xhtml?prePage=ok and the [official user guide](https://kalkulator.onyf.hu/resources/docs/nyugdijkalkulator-hasznalati-utmutato.pdf). The visible form has 40 earnings periods (1988–2026 with a split in 1992), tax-exempt income fields in 1988–90, divisor days, and 15–50+ service years. The user ran the read-only inspection in Firefox and reported `primeFaces: true` on 2026-11-25. This confirms the UI framework, not where the arithmetic runs. The raw scripts and network exchange have not been inspected. The research environment cannot submit the live form.

## Live findings

- The date field in the first cell of the 2026 row is mandatory even with zero earnings that year. It is the last day of the earnings period, so for our 2026-12-01 pension start, enter `2026.11.30`. The live form accepted that date.
- The original `service-20` case (4,748 earning days, 2013–2025) was rejected for insufficient divisor days when the period ended 2026-11-25. The `service-40` case (7,305 days, 2006–2025) was accepted with period end 2026-11-30. The user guide and these observations suggest the form requires half the full calendar interval from 1988-01-01 to the period end inclusive: 7,107 days for our chosen date. This precise cutoff is inferred, not tested at the boundary. It is an oracle-only constraint, not a change to the statutory engine's coverage/supplementation rule.
- The live `service-40` result was **414,320 HUF**, matching the local engine exactly (user screenshot, 2026-11-25). Its inputs are unchanged; the observation and exact form rows are recorded in `tests/oracle/observations.json`. The screenshot is not included in the repository.

- The user reported **250,150 HUF** for `rounding-2001` on 2026-11-25, following the specified synthetic scenario (text report, not a screenshot). This matches the current engine, rather than the 250,155 HUF alternative with +8 HUF valorised earnings. This supports retaining the current rounding policy; the published 2001 intermediate discrepancy remains documented.

- The user reported **235,435 HUF** for `partial-2026` on 2026-11-25 (text report), with service years manually set to 25. This matches the engine and confirms the helper can populate the award-year earnings alongside the date field. The exact intended inputs are recorded in the ledger.

- The user reported **202,230 HUF** for `supergross-2012` on 2026-11-25 (text report), with the service selector automatically set to 20 (screenshot) and the period end date manually set to 2026.11.30. The result matches the engine. This confirms live service selector automation for this case.

- The user reported **25,035 HUF** for `minimum-full` on 2026-11-25 after manually selecting the period end date. The screenshot before the manual correction shows service years 20, annual regular earnings 280,000 HUF in the visible years and a JSF converter error for the directly assigned `2026.11.30` string. The numerical result is a subsequent text report. We record the intended scenario, not a screenshot of the final result. The engine returns 28,500 HUF (monthly basis 47,228; 53% = 25,030.84 before rounding and floor). Upward rounding without the floor gives exactly 25,035 HUF. This is evidence consistent with omission of the statutory minimum, not proof of the server's internal algorithm. The calculator does not adjudicate entitlement and also estimates other benefits, per [MÁK calculator description](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/oregsegi-nyugdij/onkiszolgalo-nyugdijkalkulator). Under the fixture's explicit full-pension and amount-service assumptions, [Tny §20(3–4)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV) and [Vhr §11](https://net.jogtar.hu/jogszabaly?docid=99700168.KOR) require the minimum, also confirmed by the [MÁK explanation](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa). Reviewed 2026-11-25. Do not change the statutory engine to match this observation. Keep the DIFF status and investigate the other low-earnings cases. These deliberately artificial salaries are boundary probes with stipulated amount-specific service time, not a claim that an actual employment history would yield that service time.
- The user subsequently reported **10,730 HUF** for `below-minimum` on 2026-11-25 (text report following the prescribed synthetic scenario). The statutory engine returns 20,245 HUF: monthly/degressed basis 20,241, 53% unadjusted amount 10,727.73, and the 2026 low-basis exception under Tny §20(4) raises the base to the earnings basis before upward rounding. Without that adjustment the rounded amount is exactly 10,730 HUF. Both low-income observations are consistent with the official form omitting minimum-pension adjustments, but do not prove its implementation. Preserve both DIFF statuses; do not alter the 2026 statutory engine.
- The user reported **248,475 HUF** for `split-1992` on 2026-11-25 (text report following the prescribed synthetic scenario). The engine matches exactly. The two 1992 periods use 70,000 HUF regular earnings and 60 divisor days, then 350,000 HUF regular earnings, 20,000 HUF bonus and 306 divisor days. This supports combining the already eligible earnings for annual taxation; it does not verify the unresolved partial-month or above-ceiling allocation rules.
- The user reported **241,805 HUF** for `bonus-1988` on 2026-11-25 (text report following the prescribed synthetic scenario). The engine matches exactly. The 1988 row contains 93,000 HUF regular earnings, 15,000 HUF bonus, 7,000 HUF tax-exempt earnings subject to contributions and 366 divisor days. This supports the combined historical mixed-income calculation for this fixture, not every possible 1988 tax bracket or intermediate rounding stage.
- The user reported five further amounts in the requested scenario order on 2026-11-25: `bonus-2001` **244,830 HUF**, `ceiling-1999` **252,850 HUF**, `ceiling-2012` **223,400 HUF**, `uncapped-2013` **239,085 HUF**, and `degression-mid` **213,235 HUF**. All five match the current engine. These text reports are recorded with the intended synthetic inputs, not independently inspected form submissions. The ceiling cases use gross earnings at the applicable ceilings (not mixed above-ceiling allocations); the 2013 case exceeds the former ceiling. The matches support the tested historical bonus, tax, contribution and degression paths without proving all intermediate rounding or ceiling rules.
- The user reported a second batch of five amounts in the requested scenario order on 2026-11-25: `minimum-partial` **15,180 HUF**, `degression-low` **184,620 HUF**, `degression-high` **418,025 HUF**, `supergross-2010` **198,855 HUF**, and `supergross-2011` **201,380 HUF**. All match the engine. These are text reports tied to the intended synthetic inputs, not independently inspected submissions. The partial-pension result supports the no-minimum branch; the other matches cover the remaining degression bands and partial-year supergross tax fixtures. The two full-pension minimum discrepancies remain unchanged.
- The user reported the final nine service-year outputs in order on 2026-11-25: 19 years **261,175 HUF**, 20 **271,420 HUF**, 25 **322,630 HUF**, 26 **327,750 HUF**, 36 **383,250 HUF**, 37 **391,015 HUF**, 41 **424,680 HUF**, 49 **507,545 HUF**, and 50 **517,900 HUF**. All match the engine. The two cohorts reuse earnings histories while changing the service selector. These are user-reported results tied to the intended inputs; actual form submissions were not independently inspected. Together with the existing 40-year observation, they verify the tested multiplier boundaries, not entitlement or proportional service calculations.
- The direct date autofill was rejected by the live JSF converter. Restore manual calendar selection. The exact required converter pattern or widget state has not been established. The helper preserves a previously selected matching date (with or without a trailing dot) but no longer writes a blank date field.

## Inspect the implementation locally (Firefox)

Open a fresh official calculator with no personal data. `npm run --silent oracle -- inspect` prints a read-only browser-console expression. Review it and paste it into Firefox DevTools Console. It reports public script paths, form methods, presence of Faces view state and PrimeFaces, and the 2026 row input types and editable/visible state, not values, tokens or cookies. Expand the returned object, or immediately execute `copy(JSON.stringify($_, null, 2))` to copy it. View Source and Debugger can also reveal JSF resources (e.g. `javax.faces.resource`, `primefaces.js`) and application-specific scripts. Inspect actual scripts, not merely filenames, for arithmetic. With Network open, manually submit one synthetic case. A POST/XHR carrying earnings and returning a computed amount is evidence of server-side calculation; a POST alone is not conclusive. Do not share HAR files, session IDs, cookies or view-state tokens. Never submit real personal data for this research.

## Manual differential testing

All scenarios use pension start 2026-12-01 and official period end 2026-11-30. If the date is no longer accepted, do not silently reuse results with a different date or year. `tests/oracle/cases.mjs` is the input specification. The revised suite has 27 live-eligible cases meeting the inferred 7,107-day minimum and one local-only (`service-15`), whose unscaled 15-year service cannot cover that much time. This is not a failure of the statutory pension engine. The 19-year cases contain 7,140 earnings days and 19 completed recognised years (with extra days); the official selector takes completed years only. All cases have sufficient statutory coverage, no supplementation or delayed increase, equal recognised/amount service time, and no more earnings days than recognised service days. For the full 20-year calendar histories we account for leap days in the local service-day count. Low salaries are artificial boundary probes, not claims about real lawful payroll. A validation rejection is evidence about the form, not a numeric result. Historical gross values are eligible contribution bases, not raw above-cap mixed income. The 1992 split assumes the amounts were within each applicable monthly ceiling.

```sh
npm run oracle -- list
npm run oracle -- show service-20
npm run --silent oracle -- fill service-20
```

Open a new blank official form for each distinct earnings history. Select the **period end** using the official calendar widget for 30 November 2026, before or after running the helper. Either enter the `show` rows by hand or review and paste the `fill` expression into the console. It checks origin, layout, per-column field counts for requested periods and absence of pre-existing earnings (including omitted periods); the date field is separate. It retains a correct existing date and rejects a conflicting preselected date. It leaves blank date fields manual, regardless of editability. The helper fills only synthetic earnings and does **not** click the calculation button or explicitly submit the form. After confirmation it attempts to select service years using the documented [PrimeFaces SelectOneMenu selectValue API](https://github.com/primefaces/primefaces/blob/master/docs/8_0/components/selectonemenu.md), only for a unique matching selector and widget without configured behaviors or inline onchange. It verifies both the selected value and visible label; otherwise it prints the manual service-year instruction. Service selection has been exercised live for `supergross-2012` and `minimum-full`; other widget paths are tested in a simulated DOM. Normal widget event handling is controlled by the official site. If the form differs, use manual entry. No auto-submission, scraping loop, request replay or production integration. Verify all filled fields and verify the service years exactly as `show` specifies (select manually if necessary). Leave omitted rows blank, confirming no earnings. Click Számol yourself. Record the result before viewing the local prediction to reduce confirmation bias.

For service multiplier comparisons, identical earnings rows can be reused by changing only service years and recalculating: `service-19`, `service-20`, `service-25`, `service-26` form one cohort; `service-36`, `service-37`, `service-40`, `service-41`, `service-49`, `service-50` another. Always verify unchanged fields and date. Never reuse a previously filled form for a different earnings history.

```sh
# Replace AMOUNT and DATE with actual result and observation date.
npm run oracle -- record service-20 AMOUNT DATE
npm run oracle -- compare
```

The record command accepts only live-eligible named synthetic cases, integer HUF and a 2026 observation date. It stores exact intended inputs with the user-observed value in `tests/oracle/observations.json` and refuses overwrite. If correcting an observation, review the diff explicitly. Results are invalid if fields or date actually differed. Record rejections separately with synthetic values only; do not invent amounts. `compare` exits 0 only if all live-eligible cases have observed matching values; 1 on differences; 2 if pending without differences. Local-only cases are excluded from the comparison count. Ordinary `npm test` checks harness integrity, local scenarios and the twenty-five matching fixtures plus the two recorded minimum-pension discrepancies, not full live parity.

All planned live cases have now been recorded. The rounding probe is recalibrated for the longer history: 2025 gross 2,402,551 HUF, local result 250,150 versus 250,155 HUF if the total differs by +8 HUF and all other stages are unchanged. The alternative was a hypothesis; the user subsequently reported the actual 250,150 HUF result. A match cannot prove that every intermediate stage agrees. A mismatch should trigger source review, not arbitrary year-specific corrections.

## Status

The planned 2026 differential testing round is complete: 25 of 27 user-reported live observations match, two differ (`minimum-full`, `below-minimum`) consistently with omission of the statutory minimum adjustments, zero remain pending, and one case is local-only. The `compare` command deliberately exits 1 because the two differences remain visible; they are not counted as matches. Three published MÁK examples remain separate regression tests. Outstanding: raw JS inspection, official form rejection handling, non-representable special cases (supplementation, delays, proportional service, etc.) and date-version/legal review. Development of the Hungarian manual-entry UI can begin, but release and real-user estimates remain blocked. The official service is a developer-only oracle; the deployed calculator must never contact it or send user inputs outside the browser. No production runtime code or dependency changes in this phase.

## Phase 96 — new pending KATA baseline probes

The completed 27-case cohort above is unchanged. Three additional live-eligible synthetic cases (`kata-baseline-2015`, `kata-baseline-2019-higher`, `kata-baseline-2025`) replace one ordinary year in the existing historical earnings history with the corresponding statutory KATA base. Fixed 25-year service isolates netting, not a reconstruction of actual KATA entitlement or amount service. The official form cannot encode regime-specific detailed deductions. All three are pending; no previous observation is changed. The comparison now includes 30 live-eligible cases (25 matches, two documented differences, three pending at introduction) and one local-only case. See [KATA](KATA.md), phase 96. Use the same date and fresh form instructions; a match would validate only the simplified input/output path.

## Phase 109 — local PDF result audit

The successful simplified PDF test result now exposes a collapsed, read-only annual table of the actual prepared regular/bonus/exempt amounts and divisor, alongside engine-eligible gross, net and valorised earnings. The summary includes the period end, completed amount-service years, multiplier, total and monthly/degressed averages. Works with explicit conditional scenarios too; absent/excluded rows are not invented. A 1992 annual input is not automatically split for the official form. This is a local audit aid, not an external autofill/export; the existing oracle remains synthetic-only. Do not send real earnings to the project, AI tools or the oracle for research. No changes to assumptions, numerical rules, release gates or recorded independent observations.

## Phase 110 — explicitly requested private local console expression

The synthetic oracle and observation ledger remain unchanged in scope. For a private, user-controlled comparison of the already prepared simplified result, the historical Phase 110 command was (see Phase 329 below; the year-only option has been retired entirely):

```sh
npm run --silent pdf:probe -- --mak-fill --confirm-years=1989,1996,1998 /path/to/private.pdf
```

That historical year-selection command is no longer available. For an ordinary fully prepared history use `npm run --silent pdf:probe -- --mak-fill /path/to/private.pdf`. The start date is fixed to 2026-12-01, just as in the regular probe. The command reuses `prepareSimplifiedPdf` and `calculatePension`; it refuses incomplete preparations, unaccepted or unused confirmations, insufficient coverage for the official form, and unsupported 1992 annual input (no invented Jan–Feb/Mar–Dec split). It prints the console expression on stdout and local result/date/service/divisor instructions on stderr. The expression contains private financial amounts; do not share, record, commit or redirect it into project files. No raw PDF, identifiers, original text, source dates or ledger entries are included. Default probe modes remain amount-free.

This is an opt-in developer-side export, not production integration. The official page is external; pasting private earnings there may disclose them to that site's operator even before pressing Számol. Only the user decides whether to do that. The helper checks the origin, layout and empty earnings fields, warns before filling, leaves both service years and the date to manual selection, and does not submit or invoke the site's service selector widget. Set the date using the official calendar first, open a fresh form, verify the inputs, and submit manually if desired. A match tests the same prepared inputs, not the underlying PDF assumptions. No actual private data in repository fixtures or independent synthetic observations. No changes to numerical rules or release gates.


## Phase 111 — first authentic-document conditional comparison

On 2026-11-27, a local development user reported an exact final-amount match (zero HUF difference) between the conditional simplified PDF calculation and the official MÁK calculator after using the phase-110 private form helper. This is a user-reported live observation, not an independently inspected form submission, authority award decision, or reproducible synthetic fixture. The comparison used the 2026 award preview and the same prepared annual inputs, divisor and completed amount-service years as intended by the helper. Neither the actual submission nor its intermediate MÁK results were inspected.

This is the first reported complete authentic-document conditional calculation and external comparison in the project. It demonstrates that the local import/preparation/export workflow can reach a numerical result on an authentic history and that the final simplified arithmetic agrees for the prepared inputs in this case. It does **not** independently validate the extracted fields, legal eligibility, missing-earnings treatment, historical ceilings, benefit exclusion, proportional service, or the conditional assumptions introduced in phases 105, 107 and 108. In particular, both calculators received the same assumptions rather than independently resolving them from the original document. It also says nothing about the detailed estimate, which was not calculated.

Keep this observation separate from the reproducible synthetic oracle ledger. No PDF, source rows, personal amounts, service durations, console expression, screenshots or identifiers are stored. No new synthetic observation is added: the ledger remains 25 matches, two documented differences, three pending KATA probes and one local-only case. Preserve those differences and the existing legal evidence levels. No release gate is satisfied by this observation alone; the deployed preview remains synthetic-only.

Next: enable a separately labelled conditional detailed development comparison using exactly the same accepted preparation and service assumptions, initially only for existing supported ordinary-income refinements. Keep unresolved refinements visible and preserve the original simplified result. Do not equate an exclusion-only benefit baseline with a completed favourable-benefit comparison. See [ESTIMATION-MODES](ESTIMATION-MODES.md) and [ROADMAP](ROADMAP.md).

## Phase 181 — local two-mode reconciliation and synthetic ordinary control

The historical local `pdf:probe -- --compare-modes [--confirm-years=YYYY,...] /path/to/private.pdf` command (year option retired in Phase 329) uses the same complete `estimatePdfComparison` as the browser for the fixed 2026-12-01 award preview. It emits sensitive private JSON: preparation and detailed decisions, actual annual eligible gross, divisor, calculated contribution deductions, notional tax, net and valorised earnings for each mode, signed detailed-minus-simplified differences, and final calculation stages. Annual differences must reconcile to total valorised earnings and divisor differences. Missing, duplicate or unused scenario confirmations, failed comparisons, favourable-branch comparisons, supplemented histories and mismatched annual coverage are not silently substituted. The default probe remains amount-free; no real records belong in the repository or observation ledger. The report is local only and should not be shared. No change to calculation formulas or evidence status.

The report also indicates whether the existing strict private MÁK helper can prepare an export. EKHO years are **not equivalent** to ordinary gross rows on the official form: both local modes apply the same conditional 61% gross conversion and special 5.5% deduction. Removing the special marker, or adjusting gross amounts to force the same net, would test different or circular inputs. Other recently added conditional scenarios remain unverified for the private helper; its guard is unchanged. No external submission of authentic data is needed for this phase.

A separate invented ordinary-only control, `mixed-history-ordinary-control`, exercises historical partial divisors, regular earnings and bonuses, 1993 already-capped aggregates and the 2011–2013 tax/ceiling transitions. It uses no EKHO or special contractual deduction. Local result: 283,820 HUF, 7,596 divisor days, 25 completed service years, award start 2026-12-01. Run `npm run oracle -- show mixed-history-ordinary-control` and `npm run --silent oracle -- fill mixed-history-ordinary-control` for the synthetic form expression. Select period end 2026-11-30 and 25 service years as usual. The observation is pending; a match would support ordinary form arithmetic only, not the conditional PDF classifications or EKHO netting. Existing observations remain immutable. Independent pension-specific EKHO calculation evidence and authentic award comparisons are still needed.


## Phase 182 — observed ordinary control

On 2026-11-28 the user reported the live MÁK result of 283,820 HUF with a
result screenshot following the phase-181 synthetic control instructions.
The intended exact inputs and observation date are now recorded with the
existing `oracle record` command. The form submission itself was not inspected.
The result equals the local calculation; the ledger now has 26 matches, two
previously documented differences, three pending KATA probes and one local-only
case. The comparison still exits 1 because the minimum-pension differences
remain. This corroborates the tested ordinary arithmetic, not PDF classification,
EKHO, contractual deductions or unobserved intermediate results. No real
records, amounts or screenshots are stored. No release-gate change.

## Phase 215 — Isolated zero-day payment research

These synthetic boundary probes deliberately include inputs rejected by the
local statutory engine. They are separate from the normal comparison ledger.
No runtime code, actual records, submission automation or expected results.

Run `node scripts/oracle-zero-days.mjs list` to enumerate probes, `show ID`
for the exact rows or `fill ID` for the established guarded browser-console
helper. Use a fresh empty official form for each probe and manually select
2026.11.30, 40 service years; verify all fields and click Számol yourself.
Report any validation text or actual amount, including whether the zero-day
row retained both its earnings and day count after submission. Do not record
an error as zero or reuse a result with a different period end.

| ID | Control | Difference |
| --- | --- | --- |
| award-bonus | Existing service-40 (414,320 HUF) | 2026: 1,200,000 HUF bonus, 0 days |
| award-regular | Existing service-40 | 2026: 1,200,000 HUF regular, 0 days |
| prior-control | Independent synthetic history | 2005: 1,200,000 HUF, 365 days replaces 2025 wage row |
| prior-bonus | prior-control | 2025: 1,200,000 HUF bonus, 0 days |

All histories retain 7,305 earning days. A rejected row, ignored payment,
accepted payment, or other error are different outcomes. A matching total
alone does not establish a general legal rule, especially for progressive
historical PIT or contribution ceilings. Observations recorded in Phase 216 below.

## Phase 216 — Observed zero-day payment probes

User-reported live MÁK results on 2026-11-29, supported by screenshots of
all four synthetic probes. The screenshots show the relevant input row(s),
40 service years and the result or validation error. Earlier rows and the
server-side calculation were not independently inspected. The intended award
start is 2026-12-01 (period end 2026-11-30).

| Probe | Observed outcome | Local control (HUF) |
| --- | --- | ---: |
| award-bonus | 414,320 HUF; bonus remains 1,200,000, days 0 | 414,320 |
| award-regular | Validation error for 2026; regular 1,200,000, days 0 | 414,320 |
| prior-control | 419,710 HUF | 419,710 |
| prior-bonus | 419,710 HUF; bonus remains 1,200,000, days 0 | 419,710 |

The validation error says annual income and divisor days must both be
provided if either is provided. In these two tested bonus-only cases the
visible result is indistinguishable from omitting the bonus, despite the
amount remaining in the form. This supports an observed form behaviour,
not a claim about its internal implementation or all years/income types.
The two controls reproduce exactly in the local engine (7,305 days each).
Regression tests compare those controls and verify that the raw positive
zero-day inputs remain rejected by the statutory engine. The comparison
controls are synthetic, deliberately not a preprocessing fallback for
actual documents. No new entries in the ordinary oracle ledger; the
separate observations above preserve the validation failure as an error,
not a numeric result. No change to release gates.

## Phase 323 — sequential private helper consent boundary

The Phase 110 `--confirm-years=1989,1996,1998` example is historical: as of
Phase 323, the year-only CLI cannot authorize the sequential JENYI/JEL
component. The local programmatic private MÁK and comparison helpers accept an
issued `composed-sequential-1996-netting` scope tied to the exact review and
all four source records, plus explicitly accepted still-legacy missing/mixed
years where applicable. Do not silently mint that scope from a year list.
The original simplified form-input compatibility is retained under scoped
consent, not independently verified; all other export, privacy and release
restrictions remain. No new live observation.

## Phase 325 — mixed 1998 private helper consent boundary

The historical Phase 110 year-list CLI also no longer authorizes the mixed
1998 component. The programmatic private MÁK and comparison helpers require
an issued `composed-mixed-1998-netting` scope tied to the exact review and all
five source records. Preserve exact supported combinations with sequential
1996 (now separately scoped) and legacy missing earnings, with no silent
translation from year lists. Unmatched and duplicate tokens are rejected.
No external contact, new live observation or independent validation; all
existing form representability, privacy and release restrictions remain.


## Phase 329 — retirement of year-only private CLI consent

Both `--mak-fill` and `--compare-modes` now take exactly one PDF path;
`--confirm-years` is rejected before file lookup. Automatic complete careers
can still use these commands. Conditional comparisons and supported private
form exports use the local programmatic `privateModeComparison(review,
{confirmations})` and `privateMakFill(review,{confirmations})` helpers with
issued, exact review-bound assumption scopes after explicit local consent.
For missing earnings the scopes are insurance-only and year-specific. There
is no automatic token translation from year lists. All existing form
representability, coverage, privacy and other-family restrictions remain;
no external form was contacted and no new independent observations were added.
