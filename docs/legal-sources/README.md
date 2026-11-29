# Local historical legislative archive

This is a development-only reference archive, not part of the application, its build, public hosting or CI. The tracked [catalogue](SOURCES.md) identifies source versions, relevant provisions, limitations and PDF page numbers. [SHA256SUMS](SHA256SUMS) identifies the exact locally inspected exports. Neither the source catalogue nor a checksum establishes legal applicability or independent calculation validation.

## Local setup

Keep personal copies of NJT exports in `docs/legal-sources/local/` with the names in the catalogue. If you have the separately supplied private archive ZIP, inspect its contents and extract it **from the repository root** (its paths already begin with `docs/legal-sources/local/`). Do not overwrite an existing archive without checking it first. To verify the original copies on Linux:

```sh
bash scripts/verify-legal-sources.sh
```

The command returns nonzero for missing or altered files. A reprinted PDF may contain identical law but different bytes: do not replace the original checksums to silence a mismatch. Review the historical version and record a new source entry and hash if a deliberate replacement is necessary. A successful integrity check is not a signature or authentication of the legislation. The script is optional and ordinary tests/builds do not depend on these private files.

## Source collection and handling

- Use actual dated consolidated legislation or original published texts, following [PRIMARY-SOURCE-AUDIT](../PRIMARY-SOURCE-AUDIT.md). For 1975 II, the historical consolidated versions include the implementing decree (normal type, `R.`); the standalone 89/1990 MT original is not the amended consolidated text.
- Record the displayed effective interval, exact version URL, original title, relevant provisions, printed page count, retrieval date and limitations. Save a cropped screenshot of the selected validity interval when the print output omits it. Exclude account details or other personal information.
- The 1996 and 1997 PDFs are named by version identifier pending confirmation of the displayed intervals; do not infer an exact date from the version suffix or printing timestamp.
- The local directory is Git-ignored in its entirety. Do not force-add its contents, publish the private ZIP, or copy it to `dist/` or a public server. Maintain a separate private backup. This approach respects the conservative non-republication policy adopted for [NJT's terms](https://njt.jog.gov.hu/felhasznalasi_feltetelek); seek written permission before redistributing NJT-generated copies. Statutory text and NJT's editorial/database presentation are distinct issues.
- Store legislative references only. Never put actual pension registry PDFs, user financial data, login details, cookies or session information here or in the repository. No archive access at runtime, no network retrieval in the calculator, no changes to release gates.

## Offline version resolution and source staging

See [the NJT research utility](../../scripts/njt/README.md) for a manual browser
selector export, offline date-to-version resolution and private PDF staging.
It makes no automated requests and does not change curated source checksums.

The optional `local/reporting/` subdirectory contains original ONYF
reporting manuals recovered from the official NYENYI framework installer.
The catalogue distinguishes these specifications from the legislative PDFs.
Extract the private reporting archive from the repository root and verify
its hashes with the same script. Do not install or run the historical
programs merely to inspect their documentation; do not publish the archive.
