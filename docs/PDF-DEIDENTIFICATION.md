# Experimental local PDF de-identification

This optional developer tool uses PyMuPDF and PDF.js physical drawing
geometry. The existing income parser is used separately for comparison. It does not modify the source. It is not a general PDF sanitizer or
an anonymity guarantee. Original dates, amounts and relationship descriptions
can permit re-identification. Even after review the result is sensitive.

## Run privately

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and the
Node dependencies before working offline. The optional Python tools require
Python 3.10 or later; uv manages the project `.venv` on Linux, macOS and Windows.
No manual activation is necessary. Keep `uv.lock` under version control;
regenerate it with `uv lock` when intentionally changing dependencies.

```sh
uv sync --group redact
npm ci
npm run build
```

Disconnect from the internet before processing a personal document. Use the
already prepared environment without dependency synchronization or downloads:

```sh
uv run --offline --no-sync python scripts/anonymize-pdf.py /path/to/original.pdf /path/to/test-copy.pdf
```

The Python package is optional and separately licensed; PyMuPDF is distributed
under AGPL or a commercial license. It is not included in the browser app.

In an interactive terminal, the anonymizer reports layout detection, shows
progress for redaction and preview verification, and announces the calculation
comparison before prompting for approval. The progress display uses standard
error and is enabled only for terminals.

In an interactive terminal the tool attempts to open the verified temporary
PDF in a recognized local reader before asking for approval. On Linux it looks
for Evince, Papers, Okular, Atril, Xreader, qpdfview or MuPDF in a graphical
session; on macOS it requests Preview. On Windows it prefers SumatraPDF,
then Microsoft Edge (InPrivate, with the local PDF path). It checks standard
per-user and system installation directories as well as PATH. Edge is a
convenience fallback, not an offline/privacy guarantee: disconnect from the
internet first and do not use online PDF features. A dedicated local reader
is preferable. It does not use a generic browser/URL opener. If the reader is missing,
fails to launch, or the window is not visible, open the printed temporary path
manually in a trusted **local offline** PDF reader while the command is waiting.
To select your own trusted offline executable, pass `--viewer /path/to/reader`;
to disable automatic opening, pass `--manual-preview`. Non-interactive runs do
not launch a reader unless explicitly requested with `--viewer`. A launch does
not prove that a window appeared or that its contents were reviewed. Do not
approve until you actually see the preview. Review every page at readable zoom,
including wrapped cells and continuation rows. Check names, case numbers, TAJ,
addresses, employers and any other identifying text. Close the reader. Type
`JÓVÁHAGYOM` to save the exact verified preview bytes, or enter anything else
(or Ctrl+C) to cancel. The destination must not already exist. The temporary
folder must be removed before the approved output is written. If a reader
or scanner temporarily locks a file, removal is retried briefly. If cleanup
still fails, no final copy is written, the command returns an error, and it
prints the folder to remove manually after closing the reader. Abnormal
termination, OS caches and backups are not secure-erasure mechanisms. Do not share the preview or output under
current project policy. See PRIVACY.md for conditions before any collection.

## What is actually preserved

- Copy the original ruled table pages and preserve **all** table headings and
  non-employer cells, including columns the calculation does not interpret.
  No table re-typesetting, vocabulary-based text selection or rasterisation.
- Detect the physical table boundaries and employer column independently of
  earnings rows, using the printed `Sorszám` (or `Sorsz.`) and `Foglalkoztató`
  anchors and continuous physical column borders. Derive the header/body
  boundary from a full-width horizontal rule. A headerless continuation needs
  a matching physical grid on the immediately following page. Missing or
  ambiguous anchors/borders are still unsupported. This is not a universal
  table recogniser; a novel layout may require more work. Before the first
  table, a single employer label within a line of prose can appear in an
  administrative notice. Omit that page only if it has no serial heading,
  `KIMUTATÁS` heading or numeric dates and no more than two distinct vertical
  borders.
- Remove employer-column body glyphs and text outside the detected tables.
  Determine text ownership from the actual MuPDF glyph geometry, not estimated
  PDF.js token widths. Reject text crossing the employer boundary or an
  ambiguous table boundary. Cross-check structured glyph extraction against
  the lower-level text paint trace. A producer can leave clipped text in a
  page content stream, invisible in the preview and missing from normal
  extraction but still extractable by PDF.js. Permanently redact unmatched
  non-space trace glyphs, including those outside visible table boundaries.
  Preserve even unfamiliar role labels, numeric
  formats and extra columns: review those cells for identifying information
  in the local preview. Independently check for known source header identifiers
  in the rewritten file; this is a best-effort check, not an identity detector.
- The administrative pages are omitted. A new clearly labelled summary page
  contains only recognised service statement(s), if any were found before the
  first table. The shared narrative parser recognises the explicit entitlement
  label and date range without depending on the authority introduction. No
  statement is invented when recognition fails.
- Print distinct words outside the previous redactor's header vocabulary,
  with original PDF page numbers, using only physical header regions. This
  local diagnostic does not change redaction or calculation. An unfamiliar
  word is not necessarily a missing semantic parser rule; it may be a harmless
  label, punctuation or a previously ignored column. Inspect before sharing
  any diagnostic text; headings themselves could contain identifying details.
- Remove whole image and decorative vector objects confined above or below
  the ruled table band, including logos and header/footer separator lines.
  Bound each margin redaction by the paint bounds (including stroke width)
  with clearance from the grid. Remove vector paths fully covered by a
  margin redaction so it can overlap a retained background. Check the original
  selected glyphs and retained grid before and after graphics removal.
  The rewritten PDF must contain no images.
  Refuse repaired/encrypted PDFs, unsupported geometry, form XObjects,
  optional-content layers, shading and images intersecting the table band.
  Within the table band accept simple axis-aligned stroked grid lines and
  single, opaque black filled rules with the parser’s thin-rule size limits
  (at most 1.8 PDF points thick and at least 8 PDF points long, scaled by
  page width). A filled rule can be rectangular or have two parallel
  axis-aligned sides with end offsets no larger than its thickness.
  A filled rule may cross the band boundary when an original rectangular
  clip confines the visible path to the band. The drawing comparison
  verifies the original paths, clips and paint order.
  Also retain a single opaque white, unstroked background rectangle, which
  may extend beyond the table band. Both kinds of rectangle can use a rectangle
  operator or a closed loop of four connected axis-aligned edges that visits
  each corner exactly once.
  Other filled shapes remain unsupported; these restrictions intentionally
  limit support for authentic layouts.
- Copy no source annotations, links or widgets; scrub attachments, metadata,
  hidden text and script-related objects and rewrite non-incrementally with
  garbage collection. PDF redaction and scrubbing are not a forensic guarantee
  against malicious content or identifiers encoded in fonts or other objects.
- Reopen the output and compare selected glyph coordinates, font names, sizes,
  bounding boxes and grid drawings. Text geometry is compared within 0.001 PDF
  point to allow arithmetic drift when rewriting streams. Independently
  require every remaining non-space trace glyph to match an extracted glyph
  by character and baseline origin (counting occurrences, except matching
  consecutive fill/stroke pairs). If clipped text cannot be removed without
  changing the retained layout, refuse the output. Glyphs and font
  names must match exactly. Retain opaque filled text and its matching
  opaque stroke when the two paints are consecutive and use identical glyphs
  and colour. Compare complete parsed records and service statements
  (normalising page indices), structural counters, annual review, default and
  all-year conditional preparation and calculation for 2026-12-01 when the
  original parser recognises the source without structural issues and finds a
  service statement. Reject a mismatch for such a source. If the original is
  not fully understood, the geometry-based preview can still be approved, but
  the tool explicitly reports that calculation equivalence was not verified.
  Geometry verification remains mandatory. Comparison means equivalence, not
  legal correctness.
- The private helper's plan and comparison inputs stay in captured subprocess
  memory. Never invoke `pdf-deidentify.mjs plan` directly on a real document;
  it emits sensitive service data and document geometry. Fixed diagnostic codes by default.

## Local troubleshooting

```sh
uv run --offline --no-sync python scripts/anonymize-pdf.py --debug original.pdf test-copy.pdf
```

For local development when the sanitized diagnostic is insufficient, use:

```sh
uv run --offline --no-sync python scripts/anonymize-pdf.py --debug-raw original.pdf test-copy.pdf
```

This explicit opt-in prints the original Python traceback and helper stderr
(including the JavaScript stack). It can expose private text and file paths;
inspect it locally, do not capture or share the raw output. Helper stdout
(the sensitive redaction plan) is still captured, never dumped. Ordinary error
messages and `--debug` stack frames remain sanitized. The local header summary
can include unfamiliar text, so inspect it before sharing. Neither debug mode
bypasses validation.

Vector-validation failures also report the original page, drawing type, path
operator counts, bounding box, stroke width and table band. For fill-only
paths, they identify the fill as black, white or other, whether it is opaque
and whether the path forms a single axis-aligned rectangle. Inspect the
reported location locally.

## Validation

Prepare both optional dependency groups (while online), then run the tests
using the existing environment:

```sh
uv sync --group redact --group fixtures
npm run build
uv run --offline --no-sync python tests/test_anonymize_pdf.py -v
```

The tests use invented records, including header identifiers, employer names, attachments, hidden text and
split/headerless rows and clipped text that is absent from ordinary extraction. No real input or resulting PDF belongs in the repository.
First evaluate the tool privately against trusted authentic layouts; a failure
is useful feedback via its non-sensitive stage/code only. No release or
collection approval follows from successful synthetic tests.
