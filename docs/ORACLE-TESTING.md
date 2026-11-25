# Official calculator comparison (2026-11-25)

Reference: https://kalkulator.onyf.hu/kalkulacio.xhtml?prePage=ok and the [official user guide](https://kalkulator.onyf.hu/resources/docs/nyugdijkalkulator-hasznalati-utmutato.pdf). The visible form has 40 earnings periods (1988–2026 with a split in 1992), tax-exempt income fields in 1988–90, divisor days, and 15–50+ service years. The user ran the read-only inspection in Firefox and reported `primeFaces: true` on 2026-11-25. This confirms the UI framework, not where the arithmetic runs. The raw scripts and network exchange have not been inspected. The research environment cannot submit the live form.

## Live findings

- The date field in the first cell of the 2026 row is mandatory even with zero earnings that year. It is the last day of the earnings period, so for our 2026-12-01 pension start, enter `2026.11.30`. The live form accepted that date.
- The original `service-20` case (4,748 earning days, 2013–2025) was rejected for insufficient divisor days when the period ended 2026-11-25. The `service-40` case (7,305 days, 2006–2025) was accepted with period end 2026-11-30. The user guide and these observations suggest the form requires half the full calendar interval from 1988-01-01 to the period end inclusive: 7,107 days for our chosen date. This precise cutoff is inferred, not tested at the boundary. It is an oracle-only constraint, not a change to the statutory engine's coverage/supplementation rule.
- The live `service-40` result was **414,320 HUF**, matching the local engine exactly (user screenshot, 2026-11-25). Its inputs are unchanged; the observation and exact form rows are recorded in `tests/oracle/observations.json`. The screenshot is not included in the repository.

- The user reported **250,150 HUF** for `rounding-2001` on 2026-11-25, following the specified synthetic scenario (text report, not a screenshot). This matches the current engine, rather than the 250,155 HUF alternative with +8 HUF valorised earnings. This supports retaining the current rounding policy; the published 2001 intermediate discrepancy remains documented.

## Inspect the implementation locally (Firefox)

Open a fresh official calculator with no personal data. `npm run --silent oracle -- inspect` prints a read-only browser-console expression. Review it and paste it into Firefox DevTools Console. It reports public script paths, form methods, presence of Faces view state and PrimeFaces, and the 2026 row input types and editable/visible state, not values, tokens or cookies. Expand the returned object, or immediately execute `copy(JSON.stringify($_, null, 2))` to copy it. View Source and Debugger can also reveal JSF resources (e.g. `javax.faces.resource`, `primefaces.js`) and application-specific scripts. Inspect actual scripts, not merely filenames, for arithmetic. With Network open, manually submit one synthetic case. A POST/XHR carrying earnings and returning a computed amount is evidence of server-side calculation; a POST alone is not conclusive. Do not share HAR files, session IDs, cookies or view-state tokens. Never submit real personal data for this research.

## Manual differential testing

All scenarios use pension start 2026-12-01 and official period end 2026-11-30. If the date is no longer accepted, do not silently reuse results with a different date or year. `tests/oracle/cases.mjs` is the input specification. The revised suite has 27 live-eligible cases meeting the inferred 7,107-day minimum and one local-only (`service-15`), whose unscaled 15-year service cannot cover that much time. This is not a failure of the statutory pension engine. The 19-year cases contain 7,140 earnings days and 19 completed recognised years (with extra days); the official selector takes completed years only. All cases have sufficient statutory coverage, no supplementation or delayed increase, equal recognised/amount service time, and no more earnings days than recognised service days. For the full 20-year calendar histories we account for leap days in the local service-day count. Low salaries are artificial boundary probes, not claims about real lawful payroll. A validation rejection is evidence about the form, not a numeric result. Historical gross values are eligible contribution bases, not raw above-cap mixed income. The 1992 split assumes the amounts were within each applicable monthly ceiling.

```sh
npm run oracle -- list
npm run oracle -- show service-20
npm run --silent oracle -- fill service-20
```

Open a new blank official form for each distinct earnings history. Set the **period end** to `2026.11.30` before or after running the helper (before is preferable for `partial-2026`). Either enter the `show` rows by hand or review and paste the `fill` expression into the console. It checks origin, layout, per-column field counts for requested periods and absence of pre-existing earnings (including omitted periods); the date field is separate and left untouched. It rejects a conflicting preselected date. The helper fills only synthetic earnings and does **not** click or submit. The revised helper is tested against a simulated DOM reflecting the live screenshots, not yet against the live site. If the form differs, use manual entry. No auto-submission, scraping loop, request replay or production integration. Verify all filled fields and set service years exactly as `show` specifies. Leave omitted rows blank, confirming no earnings. Click Számol yourself. Record the result before viewing the local prediction to reduce confirmation bias.

For service multiplier comparisons, identical earnings rows can be reused by changing only service years and recalculating: `service-19`, `service-20`, `service-25`, `service-26` form one cohort; `service-36`, `service-37`, `service-40`, `service-41`, `service-49`, `service-50` another. Always verify unchanged fields and date. Never reuse a previously filled form for a different earnings history.

```sh
# Replace AMOUNT and DATE with actual result and observation date.
npm run oracle -- record service-20 AMOUNT DATE
npm run oracle -- compare
```

The record command accepts only live-eligible named synthetic cases, integer HUF and a 2026 observation date. It stores exact intended inputs with the user-observed value in `tests/oracle/observations.json` and refuses overwrite. If correcting an observation, review the diff explicitly. Results are invalid if fields or date actually differed. Record rejections separately with synthetic values only; do not invent amounts. `compare` exits 0 only if all live-eligible cases have observed matching values; 1 on differences; 2 if pending without differences. Local-only cases are excluded from the comparison count. Ordinary `npm test` checks harness integrity, local scenarios and the confirmed service-40 and rounding-2001 fixtures, not full live parity.

Suggested priority after `service-40` and `rounding-2001`: `partial-2026`, `supergross-2012`, `minimum-full`, `below-minimum`, `split-1992`, `degression-mid`, then the remaining service-year cases. The rounding probe is recalibrated for the longer history: 2025 gross 2,402,551 HUF, local result 250,150 versus 250,155 HUF if the total differs by +8 HUF and all other stages are unchanged. The alternative was a hypothesis; the user subsequently reported the actual 250,150 HUF result. A match cannot prove that every intermediate stage agrees. A mismatch should trigger source review, not arbitrary year-specific corrections.

## Status

28 synthetic cases pass local tests, including 27 candidates for live comparison. Two official observations match, 25 remain pending, one is local-only. Three published MÁK examples remain separate regression tests. Outstanding: live comparisons, raw JS inspection, official form rejection handling, non-representable special cases (supplementation, delays, proportional service, etc.) and date-version/legal review. Release remains blocked. The official service is a developer-only oracle; the deployed calculator must never contact it or send user inputs outside the browser. No production runtime code or dependency changes in this phase.
