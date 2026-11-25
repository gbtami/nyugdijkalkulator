# Official calculator comparison — phase 4 (2026-11-25)

Reference: https://kalkulator.onyf.hu/kalkulacio.xhtml?prePage=ok and the MÁK description linked in SOURCES.md. The visible form has 40 earnings periods (1988–2026 with a split in 1992), tax-exempt income fields in 1988–90, divisor days, and 15–50+ service years. Its `.xhtml` path and `ui-button` labels suggest JSF/PrimeFaces, but raw page source and network traffic could not be inspected in the research environment. Direct HTTP DNS lookup failed; the web reader exposed rendered text only. The location of the business logic is **not confirmed**. No live form submissions were performed. This suite does not establish official parity.

## Inspect the implementation locally (Firefox)

Open a fresh official calculator with no personal data. `npm run --silent oracle -- inspect` prints a small read-only browser-console expression. Review it and paste it into Firefox DevTools Console. It reports public script paths, form methods, presence of Faces view state and PrimeFaces, and the 2026 row input types and editable/visible state, not values, tokens or cookies. View Source and Debugger can also reveal JSF resources (e.g. `javax.faces.resource`, `primefaces.js`) and application-specific scripts. Inspect the actual scripts, not merely filenames, for arithmetic. With Network open, manually submit one synthetic case. A POST/XHR carrying earnings and returning a computed amount is evidence of server-side calculation; a POST alone is not conclusive. Do not share HAR files, session IDs, cookies or view-state tokens. Never submit real personal data for this research.

## Manual differential testing

The suite contains only fixed synthetic inputs. Start date is 2026-12-01, chosen within the award year and after the research date; confirm the official form accepts that date. If its date window has changed, do not reuse results with a different date or year. `tests/oracle/cases.mjs` is the input specification. All cases have sufficient coverage, no delayed increase and equal recognised/amount service time. The official form cannot express all of our engine's richer inputs. Very low salaries are artificial boundary probes, not claims about real lawful payroll; a validation rejection is evidence about the form, not a numeric result. Historical gross values are eligible contribution bases; capped mixed income is not fabricated. The 1992 split assumes regular earnings/bonus were within each applicable monthly ceiling. No raw above-cap data are used in capped years because form semantics have not been verified.

```sh
npm run oracle -- list
npm run oracle -- show service-20
npm run --silent oracle -- fill service-20
```

Open a new blank official form for each case. Either enter the `show` rows by hand or review and paste the `fill` expression into the console. Set the commencement date first, especially for scenarios that include 2026 earnings. It checks origin, layout, field counts for requested periods and absence of pre-existing earnings (including omitted periods), fills only synthetic earnings and does **not** click or submit. It was tested against a simulated DOM, not the live page. If the form differs, use manual entry. No auto-submission, scraping loop, request replay or production integration. Inspect all filled fields (including numeric widget formatting); if the widgets do not recognise values assigned directly, use ordinary manual input. Manually set the commencement date and service years exactly as `show` specifies. Leave omitted rows blank, confirming no earnings. Click Számol yourself. Record the monthly amount before looking at the local prediction to reduce confirmation bias.

```sh
# Replace AMOUNT and DATE with the actual result and observation date.
npm run oracle -- record service-20 AMOUNT DATE
npm run oracle -- compare
```

The record command accepts only a named synthetic case, integer HUF and a 2026 observation date. It stores the exact submitted-intended inputs with the user-observed value in `tests/oracle/observations.json`. It refuses accidental overwrite; if correcting a recording, review the diff explicitly. A result is invalid if fields or date actually differed. Record rejections or intermediate output separately in an issue or a note using synthetic values only; do not invent an amount. `compare` exits 0 only if all cases have observed matching values; 1 on differences; 2 if pending without differences. Ordinary `npm test` checks harness integrity and local scenarios, not live parity. No production runtime code or dependency changes.

Suggested first cases: `service-20`, `minimum-full`, `below-minimum`, `degression-mid`, `supergross-2012`, `rounding-2001`, `split-1992`. The last rounding probe has its 2025 gross fixed at 2,401,212 HUF to expose the known 2001 discrepancy: local 172,665 versus 172,670 HUF if the aggregate differs by +8 HUF and all other stages are unchanged. This is a diagnostic hypothesis, not an official expected value; a final match cannot prove that every intermediate rounding stage agrees. A mismatch should trigger legal/source review, not arbitrary year-specific corrections.

## Status

28 synthetic cases executed locally; zero official observations at patch creation. The three published MÁK worked-example fixtures remain separate tests. Outstanding: live comparisons, raw JS inspection, official form rejection handling, non-representable special cases (supplementation, delays, proportional service, etc.) and date-version/legal review. Release remains blocked. The official service is a developer-only oracle; the deployed calculator must never contact it or send any user inputs outside the browser.
