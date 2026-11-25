# Hungarian single-page development preview

This is a synthetic-data test interface, not a released pension estimator. The outstanding legal and privacy release conditions in ROADMAP.md and PRIVACY.md still apply. Do not use real personal information, even locally, during this phase. No production feature or dependency was added to the engine.

## Architecture

- `index.html`: semantic HTML, Hungarian copy, form controls and result containers. The submit button is disabled until JavaScript installs event listeners. No field names, form submission endpoint, external assets or inline scripts/styles; existing restrictive CSP remains in place (`connect-src 'none'`, `form-action 'none'`).
- `styles.css`: system fonts, native controls, responsive cards and a horizontally scrollable earnings table with sticky headers. No CSS framework.
- `src/main.ts`: creates annual rows, reads fields, manages form and result state and renders trace values as text. Results and confirmation are invalidated when inputs change. Reset removes all form values and rendered results. `autocomplete=off` is a hint to the browser, not a guarantee about browser-managed state. No app storage or network APIs.
- `src/form-data.ts`: pure UI adapter, validated integer parsing, date-specific available days, conversion from years + days to statutory service days, input classification and explicit coverage check. It never changes the engine's calculations. `tests/form-data.test.mjs` compares adapter input and output with all 28 synthetic oracle cases, as well as validation boundaries.

## Scope decisions

- Award dates within 2026 only; date is the commencement date, not the last earnings day. Earlier legal versions are still under review.
- Recognised service time is entered as completed 365-day years plus remaining days. Full/partial type follows the domestic service-time boundary (20 unscaled years); no determination of eligibility. Optional shorter amount-time is independently entered; less than 15 amount-years unsupported by engine.
- One annual row per year, 1988–2026. Optional bonus; exempt contribution-base field only for 1988–90. Blank or zero-only rows mean confirmed no earnings, not missing records. The 1992 and 1993 rows accept only independently verified already-capped combined annual amounts with explicit checkbox; this preview does not reconstruct monthly ceilings or the 1992 split. Other ordinary capped years assume eligible cap days equal divisor days. Mixed capped gross that the engine cannot allocate fails closed.
- No pre-1988 or minimum-wage supplementation in this UI: if earnings coverage is insufficient, reject the calculation. No delayed retirement increase (zero delay), special bases, advantageous benefit selection, concurrent-employment normalisation, distinct ceiling days, private fund adjustment or international cases. The user must confirm the applicable conditions. Those exclusions are UI scope decisions, not claims that the corresponding legislation is irrelevant.
- `Mintaadatok betöltése` loads the same synthetic data as `service-40` (2026-12-01, 40 years, 2006–2025, 3,600,000 HUF each year). It never auto-confirms the input. Expected 414,320 HUF. The engine trace provides the summary and annual table; deeper per-year tax breakdown and PDF import are later enhancements.

## Local browser smoke tests (synthetic only)

Run `npm test`, `npm run build`, and `npm run dev` (port 8000). Open a fresh tab in Firefox or Chromium. In browser developer tools, enable network logging, then wait for the static assets to finish loading. No third-party assets should appear. Switch the browser offline (or disconnect the network after loading).

1. Confirm the 39 annual rows exist; test desktop and narrow mobile viewport, keyboard tab order, focus visibility and horizontal table scrolling. Check that a screen reader announces field year and purpose and that labels/headers are understandable.
2. Load the example. Check 2006–2025 rows are populated, 40 years, date 2026-12-01. Click Számítás before confirming: a Hungarian error should appear; there must be no result. Confirm the test-data checkbox, calculate; expect **414 320 Ft**. Expand annual details: 20 rows. Check the focus moves to the result heading and there is no page-wide horizontal scrolling.
3. Edit the 2025 regular earnings: result and confirmation should disappear. Enter a nonnumeric value and calculate: error should focus the offending field. Try 367 divisor days in 2024, 335 days in 2026 for the demo date and 2027 commencement (invalid). Test a reduced amount-time longer than the original service time, missing day counts, insufficient coverage and 1992/93 cap confirmation. No invalid scenario may produce a result.
4. Click Adatok törlése: all values including date, amount-time, historical rows, confirmations, visible and hidden result content should be cleared. Check network requests since asset load (none expected) and storage inspector (no app-created cookies, local/session storage, IndexedDB or service workers). Reload and confirm no app-restored inputs; separately check browser-managed form restoration and back/forward cache.
5. Verify CSP and offline behavior using a real browser before releasing. No live pension data; do not send any input to the official calculator or third parties.

Automated Node tests cover the adapter; they do not prove DOM behavior, screen reader usability, privacy compliance or a working offline UI. Browser navigation to the local test server was blocked by the development environment's Chromium policy, so these real-browser checks remain pending. No claim of GDPR certification. Full production response headers and privacy notice still require deployment review.
