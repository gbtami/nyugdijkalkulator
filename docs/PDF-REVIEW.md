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
- `acceptedRows` converts an explicitly selected set of unblocked proposals into the existing `RowFields` representation for a future UI; it never confirms the history, sets service time or changes existing form fields. No import is applied automatically in this phase.

## Developer-only browser preview

`npm ci`, `npm test`, `npm run build`, `npm run dev`. Generate a fictional PDF outside Git:

```sh
python scripts/make-synthetic-pdf.py /tmp/synthetic-pension-registry.pdf
npm run --silent pdf:probe -- /tmp/synthetic-pension-registry.pdf
```

The updated fixture has three pages and includes a fictional service statement, two insurance records, three earnings records, an ambiguous continuation and one ordinary annual candidate. Use the probe for structural counts only. It intentionally does not output the actual document dates, service totals, financial data or filename. Real records should never be posted to the official online calculator or to CI.

In Firefox, open the local development page, retain the 2026 date, scroll to **PDF ellenőrzése – kísérleti előnézet**, and select the fictional PDF. Verify the service statement, one annual proposal, warning rows and page/serial references. Verify all calculator inputs remain unchanged. Change the date, load sample data, use the PDF clear button or reset the form and confirm review contents disappear. Try a malformed file or a non-PDF and confirm a generic error. Inspect Network and storage: only local static JS/worker requests should be necessary; no PDF data or personal fields may be transmitted or persisted. Repeat offline once assets are available; do not assume first-time lazy asset loading works offline.

PDF.js is pinned in the existing lockfile and the build copies only the local module, worker and license. Text extraction only, no document rendering, PDF scripting, attachment processing, annotations, URLs, external CMaps/fonts or WebAssembly. File size, pages, text items, row count and processing time have limits; cleanup cancels the worker and clears DOM output. These are not a complete malicious-PDF sandbox. Browser navigation is blocked in the development execution environment; actual browser smoke test and dependency security review remain open.

**Deployment gate:** document meta CSP constrains the main page but not necessarily a separately fetched worker's own network policy. Serve restrictive CSP response headers on both the page and worker (including `connect-src 'none'`) and verify actual behavior in supported browsers before permitting real PDFs. The current Python local server is a synthetic-only development preview, not a production privacy guarantee. No persistent storage, external runtime URLs or analytics are added. See PRIVACY.md. Other document families, full category/continuation reconstruction, favourable-benefit calculations, independently verified cap-day treatment and review-to-form integration remain future work.
