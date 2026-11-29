# Standalone local preview launcher

The Go standard-library launcher embeds the existing `dist/` static build. It
never parses PDFs or computes pensions. No Go, Node, Python, npm, administrative
privileges or installation are needed by the end user. An installed browser is
required. It opens the default browser using Windows ShellExecuteW or Linux
`xdg-open`; a console window remains open for stopping the process. If browser
launch fails, the printed URL can be opened manually. Closing the browser tab
alone does not stop the launcher. Each launch chooses a free loopback port.

## Build locally (Linux)

Install a currently supported Go release and the project's Node/npm development
requirements. From the repository root:

```sh
npm ci
npm test
bash release_make/build.sh
```

The script clears the generated root `dist/`, runs the existing npm build,
stages its assets and license notices into `release_make/dist/`, runs the Go
unit tests, and cross-compiles Windows and Linux x64 and ARM64 executables with
CGO disabled. There are no external Go modules. The module uses only Go 1.23
APIs, but **use a supported and patched Go toolchain for distribution**. The
build does not download Go modules or switch toolchains automatically. On Linux
`sha256sum` is required. Generated artifacts are ignored by Git.

```sh
./release_make/out/Nyugdijkalkulator-linux-x64
```

Use `--no-browser` for headless smoke testing; open the printed URL manually.
To re-run the Go tests after staging assets: `(cd release_make && go test ./...)`.
For native Windows developer tests, run `npm run build`,
`node release_make/stage.mjs`, then `go test ./...` from `release_make/`.

The executable is self-contained; `SHA256SUMS.txt` records the release file
hashes, and `LICENSES.txt` includes the bundled project, PDF.js and Go notices.
The individual notices are also embedded in the binary. Official Go archives
provide `LICENSE` and `PATENTS` in GOROOT. Debian/Ubuntu packages may instead
provide copyright notices in `/usr/share/doc/golang-<version>-src/copyright`.
The staging step prefers the installed notices, then the distribution copyright
file for the license, then the checked-in upstream notices as an offline
fallback. The fallback files are from
[Go 1.26.0 LICENSE](https://github.com/golang/go/blob/go1.26.0/LICENSE) and
[Go 1.26.0 PATENTS](https://github.com/golang/go/blob/go1.26.0/PATENTS);
review these and any toolchain-specific notices when updating release toolchains. The hashes provide an
integrity check, not code signing or independent provenance.

## GitHub Actions

The Standalone preview workflow runs native Windows handler tests and Linux
build/tests. Manual dispatch produces downloadable workflow artifacts only.
Pushing a version tag, e.g. `v0.1.0`, also prepares a **draft prerelease**, never
publishing it automatically. Inspect the binaries, release notes and outstanding
[release gates](../docs/ROADMAP.md) before publishing. Do not tag simply to test
CI if a draft release is not wanted. No automatic update or telemetry is included.
Windows binaries are unsigned; do not advise users to disable security controls.

## Security boundaries and verification

- Binds only `127.0.0.1` (IPv4); accepts the exact bound `Host` value. No LAN
  binding, remote server, upload API, data persistence or access logging.
- Read-only embedded filesystem: no directory listing, arbitrary disk access or
  request-derived filenames outside the bundle. GET/HEAD only, no query strings
  or request bodies; cross-site fetch metadata is rejected when present.
- Strict response CSP on HTML and workers, no-store, no-referrer, nosniff and
  anti-framing headers; explicit JavaScript module MIME types. Existing HTML CSP
  remains intact. No relaxation for PDF.js, which has WebAssembly disabled.
- Tests exercise every embedded asset and invalid requests. Cross-compilation
  does not prove native Windows browser launch or usability. Test on a real
  Windows machine before publishing, including PDF import with invented data,
  shutdown, browser console errors, worker CSP, network and persistence checks.
  The existing privacy and legal validation gates are unchanged. Private local
  trials remain experimental; do not collect real PDF data or publish an approved
  pension estimator on the basis of packaging tests.
