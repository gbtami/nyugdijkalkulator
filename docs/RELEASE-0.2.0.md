# v0.2.0 development preview — candidate checklist

This is a checklist for deciding whether to prepare a draft prerelease, not
release approval. The existing public synthetic-only gate remains in force.
Do not treat practical conditional coverage as independent legal validation.
Applicable promulgated legislation is authoritative; administrative reporting
and MÁK comparisons are supporting evidence only.

## Candidate scope

- Retain the 2026 statutory engine and separate 2027 sensitivity forecast.
  A 2027 statutory rule pack is not included.
- Retain the P0 conformance fixes and frozen official observations; see
  [LEGAL-CONFORMANCE-P0-CHECKPOINT](LEGAL-CONFORMANCE-P0-CHECKPOINT.md).
- Phase 364 implements alternative 2010/2011 payment-year allocations;
  Phase 379 implements agricultural cooperative tested endpoints under
  the Phase 378 conditional contract. Phase 388 displays both as immediate
  local hypothetical previews, without treating display as consent.
  These are not ordinary supported estimates or legally established bounds.
- Keep incomplete earnings, deferred favourable calculations, unknown
  divisor days and unsupported categories explicit. No legal evidence or
  release gate is waived by the candidate.

## Reproducible local checks

Use a clean checkout, a supported Node version and a supported, patched Go
release. Run `npm ci`, `npm test`, `npm run build`, then
`bash release_make/build.sh`. Verify `SHA256SUMS.txt` in the output directory;
check all four platform binaries and `LICENSES.txt`. Do not distribute unsigned
binaries without the existing warnings. Native Windows tests and actual
browser startup/shutdown are separate from cross-compilation.

For synthetic real-PDF controls, run from the project directory:

```sh
node --input-type=module - <<'JS'
import {writeFileSync} from 'node:fs';
import {monetaryExtractionCases,monetaryExtractionPdf} from './tests/pdf-monetary-extraction-fixtures.mjs';
for (const name of ['unruled-aligned','unruled-plus-5']) {
  const fixture = monetaryExtractionCases.find(f => f.name === name);
  writeFileSync(`synthetic-${name}.pdf`, monetaryExtractionPdf(fixture));
}
JS
```

Start the standalone launcher, open the printed loopback address in a real
browser, and select 2026-12-01 before choosing the file. The aligned synthetic
control must show 275100 Ft/month (the frozen P0 reference); the shifted
control must withhold calculation and report a structural blocker. Reset
between tests. These fixtures are independently invented, not authentic
financial histories.

| Check | Acceptance criterion |
|---|---|
| Browser and launcher | Native Windows launch and shutdown; Linux launch; no unexpected console errors; supported browser versions recorded. |
| Network | Fresh browser context with developer tools recording all requests including workers; only required loopback static assets; no external traffic, request bodies or query-string inputs; repeat without internet connectivity while loopback remains available. |
| Response security | Restrictive CSP on document and worker responses, no-store, no-referrer, nosniff, anti-framing; reject foreign hosts and non-GET/HEAD, query strings and bodies. |
| Persistence and reset | No cookies, local/session storage, IndexedDB or Cache Storage entries containing inputs; reset clears file, results, review and acceptance; reload/back navigation and cancelled imports do not expose old results. No secure-erasure claim. |
| PDF rejection | Shifted numeric cell blocks calculation; malformed, encrypted, oversized, unsupported scanned or hostile synthetic PDF cannot cause a successful result or external request. |
| Accessibility and layout | Keyboard-only navigation, visible focus, readable labels, dialog close/focus return, live result announcements, 200% zoom and narrow viewport without clipped controls. |
| Conditional panels | Synthetic other-work and cooperative cases show tested amounts immediately, visible conditional labels and closed assumption details; no selected amount or later-income/MÁK export. Ordinary conditional preview does not authorize later earnings; reset removes any actual consent. |

For private self-directed trials only, repeat the four-document practical
coverage check locally at the same commencement date. Run the existing
amount-free `--coverage-audit` individually per PDF; the research paths have
separate diagnostics. Verify the immediate browser preview and, separately, any later-earnings acceptance,
not just CLI feasibility. Verify that the 2026 recalculation action is
visible immediately after the wage rows, that the 2027 forecast is separate,
and that entering a month beyond the 2026 cutoff disables only the 2026 action
with a visible explanation. Do not copy financial outputs, filenames,
screenshots or authentic record details into the repository or release notes.
The ordinary-estimate blocker on a research-only path is expected.

## December review checkpoint

See [RELEASE-0.2.0-REVIEW-FIXES](RELEASE-0.2.0-REVIEW-FIXES.md) for the
corrections addressing F1–F5 and the remaining statutory cases.

## Remaining gates

The existing [ROADMAP](ROADMAP.md) public release gates, independent statutory
and award review, privacy/security/dependency audit, browser accessibility and
additional PDF layouts remain outstanding unless separately demonstrated.
Do not infer completion from regression counts or the availability of an
experimental result. Both legal reviews remain dated assessments;
the remaining P1 items are not closed by this checkpoint. The managed browser in the
Phase 380 test environment refused loopback navigation, so browser verification
was not completed there. Packaging using an older test-only Go toolchain is
not a distribution build. Do not publish those test binaries.

## Draft Hungarian release notes (review before use)

**Nyugdíjkalkulátor v0.2.0 – fejlesztői előnézet**

- Javított PDF-ellenőrzés és részletesebb tájékoztatás a számítás korlátairól.
- További feltételes helyi számítások történeti jogviszonyokhoz, többek között
  az éven átnyúló megbízási díjhoz és a mezőgazdasági szövetkezeti tagsághoz.
- A feltételes eredmények közvetlenül megjelennek; a kutatási összegek
  nem jogi alsó és felső határok és nem jelentenek nyugdíjmegállapítást.
- A 2026-os számítás mellett a 2027-es előrejelzés továbbra is feltételezett
  forgatókönyv, nem a végleges 2027-es szabályok szerinti számítás.

Kísérleti helyi tesztverzió, nem hivatalos nyugdíjbecslés. Saját PDF-et csak
saját megbízható eszközön, helyi kipróbálásra használjon. Nyilvános vagy
megosztott teszteléshez csak kitalált adatokat használjon. A binárisok nincsenek
digitálisan aláírva. A biztonsági és jogi ellenőrzés még nem zárult le.

The consolidated candidate sets `package.json` and `package-lock.json` to
0.2.0. This prepares version metadata only; do not tag until the maintainer
completes the applicable development-preview checks. The existing tag workflow
creates a draft prerelease; it must not be published automatically.
