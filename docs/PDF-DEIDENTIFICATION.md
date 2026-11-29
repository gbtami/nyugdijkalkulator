# Experimental local PDF de-identification

This optional developer tool uses PyMuPDF and the existing PDF.js layout
parser. It does not modify the source. It is not a general PDF sanitizer or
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

Open the printed temporary preview path in a trusted **local offline** PDF
reader while the command is waiting. Review every page at readable zoom,
including wrapped cells and continuation rows. Check names, case numbers, TAJ,
addresses, employers and any other identifying text. Close the reader. Type
`JÓVÁHAGYOM` to save the exact verified preview bytes, or enter anything else
(or Ctrl+C) to cancel. The destination must not already exist. The temporary
folder is removed on normal exit; abnormal termination, OS caches and backups
are not secure-erasure mechanisms. Do not share the preview or output under
current project policy. See PRIVACY.md for conditions before any collection.

## What is actually preserved

- Retain only recognised table pages, copied from the original PDF; retain
  original glyphs, fonts, baseline coordinates, page dimensions and ruled grid.
  No table re-typesetting or rasterisation. Nonessential text, including
  unrecognised header labels and non-calculation columns, can be removed.
- The administrative pages are omitted. A new clearly labelled summary page
  contains only the recognised service statement(s) needed by the parser.
- Redact all non-selected glyphs including employer-column contents and page
  headers. Select semantic header vocabulary, numeric cells and role tokens
  through the parser's local geometry callback; refuse ambiguous mappings.
  A recognised wrapped heading in the ruled header is selected only once,
  even if its baseline is below the date headings. The same word in a
  numeric data cell remains invalid.
  For a role run, validate every token in the original PDF.js text item and
  match the complete item at its original origin. PyMuPDF must find a unique
  sequence with every glyph inside the physical role cell. This avoids
  estimating individual word positions from total width in proportional fonts.
  The existing closed-row merged-insurance-date parser exception is also
  carried through the private geometry callback. Only those two date tokens
  may bypass proportional token-width boundaries; PyMuPDF must independently
  locate a unique matching sequence of original glyphs fully inside each
  physical date cell. Employer text is never selected by this exception.
  All other boundary checks and post-redaction equivalence checks remain.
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
  point to allow arithmetic drift when rewriting streams. Glyphs and font
  names must match exactly. Retain opaque filled text and its matching
  opaque stroke when the two paints are consecutive and use identical glyphs
  and colour. Compare complete parsed records and service statements
  (normalising page indices), structural counters, annual review, default and
  all-year conditional preparation and calculation for 2026-12-01.
  Comparison means equivalence, not legal correctness. Reject on any mismatch.
- The private helper's plan and comparison inputs stay in captured subprocess
  memory. Never invoke `pdf-deidentify.mjs plan` directly on a real document;
  it emits sensitive financial and role data. Fixed diagnostic codes by default.

## Local troubleshooting

```sh
uv run --offline --no-sync python scripts/anonymize-pdf.py --debug original.pdf test-copy.pdf
```

For local development when the sanitized diagnostic is insufficient, use:

```sh
uv run --offline --no-sync python scripts/anonymize-pdf.py --debug-raw original.pdf test-copy.pdf
```

This explicit opt-in prints the original Python traceback, helper stderr
(including the JavaScript stack), and the offending cell token when available.
It can expose private text and file paths; inspect it locally, do not capture
or share the raw output. Helper stdout (the sensitive redaction plan) is
still captured, never dumped. The default and `--debug` modes remain sanitized.
Neither debug mode bypasses validation.

Safe debug mode writes progress stages and sanitized Python/JavaScript stack
locations to stderr. Cell-validation failures include the original PDF page
number, table kind, one-based semantic column, rounded PDF-point coordinates
(top-left origin), and a fixed reason code. `numeric-format` means that a
selected numeric token fails the format check; `identifier-match` means it
matches a detected header identifier. Neither reason prints the token itself.
Glyph-mapping failures report the original page, PDF-point coordinates and
whether no match, multiple matches or an overlapping selection was found.
Vector-validation failures also report the original page, drawing type, path
operator counts, bounding box, stroke width and table band. For fill-only
paths, they identify the fill as black, white or other, whether it is opaque
and whether the path forms a single axis-aligned rectangle.
Raw exception messages, subprocess stdout/stderr, paths and PDF values are
not forwarded. Debug does not bypass any validation or save on failure.
Inspect the reported location locally; do not share raw PDF content.

## Validation

Prepare both optional dependency groups (while online), then run the tests
using the existing environment:

```sh
uv sync --group redact --group fixtures
npm run build
uv run --offline --no-sync python tests/test_anonymize_pdf.py -v
```

The tests use invented records, including header identifiers, employer names, attachments, hidden text and
split/headerless rows. No real input or resulting PDF belongs in the repository.
First evaluate the tool privately against trusted authentic layouts; a failure
is useful feedback via its non-sensitive stage/code only. No release or
collection approval follows from successful synthetic tests.
