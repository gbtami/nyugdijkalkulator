# Registry interpretation and review preview

This phase adds a **conservative proposal layer**, not complete legal classification. The development preview still accepts only invented test inputs. Do not calculate a pension from unreviewed PDF records. No official personal records or extracted values belong in Git, fixtures or logs.

## Legal mapping

References (2026 award scope):

- [Tny. § 22](https://net.jogtar.hu/jogszabaly?docid=99700081.TV): eligible income and conditional inclusion of certain benefits; actual paid pension contributions are not the notional deduction.
- [Vhr. §§ 14–16](https://net.jogtar.hu/jogszabaly?docid=99700168.KOR): income and divisor-day calculation. The divisor concerns days with eligible earnings, not the total days of recognised service.
- [MÁK – pension amount calculation](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa): non-remunerated periods and benefits included only when advantageous. Paid leave and ordinary rest days are not unpaid periods.

Only simple ordinary employment records with a recognised category hint are used as provisional wage inputs. Category recognition is not legal adjudication. Multiline roles, contribution-base-only earnings, profit sharing, tax-exempt bonuses, other job types and conditional benefits remain unresolved. The engine's ordinary employee deductions cannot be applied indiscriminately to these records. Do not assume that excluding a benefit is more favourable: evaluate both legally valid alternatives, including their corresponding divisor days and coverage, in a dedicated calculation path. The experimental reviewed-alternative comparator and synthetic GYES example are documented in [FAVOURABLE.md](FAVOURABLE.md); no automatic PDF benefit calculation is enabled. No automatic pro-rating across years, unknown 1992–93 periods, historical capped amounts requiring different cap days, or overlapping wage records.

## Review algorithm

- Extract a narrow recognised-service statement pattern in the narrative; select a unique candidate covering all extracted records. Do not infer coverage from the final wage date. Repeated identical statements are deduplicated. The insurance-day sum is a diagnostic, not an entitlement calculation. Overlapping periods, a different sum or a statement extending beyond commencement are flagged. The amount-specific service time and subsequent service periods are never inferred.
- Keep dates, numeric cells, coarse category hints and page/serial references only. No employer or claimant names are retained in review output. The geometry adapter does not fully reconstruct wrapped cells; conservative ambiguity flags do not prove completeness, especially for new layouts.
- Construct an annual proposal only from ordinary positive wage records in a fully covered year, with compatible recognised insurance coverage. Sum gross components separately; use inclusive calendar-day sets and subtract only explicit unpaid rows whose day count matches their span and which can be associated with exactly one wage interval by dates. Overlapping unpaid intervals are unioned rather than subtracted twice. Association by dates is only a proposal and must be checked against source employment records. Do not infer legally recognised service time from divisor days.
- Flag missing earnings, incomplete years, outside-document years, structural extraction errors and ambiguous records. A blocked year has no proposal, not a zero amount. The user must resolve these cases before any calculation. Blank source bonus fields may be treated as zero only in a provisional ordinary row and must be checked by the user.
- `acceptedRows` converts an explicitly selected set of unblocked proposals into `RowFields`. `PrefillSession` now tracks the review-to-form workflow. It checks the complete batch before writing, rejects occupied target rows (including explicitly entered zero), and confirms the exact transferred values after writing. It never confirms service time or the overall form.

## Developer-only browser preview

`npm ci`, `npm test`, `npm run build`, `npm run dev`. Generate a fictional PDF outside Git:

```sh
python scripts/make-synthetic-pdf.py /tmp/synthetic-pension-registry.pdf
npm run --silent pdf:probe -- /tmp/synthetic-pension-registry.pdf
```

The updated fixture has three pages and includes a fictional service statement, two insurance records, three earnings records, an ambiguous continuation and one ordinary annual candidate. Use the probe for structural counts only. It intentionally does not output the actual document dates, service totals, financial data or filename. Real records should never be posted to the official online calculator or to CI.

In Firefox, open the local development page, retain the 2026 date, scroll to **PDF ellenőrzése – kísérleti előnézet**, and select the fictional PDF. Verify the service statement, one annual proposal, warning rows and page/serial references. Verify that initially all calculator inputs remain unchanged. Select the ordinary proposal and click **Kijelölt adatok átvétele**; accept only after checking the proposal against the fictional document. Verify only that year's fields change. Attempt calculation: unresolved years must block it. Edit the imported row: its status must become **Módosítva – újra ellenőrizendő**. The **Kereseti sorhoz** button jumps to the relevant calculator input; independently reviewed manual entries can be acknowledged with **Megadott adat ellenőrizve**. For independently established no-earnings years, leave the fields blank and use **Nincs kereset**. A blank or missing PDF field alone never establishes this. The sample has insufficient ordinary earnings for a full pension calculation; it is intended for review tests.

For a complete ordinary synthetic history, the automated `pdf-prefill.test.mjs` transfers the service-40 fixture, verifies the remaining empty years individually and obtains the independently observed 414,320 HUF result. In the browser, a conditional-benefit or structural/coverage-unknown year must remain unresolvable in this ordinary workflow. Try pre-entering a value in a candidate year (including 0) before import: transfer must not overwrite it. Verify the separate service-time fields and final confirmation are not automatically set. An active review fixes the commencement date and PDF selection until reset. PDF clear asks before clearing the entire calculator, so imported data cannot outlive its review guard. Cancelling demo replacement retains the review; successful demo replacement or calculator reset clears it. Page departure clears the form and review. Repeat ordinary manual calculation without importing a PDF. Try a malformed file or a non-PDF and confirm a generic error. Inspect Network and storage: only local static JS/worker requests should be necessary; no PDF data or personal fields may be transmitted or persisted. Repeat offline once assets are available; do not assume first-time lazy asset loading works offline.

PDF.js is pinned in the existing lockfile and the build copies only the local module, worker and license. Text extraction only, no document rendering, PDF scripting, attachment processing, annotations, URLs, external CMaps/fonts or WebAssembly. File size, pages, text items, row count and processing time have limits; cleanup cancels the worker and clears DOM output. These are not a complete malicious-PDF sandbox. Browser navigation is blocked in the development execution environment; actual browser smoke test and dependency security review remain open.

**Deployment gate:** document meta CSP constrains the main page but not necessarily a separately fetched worker's own network policy. Serve restrictive CSP response headers on both the page and worker (including `connect-src 'none'`) and verify actual behavior in supported browsers before permitting real PDFs. The current Python local server is a synthetic-only development preview, not a production privacy guarantee. No persistent storage, external runtime URLs or analytics are added. See PRIVACY.md. Other document families, full category/continuation reconstruction, favourable-benefit calculations, independently verified cap-day treatment and more complete review-to-form support remain future work.

### Review usability and career fixture

Source references now distinguish insurance from earnings tables, including insurance-only records; structural problems display page and issue type without raw source text. Unrecognised insurance categories block automatic ordinary proposals even when wages otherwise appear clean. Multiline and uncertain benefit evidence is retained rather than downgraded to a generic ambiguity.

The **Üres, forrássor nélküli évek ellenőrzése** button lists all eligible pending/changed blank years in a confirmation prompt. Eligibility requires no insurance or earnings source rows, no annual proposal, no structural/coverage/special-case warning, and empty form fields. It is not an inference of zero earnings. Independently confirm every listed year, or cancel and review individually. The batch is validated atomically before confirmation; editing fields subsequently invalidates confirmation as before.

Browser smoke test with the generated `--career` PDF (see PDF-IMPORT.md):

1. Start `npm run dev`, keep 2026-12-01 as commencement date, and choose the fictional career PDF.
2. Expect 20 proposals and 19 other years. Select all proposals and transfer them after reviewing the fixture. Check the earnings rows contain 3,600,000 HUF and appropriate calendar-day counts.
3. Try calculating before resolving the other years: it must be blocked. Select batch blank-year confirmation; the dialog must list 1988–2005 and 2026. Cancel once and verify nothing changes; then confirm the synthetic fixture's known empty years.
4. Enter service time manually (20 years, 5 days), confirm the synthetic-data checkbox and calculate. Expected 274,490 Ft.
5. Edit an imported row; the result disappears and that year requires renewed review. Reset, and verify that all form and PDF review data are cleared.
6. Repeat using the older fictional review fixture; years containing ambiguous source records must not appear in the blank-year batch. Browser/worker offline and network tests remain release gates.
