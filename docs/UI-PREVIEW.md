# Hungarian single-page development preview

This is a synthetic-data test interface, not a released pension estimator. The outstanding legal and privacy release conditions in ROADMAP.md and PRIVACY.md still apply. Do not use real personal information, even locally, during this phase. No production feature or dependency was added to the engine.

## Architecture

- `index.html`: semantic HTML, Hungarian copy, form controls and result containers. The submit button is disabled until JavaScript installs event listeners. No field names, form submission endpoint, external assets or inline scripts/styles; existing restrictive CSP remains in place (`connect-src 'none'`, `form-action 'none'`).
- `styles.css`: system fonts, native controls, responsive cards and a horizontally scrollable earnings table with sticky headers. No CSS framework.
- `src/main.ts`: creates annual rows, reads fields, manages form and result state and renders trace values as text. Results and confirmation are invalidated when inputs change. Reset removes all form values and rendered results. `autocomplete=off` is a hint to the browser, not a guarantee about browser-managed state. No app storage or network APIs.
- `src/form-data.ts`: pure UI adapter, validated integer parsing, date-specific available days, conversion from years + days to statutory service days, input classification and explicit coverage check. It never changes the engine's calculations. `tests/form-data.test.mjs` compares adapter input and output with all 28 synthetic oracle cases, as well as validation boundaries.

## Scope decisions

- Award dates within 2026 only; date is the commencement date, not the last earnings day. Earlier legal versions are still under review.
- Recognised service time is entered as completed 365-day years plus remaining days. Full/partial type follows the domestic service-time boundary (20 unscaled years); no determination of eligibility. Optional shorter amount-time is independently entered; positive service below 15 amount-years is supported (phase 70); zero completed years requires at least one additional day.
- One annual row per year, 1988–2026, except for the 1992–93 transition. Optional bonus; exempt contribution-base field only for 1988–90. Blank or zero-only rows mean confirmed no earnings, not missing records. The default transition input is period-based: twelve months for 1992, January and February plus March–December for 1993. The existing `aggregateEarlyCeilings()` applies the period ceilings before annual aggregation and taxation. Partial uncapped months (January–February 1992) are accepted, but partial capped months and bonus-containing above-cap records remain unsupported in this mode. The alternative mode accepts independently verified already-capped annual amounts, as before, now explicitly selected instead of a per-row checkbox. Switching modes with existing data requires confirmation and clears the previous mode’s values. Only the chosen mode is submitted to the adapter. Other ordinary capped years assume eligible cap days equal divisor days. Mixed capped gross that the engine cannot allocate fails closed.
- No pre-1988 or minimum-wage supplementation in this UI: if earnings coverage is insufficient, reject the calculation. No delayed retirement increase (zero delay), special bases, advantageous benefit selection, concurrent-employment normalisation, distinct ceiling days, private fund adjustment or international cases. The user must confirm the applicable conditions. Those exclusions are UI scope decisions, not claims that the corresponding legislation is irrelevant.
- `Mintaadatok betöltése` loads the same synthetic data as `service-40` (2026-12-01, 40 years, 2006–2025, 3,600,000 HUF each year). It never auto-confirms the input. Expected 414,320 HUF. The engine trace provides the summary and annual table; deeper per-year tax breakdown and PDF import are later enhancements.

## Local browser smoke tests (synthetic only)

Run `npm test`, `npm run build`, and `npm run dev` (port 8000). Open a fresh tab in Firefox or Chromium. In browser developer tools, enable network logging, then wait for the static assets to finish loading. No third-party assets should appear. Switch the browser offline (or disconnect the network after loading).

1. Confirm the 37 ordinary annual rows and the two transition groups exist (12 period rows in 1992, three in 1993); test desktop and narrow mobile viewport, keyboard tab order, focus visibility and horizontal table scrolling. Check that a screen reader announces field year and purpose and that labels/headers are understandable.
2. Load the example. Check 2006–2025 rows are populated, 40 years, date 2026-12-01. Click Számítás before confirming: a Hungarian error should appear; there must be no result. Confirm the test-data checkbox, calculate; expect **414 320 Ft**. Expand annual details: 20 rows. Check the focus moves to the result heading and there is no page-wide horizontal scrolling.
3. Edit the 2025 regular earnings: result and confirmation should disappear. Enter a nonnumeric value and calculate: error should focus the offending field. Try 367 divisor days in 2024, 335 days in 2026 for the demo date and 2027 commencement (invalid). Test a reduced amount-time longer than the original service time, missing day counts, insufficient coverage and the unsupported 1992/93 period cases listed below. No invalid scenario may produce a result.
4. Click Adatok törlése: all values including date, amount-time, historical rows, confirmations, visible and hidden result content should be cleared. Check network requests since asset load (none expected) and storage inspector (no app-created cookies, local/session storage, IndexedDB or service workers). Reload and confirm no app-restored inputs; separately check browser-managed form restoration and back/forward cache.
5. Verify CSP and offline behavior using a real browser before releasing. No live pension data; do not send any input to the official calculator or third parties.

Automated Node tests cover the adapter; they do not prove DOM behavior, screen reader usability, privacy compliance or a working offline UI. Browser navigation to the local test server was blocked by the development environment's Chromium policy, so these real-browser checks remain pending. No claim of GDPR certification. Full production response headers and privacy notice still require deployment review.

## Phase 19: historical transition and contextual help

The default period entry reuses the existing provisional normaliser; it is not a new independent verification of the 1992–93 historical rules. The 1992/93 independently verified annual input path remains available to avoid losing functionality for already-normalised records. The adapter accepts either annual or period input, never both. No new historical rule is inferred for partial capped months. The uncapped January–February 1992 path now accepts partial months because there is no ceiling to prorate. See PENSION-ENGINE.md and SOURCES.md.

`src/help-content.ts` contains 12 local Hungarian topics with short definitions, detailed explanations, examples and textual statutory/official references. `src/help.ts` provides a reusable native dialog, a hover/focus tooltip outside the scrollable table, and focus restoration. The tooltip uses only viewport coordinates for positioning; no input values or external resources are used. Help buttons are not submit buttons. No network or storage APIs are added.

Additional browser smoke checks (synthetic only):

1. Load the demo, add a full March 1992 with regular earnings 90,000 HUF and 31 days. After confirming and calculating, the annual trace for 1992 should show 75,000 HUF eligible gross. Add an uncapped January 1992 with 90,000 HUF and 20 days; the year's eligible gross becomes 165,000 HUF. Try a March row with 15 days or a bonus causing the cap to be exceeded: calculation must fail and focus the relevant field.
2. Choose the verified annual mode for 1992. Confirm the mode switch clears the prior period values (Cancel must preserve them). Enter independently verified synthetic annual amounts; switch back and ensure no hidden values affect the calculation. Reset should clear both modes, restore period defaults and remove results. Demo overwrite protection also includes hidden input controls.
3. Hover a help icon, then move the pointer onto the tooltip. Keyboard Tab should display the same short explanation, Escape dismiss it, and Enter/Space should open the native dialog. Click/tap the help icon on mobile. The dialog should have a visible title, readable paragraphs, source note, close button, Escape support, focus confinement and focus restoration. Opening help must not clear the form or trigger calculation. Test icons in the sticky table header, result summary and near viewport edges; test the previous basic-field alignment at desktop and mobile widths.
4. Repeat offline after static assets load. Help must work without requesting resources. Browser-managed state and the outstanding privacy/release gates remain unchanged.

Automated tests verify annual and period adapter parity, both cap transitions, invalid/mixed period input, static help content and dialog markup. They do not establish live DOM accessibility or layout; Chromium local navigation was blocked by the environment.

### Incomplete PDF debugging smoke test

Use invented records only. Check that a partial proposal is visible but cannot
be transferred until the user explicitly enables `Hiányos tesztszámítás engedélyezése`. Inspect source rows, confirm a partial transfer, then edit the
transferred amount and verify that calculation is blocked until re-confirmed.
Check explicit omission of an unresolved year is labelled differently from
verified zero earnings. The result must display the incomplete-year list and
warning, while the ordinary coverage check remains active. Clear the PDF and
verify the mode and review state disappear. The existing complete synthetic
career PDFs must still yield 274,490 Ft without enabling incomplete debug mode.


Expanded nonemployee preview smoke test: open the 2009 extra row and confirm
that the displayed window ends on June 30, and that a later payment date is
rejected. In the 2024 extra row, enter a synthetic taxable base of 1,000,000
Ft for July–December alongside 1,000,000 Ft ordinary earnings for the other
part of the year, 366 verified divisor days, and confirm the standard
unified regime. There must be no ceiling-days input. With the rest of the
synthetic demo history retained, the annual trace should show 185,000 Ft
separate contribution deduction and 1,385,500 Ft annual net. Editing the
annual amount or dates must clear the regime confirmation. Reset must clear
all added fields. Browser checks are still required; this is not a public
release test or authority-validated nonemployee pension example.

## Phase 45: estimation methods

The introduction explains the planned simplified and detailed estimates and the
missing-data policy. The current single test result and per-year review guards
are unchanged; the debug-only incomplete mode no longer uses the name of the
planned simplified estimate. See [ESTIMATION-MODES](ESTIMATION-MODES.md). In
Firefox verify that the introduction expands and collapses, that the demo still
returns 414,320 HUF, and that the incomplete PDF button and result warning use
the new labels without changing the confirmation requirements.

## Phase 48: PDF-first developer preview

The primary panel contains the shared commencement date, synthetic PDF file
selector and automatic result or blockers. The result is visible without
opening the initially collapsed `Kézi fejlesztői tesztek és PDF-ellenőrzés`
panel or pressing a calculation button. The assumptions are initially open;
annual preparation details are expandable. Manual PDF review, form, result and
favourable-benefit demo live in the developer panel. Manual and import status
messages have separate DOM targets. The same date is read by both methods,
but its input listener is now outside the manual form. No engine, preparation
rule or review guard has changed. The date is still locked after import, and
clearing the imported PDF clears the entire input state including the date.

Firefox smoke checks (synthetic only):

1. Start with the developer panel closed. Set 2026-12-01 and import the
   `--early-ceilings` fixture. Expect **327,105 HUF**, 8,036 divisor days,
   22 years 6 days; no annual confirmation is required. Verify the
   1992–93 trace and assumptions are accessible without opening developer tools.
2. Open developer tools: manual review still reports unresolved years. Press
   `Kézi tesztszámítás` without resolving them; only the manual result is
   blocked, and the automatic amount remains visible and unchanged. Check
   the source dialog, `Kereseti sorhoz` focus, and manual field changes.
3. Clear the PDF and confirm. Both result containers, review/source dialog,
   manual values and date are cleared; file and date controls are enabled.
   Enter the date again and import `--career`; expect **274,490 HUF**.
   Repeat with `--concurrent`: an unavailable result, not zero, is expected.
4. Without a PDF, load the manual example and confirm; expect **414,320 HUF**.
   Change the shared date and verify the manual result and confirmation are
   invalidated and annual day limits update. Verify clear, narrow layout and
   keyboard interaction. The browser environment here blocked localhost
   navigation; actual DOM interaction checks remain outstanding.

Phase 49: the primary PDF panel also reports the 1994–2012 aggregate ceiling
assumption and affected annual amounts, daily limits and paid-day counts.
Use the fictional `--daily-ceilings` fixture at 2026-12-01: expect 348,045 HUF,
8,220 divisor days and 22 years 190 days service; no manual confirmations.
The developer review still flags above-ceiling rows. See ESTIMATION-MODES.

Phase 116: the conditional detailed panel has an additional collapsed
“Ellátások – matematikai felső korlát (kutatási teszt)” diagnostic. It displays
monthly-average upper bounds, not pension amounts; incomplete or clipped annual
bases remain inconclusive, and the combined test requires every bound. No
change to the existing results, deferred years or synthetic-only release gate.

## Phase 154: overview-first PDF workflow

The existing 2026 synthetic-only automatic PDF workflow is retained. The
first view shows the document interval, both available monthly test amounts
and their signed difference, service context, blocking reasons, and an
explicit warning if the calculation is conditional or uses assumptions.
The document-only scope (no earnings or service beyond the PDF, no forecast)
is always visible. Conditional research actions are collapsed by default,
retain their original individual confirmations, and a selected scenario and
its reset remain visible. The result heading receives focus after a confirmed
scenario change. No automatic scenario selection is introduced.

The expandable calculation view contains the unchanged exact annual input
and trace, per-year refinements, assumptions, and annual preparation. The
separate expert research view contains the unchanged benefit bound and GYES
research diagnostics, when available. The separate manual developer form and
PDF source review remain available. No change to calculation, preparation,
PDF reading, data persistence, or supported award dates; the public release
gate is unchanged.

Synthetic browser checks: load a supported ordinary career, verify both
result panels and document scope precede closed calculation details; open the
annual audit and check its unchanged result. Load a blocked career and check
that blockers remain visible, then exercise available conditional actions
(cancel, confirm, add another scenario, reset). Check expert diagnostics on
a conditional benefit career, clear the PDF and inspect that all result and
expert content is removed. Check keyboard access and narrow layout. No real
applicant records.

Automated renderer structure tests use a minimal element double, not a real
browser. Local Chromium navigation was blocked by the environment
(`ERR_BLOCKED_BY_ADMINISTRATOR`), so interactive smoke checks remain pending.


## Phase 155: actionable conditional test

The blocked overview offers a single explicit acceptance button for all remaining
individually supported conditional scenarios only if their combined test
passes the existing engine gates. Clicking the button accepts the visible
assumptions and runs the test directly, without a redundant browser dialog.
The missing-data warning is shown inline before the button. No automatic selection, generic omission,
manual-data requirement or public release approval. Individual developer
controls remain available. Show the reported service and document coverage
(including an uncovered tail) even if no amount is available. The overview
separates blockers, bidirectional uncertainty, and possible favourable
benefit inclusion; favourable-only messages do not certify the ordinary
calculation or claim a lower bound for the entire estimate.

## Phase 156: recent employment test

After an available PDF-only calculation, show a separate recent employment
panel when the supported month window is nonempty. The first row defaults to
the first eligible month and the end of that calendar year (or last eligible
month). Add rows for changes in monthly wage or hours. An explicit calculation
button accepts the visible scenario assumptions; editing, adding or deleting
rows clears its previous result. Show separate supplemented monthly test
amounts, differences from the unchanged PDF-only amounts, annual gross/net,
additional entitlement/amount days, divisor and uncovered days. The browser
month input may fall back to a YYYY-MM text field. Switching the historical
scenario or clearing the PDF discards the supplements, which exist only in the
rendered panel; no storage or network. No future award support or release-gate
change. Synthetic renderer tests are not real browser verification.


## Phase 160: forecast-first planning workflow

The shared date is explicitly labelled as the 2026 PDF base test, not the
planned 2027 commencement date. The recent employment fields show the full
supported planning window; the 2027 forecast is the primary action, and the
2026 comparison is an optional disclosure (open if forecasting is unavailable).
When a wage row extends past the 2026 test cutoff, disable only that comparison
and explain the exact cutoff. Do not truncate earnings or bypass validation.
Wage edits invalidate both results; forecast-only edits invalidate only the
forecast, and running the comparison does not discard the forecast. The two
forecast amounts, date, service multiplier, covered periods, and simplified
wage-growth scenario range are visible, with the exact scenarios and attribution
still available. The range is not a probability interval or an error bound.
The ordinary earnings scope and the unchanged assumptions/uncertainty are
retained; technical explanations are expandable. Month and number controls use
consistent sizing, narrow wage rows stack, and the sensitivity table has a
keyboard-focusable labelled scrolling region. No new calculation rules, data
storage, network access or release permission. Synthetic DOM tests exercise
cutoff disabling, the primary action, and independent result invalidation.

## Phase 161: one primary amount and plain language

Show the simplified test/forecast amount as the primary result. The detailed
comparison and three-scenario table remain available in closed native details;
all calculations and the separate breakdown remain unchanged. Label the range
with the actual lower/upper wage-growth assumptions (including clipped bounds),
not statistical terminology. Preserve visible missing-period, conditional
assumption and eligibility warnings and the synthetic-only release gate.
Shorten the ordinary workflow copy; retain technical scope and audit details
on demand. Renderer tests check the primary amount against the scenario engine,
closed comparisons, the explicit growth assumptions and visible warnings.
Real-browser layout and accessibility verification remains outstanding.

## Phase 389: visible later-earnings recalculation

In the result-first user interface, supersede Phase 160's collapsed 2026 action: place the 2026 recalculation
button, cutoff explanation and result immediately after the wage rows and
add-row action. Keep the separately labelled 2027 forecast below it. Neither
action requires expanding a details element. Preserve the supported month
window, explicit scoped historical acceptance, cutoff disabling, independent
result invalidation and all result qualifications. No engine or release-gate
changes.
The legacy developer renderer retains its frozen layout for parity tests.
