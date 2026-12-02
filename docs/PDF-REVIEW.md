# Registry interpretation and review preview

This phase adds a **conservative proposal layer**, not complete legal classification. The development preview still accepts only invented test inputs. Do not calculate a pension from unreviewed PDF records. No official personal records or extracted values belong in Git, fixtures or logs.

## Legal mapping

References (2026 award scope):

- [Tny. § 22](https://net.jogtar.hu/jogszabaly?docid=99700081.TV): eligible income and conditional inclusion of certain benefits; actual paid pension contributions are not the notional deduction.
- [Vhr. §§ 14–16](https://net.jogtar.hu/jogszabaly?docid=99700168.KOR): income and divisor-day calculation. The divisor concerns days with eligible earnings, not the total days of recognised service.
- [MÁK – pension amount calculation](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa): non-remunerated periods and benefits included only when advantageous. Paid leave and ordinary rest days are not unpaid periods.

Only simple ordinary employment records with a recognised category hint are used as provisional wage inputs. Category recognition is not legal adjudication. Multiline roles, contribution-base-only earnings, profit sharing, unsupported tax-exempt bonuses, other job types and conditional benefits remain unresolved. The engine's ordinary employee deductions cannot be applied indiscriminately to these records. Do not assume that excluding a benefit is more favourable: evaluate both legally valid alternatives, including their corresponding divisor days and coverage, in a dedicated calculation path. The experimental reviewed-alternative comparator and synthetic GYES example are documented in [FAVOURABLE.md](FAVOURABLE.md); the manual workflow remains blocked, independently of the narrow automatic isolated-benefit scenarios documented there. No automatic pro-rating across years, unknown 1992–93 periods, historical capped amounts requiring different cap days, or overlapping wage records.

## Review algorithm

- Extract the explicitly labelled entitlement service statement and its adjacent date range independently of introductory wording. Accept the observed `dátum közötti` and `közötti` forms and retain date/duration validation; do not infer missing dates or accept other service-time labels; select a unique candidate covering all extracted records. Do not infer coverage from the final wage date. Repeated identical statements are deduplicated. The insurance-day sum is a diagnostic, not an entitlement calculation. Overlapping periods, a different sum or a statement extending beyond commencement are flagged. The amount-specific service time and subsequent service periods are never inferred.
- Keep dates, numeric cells, coarse category hints and page/serial references only. No employer or claimant names are retained in review output. The geometry adapter does not fully reconstruct wrapped cells; conservative ambiguity flags do not prove completeness, especially for new layouts.
- Construct an annual proposal only from ordinary positive wage records in a fully covered year, with compatible recognised insurance coverage. Sum gross components separately. In the generic fully recognised wage proposal, subtract only explicitly supported sickness rows with exact dates/count, blank or zero monetary cells, one containing wage interval and one fully recognised employee insurance owner. Reject overlapping or duplicate absence intervals, explicit unpaid leave and unclassified unpaid records; the latter cannot establish a shorter divisor merely from their dates. Dedicated absence and special-regime preparers have their own reconciliation requirements. Association by dates is only a proposal and must be checked against source employment records. Do not infer legally recognised service time from divisor days.
- Flag missing earnings, incomplete years, outside-document years, structural extraction errors and ambiguous records. A blocked year has no proposal, not a zero amount. The user must resolve these cases before any calculation. Blank source bonus fields may be treated as zero only in a provisional ordinary row and must be checked by the user.
- `acceptedRows` converts an explicitly selected set of unblocked proposals into `RowFields`. `PrefillSession` now tracks the review-to-form workflow. It checks the complete batch before writing, rejects occupied target rows (including explicitly entered zero), and confirms the exact transferred values after writing. It never confirms service time or the overall form.

## Developer-only browser preview

`npm ci`, `npm test`, `npm run build`, `npm run dev`. Generate a fictional PDF outside Git:

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py /tmp/synthetic-pension-registry.pdf
npm run --silent pdf:probe -- /tmp/synthetic-pension-registry.pdf
```

The updated fixture has three pages and includes a fictional service statement, two insurance records, three earnings records, an ambiguous continuation and one ordinary annual candidate. Use the probe for structural counts only. It intentionally does not output the actual document dates, service totals, financial data or filename. Real records should never be posted to the official online calculator or to CI.

In Firefox, open the local development page, retain the 2026 date, scroll to **PDF ellenőrzése – kísérleti előnézet**, and select the fictional PDF. Verify the service statement, one annual proposal, warning rows and page/serial references. Verify that initially all calculator inputs remain unchanged. Select the ordinary proposal and click **Kijelölt adatok átvétele**; accept only after checking the proposal against the fictional document. Verify only that year's fields change. Attempt calculation: unresolved years must block it. Edit the imported row: its status must become **Módosítva – újra ellenőrizendő**. The **Kereseti sorhoz** button jumps to the relevant calculator input; independently reviewed manual entries can be acknowledged with **Megadott adat ellenőrizve**. For independently established no-earnings years, leave the fields blank and use **Nincs kereset**. A blank or missing PDF field alone never establishes this. The sample has insufficient ordinary earnings for a full pension calculation; it is intended for review tests.

For a complete ordinary synthetic history, the automated `pdf-prefill.test.mjs` transfers the service-40 fixture, verifies the remaining empty years individually and obtains the independently observed 414,320 HUF result. In the browser, a conditional-benefit or structural/coverage-unknown year must remain unresolvable in this ordinary workflow. Try pre-entering a value in a candidate year (including 0) before import: transfer must not overwrite it. Verify the separate service-time fields and final confirmation are not automatically set. An active review fixes the commencement date and PDF selection until reset. PDF clear asks before clearing the entire calculator, so imported data cannot outlive its review guard. Cancelling demo replacement retains the review; successful demo replacement or calculator reset clears it. Page departure clears the form and review. Repeat ordinary manual calculation without importing a PDF. Try a malformed file or a non-PDF and confirm a generic error. Inspect Network and storage: only local static JS/worker requests should be necessary; no PDF data or personal fields may be transmitted or persisted. Repeat offline once assets are available; do not assume first-time lazy asset loading works offline.

PDF.js is pinned in the existing lockfile and the build copies only the local module, worker and license. Text extraction only, no document rendering, PDF scripting, attachment processing, annotations, URLs, external CMaps/fonts or WebAssembly. File size, pages, text items, row count and processing time have limits; cleanup cancels the worker and clears DOM output. These are not a complete malicious-PDF sandbox. Browser navigation is blocked in the development execution environment; actual browser smoke test and dependency security review remain open.

**Deployment gate:** document meta CSP constrains the main page but not necessarily a separately fetched worker's own network policy. Serve restrictive CSP response headers on both the page and worker (including `connect-src 'none'`) and verify actual behavior in supported browsers before permitting real PDFs. The current Python local server is a development preview, not a production privacy guarantee. Public/shared testing remains synthetic-only; see the README for precautions for private local trials. No persistent storage, external runtime URLs or analytics are added. See PRIVACY.md. Other document families, full category/continuation reconstruction, favourable-benefit calculations, independently verified cap-day treatment and more complete review-to-form support remain future work.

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

### Inspecting source records

Every annual review row has a **Forrássorok** button. A read-only native dialog shows the proposed annual values (if any), the existing review warnings and separate lists of the extracted insurance and earnings rows. Each record shows its source page/serial, complete date interval, coarse recognised category and the relevant numeric cells. Empty source fields are explicitly distinguished from zero, and actual paid pension contributions are not presented as statutory deductions. A cross-year record is displayed in each referencing year without splitting or reinterpreting its amounts. Missing source rows still do not establish zero earnings.

`source-records.ts` retains one allowlisted snapshot of the rows referenced by the review, with no claimant/employer names, raw text or PDF bytes. The dialog uses the same source references as annual aggregation, not a second date-matching algorithm. It clears its content on close and on reset; the review's source snapshot remains only in memory until the review is cleared. The dialog cannot change a proposal, approve a year, bypass review, or calculate a pension. It does not render the original PDF or reconstruct a verbatim role label. Source records remain extraction evidence, not legally verified inputs.

Firefox smoke test: import the fictional `--career --split --headerless` PDF and open **Forrássorok** for 2015. Expect one insurance row (page 2 / serial 10, 365 recognised days) and one earnings row (page 4 / serial 10, 3,600,000 Ft regular earnings, 0 Ft bonus and blank paid contribution); the proposed divisor is 365. Verify that Escape and **Bezárás** close the dialog and return focus to its opener. Open 1988 and verify there are no source rows and no annual proposal. Open the older fictional review fixture and inspect a warning year: its source records and warnings are still accessible, but its existing review restrictions are unchanged. After resetting, all review/source content must disappear. Repeat the full career workflow: the result remains 274,490 Ft. Check narrow viewports, keyboard scrolling, and the worker/network release gates separately. Chromium navigation to localhost was blocked in the development sandbox, so this dialog has not yet been visually verified there.

### Distinguish extraction from annual proposals

The annual review now explicitly labels the displayed amounts as proposals and reports extracted source-record counts for each year. A year with recognised source rows but no transferable proposal is not an empty year. Inspect the **Forrássorok** button (with count) for its actual extracted numbers and the review warnings. In particular, historical contribution-base-only records, benefit years, overlapping records and missing earnings remain subject to the existing restrictions even when ordinary wage records also exist in that year. An exact enumerated employment-type label can now be reconstructed across a forward page break, but its classification still requires confirmation. There is no partial-year automatic transfer or override of unsupported benefit years. Test the fictional career fixtures as before and inspect a blocked year using the fictional review fixture; its source count must remain visible even though its proposal cells show dashes.

## Opt-in incomplete ordinary calculation

The default review workflow still accepts complete proposals only. A separate,
explicitly enabled simplified mode allows partial ordinary wage proposals. It is
an incomplete synthetic test calculation, not a legal favourable comparison or
an actual pension estimate. The official MÁK calculator consumes manually
provided annual inputs; it is not evidence that excluded records are legally
irrelevant. The result can be higher or lower than the actual pension.

A partial proposal uses whole, nonoverlapping recognised employee earnings
records with supported financial columns, ordinary insurance coverage and only
unambiguously matched, disjoint, explicitly supported sickness intervals (as in the generic complete proposal). An unresolved unpaid interval makes an overlapping wage row ineligible for the subset; a disjoint, independently supported wage may still be proposed. It does not divide gross money over dates
or duplicate divisor days. Overlapping benefit periods, ambiguous category
ownership, alternative occupations overlapping before 1997 and unresolved cap
issues prevent the affected ordinary row or aggregate from being proposed.
The 1992–93 transitions still require manual review. Separate unsupported
income records may be omitted in simplified mode, with explicit acknowledgement;
source references identify the included and omitted earnings/absence rows.

No-proposal years with source evidence may be explicitly omitted or supplied
with independently verified ordinary inputs, rather than marked as verified
zero earnings. All years still need a resolution and edits invalidate the
associated snapshot. Structural extraction errors and unconfirmed document
coverage cannot be bypassed. Simplified mode persists for the import session
only, and the result identifies the incompletely considered years. Service time
is still a separate manual input and the ordinary calculation's coverage check
is unchanged. The synthetic-only restriction remains in force.

The exact label `Egyéni vállalkozó` is identified as self-employed, not employee.
The [MÁK explanation of pension earnings](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
notes statutory contribution bases for sole proprietors and other categories,
and the primary-occupation rule up to 1996. See also Tny. 22. § and Vhr. for the
applicable historical rules. A contribution base is not evidence of an ordinary
employee salary or its deduction regime. Historical sole-proprietor netting,
mixed employment/insurance labels and legal treatment of competing occupations
remain unverified; no new legal calculation is enabled by this category hint.

### Ordinary insured nonemployee categories

Recognise JENYI, JEL, company members and mandates separately from salary and conditional benefits. Recognition does not automatically establish the deduction regime or enable transfer. A contribution-base-only row for these recognised categories is not a missing salary field; the base requires review. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md).


### Reviewed nonemployee draft (1995–96 only)

An eligible single source shape may display **Vállalkozói alap előtöltése
(ellenőrizendő)**. This separate action stages the source base in the
experimental expandable form row. It does not transfer an annual proposal,
set a divisor or approve the year. Verify the taxable capped base, enter
payment dates and combined cap days, enter the combined annual divisor and
any independently verified employee earnings, then confirm the regime.
Manual annual review remains required. If the year is still incomplete,
use the existing explicit simplified workflow, not a claim of full review.
Editing the additional fields invalidates the review snapshot. Clear/reset
also clears these fields. See ORDINARY-INSURED-INCOME.md for scope.

Browser smoke test with invented inputs: load the normal sample, open the
1995 extra row, enter gross 160000, payment 1995-05-01 through 1995-08-31,
cap days 123 and annual divisor 123 (leave annual salary blank). Confirm the
regime and calculation; the annual breakdown must show separate gross and
16,000 HUF deduction. Change the base and confirm that both checkboxes and
result clear. Reset and verify no values remain. On a suitable fictional
registry, the draft action must fill the base only; all other fields and
review status must remain unconfirmed. No browser verification claimed.

## Concurrent ordinary insured divisor draft

See [DIVISOR-DAYS](DIVISOR-DAYS.md) for the rule, narrow source association, independent confirmation and synthetic Firefox smoke test. A day-only draft is not a complete or partial wage proposal, a contribution ceiling, or an authority service-time determination.

## Automatic simplified PDF test (phase 46)

See [ESTIMATION-MODES](ESTIMATION-MODES.md#phase-46-automatic-record-only-simplified-baseline)
for the separate preparation contract, assumptions and blocking rules. The
manual review controls above are unchanged development tools. To test in Firefox,
set the commencement date to 2026-12-01 and import the generated `--career` PDF
without entering service time or transferring rows. The automatic PDF panel
should show 274,490 Ft, 20 years 5 days and 7,305 divisor days; the annual trace
should distinguish 19 outside-document years. Expand the assumptions and annual
trace. Modify the manual form and verify that the PDF-only amount remains
unchanged. Clear the PDF and verify that its amount, trace and source data are
removed. Repeat with the generated `--concurrent` fixture: no automatic amount,
explicit blockers, existing 360-day unconfirmed draft still available. This is
a synthetic-only smoke-test procedure, not a completed browser check.

Phase 82: [EXEMPT-BONUSES](EXEMPT-BONUSES.md) allows explicitly reported 1988–90 tax-exempt bonuses in otherwise supported ordinary wage rows, combining them with the exempt regular column only in the annual proposal. Original fields remain separate; unresolved exempt-bonus cases block partial proposals too.

### Phase 317 — concurrent service evidence

A fully recognised overlap group contributes its unique calendar-day union;
a completely disjoint partially recognised insurance row contributes its
reported recognised count. No missing days are located or allocated to
particular years by this proof. A partial interval intersecting any other
interval, invalid count or reversed dates still prevents the proof. The
service statement must agree with the resulting total and every overlap
year must qualify independently before any automatic estimate is released.
Manual diagnostic flags and annual earnings/absence rules are unchanged.

### Phase 318 — disjoint annual preparation

An annual preparer that does not support overlap in its own year may use the
shared disjoint-year service gate to accept a reconciled overlap elsewhere.
The aggregate recognised service must still match the proof, and all overlap
years must pass their respective annual preparation and acceptance checks.
Unresolved diagnostics still withhold the estimate. Manual flags remain
visible; no PDF fields, document provenance or statutory arithmetic changed.
