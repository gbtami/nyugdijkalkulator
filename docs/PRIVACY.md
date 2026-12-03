# Privacy and threat model

Hard requirement: no user-entered or imported data leaves browser. Static assets only, no backend, external APIs, CDN, analytics, telemetry, cookies, persistent storage, URL parameters or error-reporting service. No real PDFs in repo, CI, logs, screenshots, support requests or AI tools. Hungarian privacy notice must distinguish local calculation from hosting access logs (IP, time, user agent), identify controller and relevant lawful basis, retention, rights and contact. Review GDPR Articles 5, 6, 13, 25, 32 before release; this is not certification.

PDF.js locally bundled, pinned and audited; workers and auxiliary assets local. Disable PDF scripting/actions, external links and embedded attachments; render no untrusted HTML; use textContent. Limit size/pages/time, cancel worker, reject encrypted or unsupported scanned documents initially. Browser-only File API; no upload endpoint. Extract only necessary fields, discard raw text and bytes when possible, release buffers/worker on reset; cannot promise secure erasure from OS/browser memory. No automatic downloads; explicit local export only. Warn shared device users. No service worker caching personal data.

Production CSP response header: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'. Test PDF worker compatibility; prefer bundling over weakening. GitHub Pages cannot generally set arbitrary headers; meta CSP can cover most directives but not frame-ancestors. Select a host capable of headers or document tradeoff. HTTPS, no referrer, no third-party links carrying user data. Development server HMR is not production privacy mode.

Release tests: intercept all network requests after assets loaded; enter/import synthetic PDF and compute/reset/export offline; verify zero outgoing data, no persistent storage, no query strings, no errors containing inputs. Test malicious PDF, oversized file, malformed dates and DOM injection. Audit dependency updates and hosting logs. CSP is defence in depth, not proof against compromised same-origin assets or browser extensions.

The synthetic PDF review preview uses a separate same-origin module worker. The document meta CSP does not by itself establish that worker’s CSP; deploy restrictive response headers on both the document and worker and verify actual network behavior before accepting real records. The development Python server binds to loopback (127.0.0.1) via `npm run dev` and serves only `dist/`. Public or shared testing remains synthetic-only. Private self-directed trials using personal documents remain experimental and should use a trusted device. The README explains loopback access and that the calculation needs no internet connection. Disconnecting is an optional additional precaution, not a functional requirement. Loopback binding does not establish worker CSP or substitute for the release privacy audit. See PDF-REVIEW.md.

The ordinary prefill workflow holds a review session and exact field snapshots only in memory. Imported rows cannot bypass the per-year review guard by clearing the PDF alone: clearing an active import resets all calculator fields after confirmation, or the user can reset the calculator directly. Page departure also clears the form and review; this is not secure erasure.

The source inspection dialog retains only the already extracted dates, numeric cells, coarse category hints and page/serial references needed for the annual review. It does not retain names, raw page text, original PDF bytes, images or links. These extracted fields are still personal financial information for a real document. They remain in memory while a review is active; closing the dialog removes its displayed content, and resetting the review discards its source snapshot as well. No secure-erasure guarantee or new production approval is implied.

The explicit developer CLI `pdf:probe -- --mak-fill` is a private local export, separate from the deployed application and the default amount-free diagnostic. It emits prepared earnings into the user's own terminal on request; the output is sensitive and should not be logged, shared or committed. It neither contacts MÁK nor submits a form. If the user independently chooses to paste the expression into MÁK's external site, the site may receive or retain those values; this is outside the application's local-only privacy boundary. See ORACLE-TESTING.md. No real data belongs in the synthetic oracle ledger.

The explicit developer `pdf:probe -- --compare-modes` command prints a private financial reconciliation of the two existing estimates. It is not the amount-free probe. It does not emit a form expression, contact MÁK, or write files; stdout contains annual amounts and service information, so keep it local and out of shared logs, AI tools and the repository. The synthetic ordinary-control oracle contains independently invented values only.

The optional `scripts/anonymize-pdf.py` developer utility is an experimental
local de-identification aid, not a proof of anonymisation or a release gate
waiver. See [PDF-DEIDENTIFICATION](PDF-DEIDENTIFICATION.md). Real documents and
redacted financial histories must not be sent to the project or posted publicly
under the current policy. Any future voluntary private data collection needs a
separate privacy review, lawful basis, retention and deletion policy, secure
transfer and informed agreement. Prefer the amount-free blocked-year probe.

The optional standalone Go launcher embeds only the static browser build and license notices, uses a dynamically allocated IPv4 loopback port, and serves files with restrictive response CSP (including workers), no-store, no-referrer and nosniff headers. It rejects foreign hosts, cross-site requests, query strings, request bodies and non-GET/HEAD methods; it has no upload route, file-system serving or request logging. It does not read the user's PDF. These safeguards do not replace the real-browser privacy audit, protect against browser extensions or establish secure erasure. See [launcher documentation](../release_make/README.md). The existing release gates remain in force.

The explicit developer `pdf:probe -- --other-work-sensitivity` mode prints
private final monthly research amounts (and differences) only, under
hypothetical existing conditional and contractual timing assumptions. It
neither exports annual source data nor contacts an external service. Keep
its output local and do not share, log or commit it. The default, coverage
and residual diagnostics remain amount-free. No new public-use approval is
implied.

The explicit local developer `pdf:probe -- --cooperative-sensitivity` mode
prints private annual valorised reference amounts and, where available,
whole-career monthly research amounts. It does not expose source rows,
identifiers or a MÁK form expression, contact an external service or write
files. Keep its output local and out of shared logs, AI tools and the
repository. The default and residual probes remain amount-free. No new
public use approval or production estimate is implied.

Phase 366 extends the same private cooperative diagnostic with mixed-year
annual valorised references only. The default/residual probes expose
availability, not money or raw source identifiers.

The local `--cooperative-compatibility` diagnostic projects only existing
coverage statuses, remaining blocked years, issue codes, annual reference
availability and a combined research availability status. It never prints
the computed research amounts or service/divisor lengths. Years and issue
categories may still reveal private history; review locally and share only
voluntarily selected non-identifying summaries. Financial sensitivity output
remains private. No public-use approval is implied.

The explicit local `--cooperative-projection` mode prints private monthly
research amounts and endpoint hypothesis names, not annual earnings, source
identifiers or a MÁK expression. The default and amount-free diagnostics are
unchanged. Keep results local and out of shared logs, AI tools and the repo.
No external service, file export or public-use approval is introduced.
