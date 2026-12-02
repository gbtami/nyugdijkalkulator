# Legal conformance engineering checkpoint (Phase 341)

Scope: the four P0 engineering recommendations in the original
[2 December 2026 review](../LEGAL_CONFORMANCE_REVIEW.md), for the 2026 domestic
old-age amount model. Preserve the review as a dated observation of its
original revision, including its **PARTIALLY CONFORMANT** decision. This
follow-up is a local engineering regression checkpoint, not a new independent
legal review, a change to the evidence register, or proof of a real award.

## P0 disposition and acceptance evidence

| Review recommendation | Implementation and regression evidence | Disposition and remaining boundary |
|---|---|---|
| Finding 1: retain printed eligible earnings (Tny. §22(1), (6), §43(3); Vhr. §15(3)) | Phases 336–337, `registry-layout.ts`; actual PDF.js fixtures: 38 original variants (17 clean, six previously blocked, 15 silent losses), plus two detached-fragment PDFs and six additional geometry controls. | Fixed for the audited monetary-token geometry. All 15 previously unflagged losses now block; 17 clean and six blocked controls retain parity. No guarantee for unknown layouts, incorrect inferred columns/row ownership, earlier PDF.js text loss, OCR or arbitrary cross-page continuation. |
| Finding 2: amount-service reporting (Tny. §§20, 39, 43; Vhr. §56) | Phase 338, `simplified-estimate.ts`, `review-ui.ts`; actual prepared totals returned and rendered. Mixed case 7184 recognised / 7170 amount-days; 7299/7300 amount-day controls. | Display defect fixed. Does not verify the legal applicability of the reductions or the full-time exception. |
| Finding 3: contradictory ordinary input (Tny. §§37, 43, 22(10); Vhr. §16) | Phase 339, `form-data.ts`, `pension.ts`; both reject 7305 actual days / 5475 unscaled service days. Exact equality accepted; lower reduced amount-days and the statutory fallback controls retained. | Fixed under the supported classified input contract. No universal legal inference that divisor and coverage coincide for all concurrent or exceptional regimes. |
| Result semantics | Phase 340, `simplified-estimate.ts`, `review-ui.ts`; per-amount composable qualifications and reported/supplemented scope and post-statement gap. API and visible result tests. | Implemented for the PDF baseline, comparison and recent-employment panels. No claim that incomplete research amounts are legally valid estimates; manual development inputs and separate 2027 sensitivity model remain distinct. |

See the detailed engineering boundaries in
[PDF-MONETARY-EXTRACTION-AUDIT](PDF-MONETARY-EXTRACTION-AUDIT.md),
[PDF-AMOUNT-SERVICE-REPORTING](PDF-AMOUNT-SERVICE-REPORTING.md),
[ACTUAL-EARNINGS-SERVICE-CONSISTENCY](ACTUAL-EARNINGS-SERVICE-CONSISTENCY.md)
and [PDF-RESULT-QUALIFICATIONS](PDF-RESULT-QUALIFICATIONS.md).

The original extraction counterexample now preserves the 275100 Ft aligned
result and blocks the shifted positive cell instead of returning 274490 Ft.
A genuinely blank or printed-zero bonus still yields 274490 Ft. Ownership
validation does not recover or relocate a displaced payment. The real-PDF
observer now also checks absence of successful-result/service metadata and
scenario offers, and refusal of otherwise valid later wage supplementation
on a structurally blocked review, with and without hypothetical consent.

## Cross-cutting checkpoint

`tests/pdf-p0-conformance-checkpoint.test.mjs` combines previously independently
invented histories: the 2021 mixed regime with 14 days of reduction, the
1994–95 missing earnings interval (302 recognised days) and the historical
2000 benefit exclusion. It checks prepared service (7852 recognised / 7838
amount-days), no invented earnings rows for the missing years, actual days
within unscaled service, independent year-scoped consent, the displayed
21 years 173 days, and all three incomplete/conditional result flags together.
The later February–April 2026 salary scenario adds 89 days and leaves 245
uncovered post-statement days instead of 334; the historical qualifications
remain and the original review and PDF-only result are unchanged.

The checkpoint also reruns the existing MÁK published-input examples against
the final amounts and divisor/valorised totals recorded in the original review.
These are not a fresh independent transcription or a new statutory audit.

| Example | Divisor | Valorised total (engine) | Final Ft |
|---|---:|---:|---:|
| 8A | 13325 | 322603949 | 655055 |
| 8B | 4481 | 90006885 | 346525 |
| 8C | 4481 | 89868912 | 346065 |

The documented 2001 intermediate discrepancy remains: one Ft annual net and
eight Ft valorised difference in 8A, without a change in payable amount. The
review's 75-factor and 36-rate statutory comparisons remain historical evidence;
this checkpoint does not re-audit the dated NJT tables or reclassify legal rules.

To rerun the consolidated focused suite, compile first and run:

```sh
npx tsc
node --test tests/pdf-monetary-extraction-audit.test.mjs \
  tests/pdf-amount-service-display.test.mjs \
  tests/service-earnings-consistency.test.mjs \
  tests/pdf-result-qualifications.test.mjs \
  tests/pdf-p0-conformance-checkpoint.test.mjs
```

Run the full `npm test` and `npm run build` separately as well. Keep frozen
observations unchanged. The UI tests use an element double, not a real browser.

## Outstanding P1 questions (not resolved by P0)

The following are carried forward from the review, not new legal conclusions.
Do not expand support by choosing a convenient historical assumption.

| Research domain | Independent acceptance evidence still needed |
|---|---|
| Favourable benefit inclusion/grouping, Tny. §22(2)(h) | Overlapping wages, multiple benefit years, strict gain and equal-payable/different-basis cases. Independently establish each permitted alternative's money, coverage, divisor and award, including a branch at half coverage and one below. |
| Coverage vs divisor, Tny. §22(4)–(5), Vhr. §16(3) | Resolve days paid in one but not all concurrent relationships, before allowing a fallback to fill gaps. Distinguish coverage from divisor and avoid filling a day that already bears eligible earnings. |
| Proportional service, Tny. §39, Vhr. §56 | Independently classify partial months, sickness, full-time/training exceptions, and disjoint/concurrent low-base jobs. Verify 19 years 364 days vs 20 amount-years with legally established service, not just stipulated engineering inputs. |
| Pre-1988 and minimum-wage supplementation, Tny. §22(5) | Closest historical earnings, partial evidence followed by minimum wages, capped years, leap-day and odd-day cases; current PDF route blocks short coverage, manual minimum-wage fallback is limited to 2013 onward. |
| Annual tax and income timing, Vhr. §15(3)–(5) | Derive a mixed contribution-linked credit year, bonus payment-year boundary and taxable/exempt combination independently. Do not equate reported contributions with notional deductions; preserve the open 2001 rounding question. |
| Award dates, delay and rounding | Pin the full coefficient and service tables to effective NJT versions; check 1 January, 28/29 March, 1 July, 27 September and 31 December 2026; obtain discriminating 29/30-day delay and five-forint rounding cases. |
| Other limits | Explicitly retain §§19, 21/A and 82 limits; no entitlement adjudication, foreign regimes, private-fund adjustment or prior fixed pension determination from a PDF. Post-statement supplements still cannot repair every initially blocked career. |

The original review's legal matrix remains dated and should not be rewritten
as if all PARTIALLY CONFORMANT, DATA-LIMITED or UNVERIFIED operations are
resolved. Missing evidence is not a request for an applicant to reconstruct
historical payroll information.

## Phase 342: local authentic coverage checkpoint

Measure automatic and hypothetical conditional availability separately on the
same independently identified careers and document variants used previously,
with the fixed 2026-12-01 commencement. `pdf:probe -- --coverage-audit` accepts
exactly **one** PDF path per invocation. Compile once, then run the equivalent
probe for each path separately, retaining the reports privately outside Git:

```bash
cd ~/nyugdijkalkulator
npx tsc
umask 077
out=$(mktemp -d "$HOME/coverage-phase-342.XXXXXXXX")
n=0
for pdf in "$HOME"/nyugdij_kalulator/*.pdf; do
    [ -f "$pdf" ] || continue
    n=$((n+1))
    node scripts/pdf-probe.mjs --coverage-audit "$pdf" \
        > "$out/$n.json" 2> "$out/$n.err"
    printf '%s\n' "$?" > "$out/$n.exit"
done
printf 'Local reports: %s (%s files attempted)\n' "$out" "$n"
```

A nonzero exit can still accompany a valid JSON structural-blocker report;
only count it as a probe failure if the report is absent/invalid. Inspect
locally before summarising. Count files separately from independent careers
and distinguish automatic from hypothetical results. Record unresolved issue
counts, service/coverage blockers, known-earnings-only research and deferred
benefit decisions. Existing diagnostic counts are not a full projection of
Phase 340's result metadata (e.g. partial sequential missing earnings); do not
interpret zero missing-wage scenario counts or null deferred counts as proof
of complete data. Keep per-document reports, paths and all private financial
material local. No PDFs or document-derived fixtures belong in Git or shared
support channels. Any voluntarily shared summary should be aggregate and
non-identifying. See [PDF-IMPORT](PDF-IMPORT.md) for diagnostic semantics.

## Release decision

The P0 engineering checkpoint supports proceeding to local coverage
assessment, not publishing or approving a general PDF-to-award estimator.
No version bump, authentic PDF test, new external MÁK comparison, independent
legal or award validation, real-browser privacy/security/accessibility audit,
or Windows launcher test is part of this phase. Keep the synthetic-only
public development-preview gate and all other release gates unchanged.
