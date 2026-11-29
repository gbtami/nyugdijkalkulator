# NJT local research utility

This tool makes no network requests and handles no login credentials. It does not
scrape or download legislation. Use the date selector in your own authenticated
browser and print only the required texts for personal research. Automated
retrieval is deferred pending clarification of NJT's terms of use. Keep exports,
indexes and screenshots local; do not redistribute NJT-generated material.

## 1. Export a version index

Open a legislation page in NJT while signed in, open its calendar/date selector,
and paste the contents of `scripts/njt/export-versions.js` into the browser's
Developer Console. The snippet reads `a[data-version]` elements already in the
DOM and downloads a locally generated JSON file (no server requests). It skips
version 0 (Közlönyállapot), which is not a consolidated validity interval.

Check the earliest date reported: a logged-out selector may stop at 2010. The
script skips standalone `Nem ismert` entries with a warning and stores
both `YYYY. MM. DD. – Nem ismert` and `YYYY. MM. DD. –` with a JSON
`null` end date. Other unfamiliar formats fail rather than inventing bounds. An index need not cover every date;
version identifiers are not necessarily chronological or consecutive.

## 2. Import and resolve offline

From the repository root, with Python 3.11+ (no Python packages required):

```sh
python3 scripts/njt/njt.py import-index ~/Downloads/1991-4-00-00-versions.json
python3 scripts/njt/njt.py resolve 1991-4-00-00 1991-03-01 1991-12-28 1991-12-29 1992-03-01 1992-03-31
```

The five dates resolve to four URLs (versions 1, 2, 3 and 4). Open only the
needed links manually while logged in, confirm the visible validity range and
print to PDF with page headers enabled. Save a cropped validity screenshot if
possible (exclude personal information). `resolve --json` gives a structured
plan. `import-index --replace` explicitly replaces a changed local index after
review; an identical reimport is harmless. Dates outside the index fail closed.
An unknown end date permits lookup from the known start onward, but the result
is only a candidate: the cached index cannot prove continuing or future
validity. Confirm the displayed interval and refresh the index when needed.

### Version-specific PDF filenames in Firefox

Firefox's Save to PDF normally uses the page title, which NJT shares across
historical versions of the same law. Create a bookmark named `NJT PDF name`
and paste the following single line into its URL (Location) field:

```js
javascript:(()=>{const m=location.pathname.match(/^\/jogszabaly\/(\d{4}-\d+-\d+-\d+\.[1-9]\d*)\/?$/);if(location.origin!=="https://njt.jog.gov.hu"||!m){alert("Open an explicit NJT consolidated version first.");return;}document.title=m[1];})();
```

Open the resolved URL while signed in, verify the displayed validity interval,
click the bookmark, then press Ctrl+P and choose Firefox's Save to PDF printer.
For example, version `1975-2-00-00.45` should suggest
`1975-2-00-00.45.pdf`. Keep page headers enabled so that `stage` can verify the
printed URL. If the browser does not use the updated title, enter the version
identifier manually in the save dialog. The bookmarklet changes only the local
page title, performs no network requests and never saves or prints automatically.
It refuses URLs without an explicit nonzero version; check the visible validity
interval even when the URL is versioned.

## 3. Stage a printed document

Install Ubuntu's `poppler-utils` if `pdftotext` and `pdfinfo` are not available:

```sh
sudo apt install poppler-utils
python3 scripts/njt/njt.py stage 1991-4-00-00 1992-03-31 ~/Downloads/flt.pdf --screenshot ~/Downloads/flt.png
```

The command verifies the first-page printed URL against the resolved version,
counts pages, hashes the PDF and optional PNG, and copies them into
`docs/legal-sources/local/inbox/1991-4-00-00.4/`. The source files are not moved
or modified. Unrecognized or missing printed version URLs are rejected. The
optional PNG is not interpreted; its interval and content must be checked by a
person. A duplicate version within the inbox is refused, even if a reprint has
different bytes. Existing named catalogue PDFs are not automatically deduplicated.

Review `source.json`, the screenshot, legislative text, and existing catalogue
entries before assigning a permanent source ID. The utility deliberately does
not change `SOURCES.md` or `SHA256SUMS`, nor does it promote legal evidence or
assert applicability from a printed URL alone. The existing archive verifier
continues checking only the curated catalogue. Indexes and staged documents
are all under the already Git-ignored `docs/legal-sources/local/` directory.
Never force-add them. No actual pension registry documents belong here.

## Tests

```sh
python3 -B -m unittest discover -s scripts/njt -v
node --test scripts/njt/export-versions.test.mjs
```

No network, browser session, private PDFs or npm dependencies are required for
these tests. The browser exporter is tested with a synthetic DOM, not a live NJT
session. This tool is independent of the calculator and its release gates.
