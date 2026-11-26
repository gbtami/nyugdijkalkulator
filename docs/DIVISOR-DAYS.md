# Concurrent ordinary insured relationships — divisor-day draft

Evidence ORD-06 (D, documented, not independently validated). Development preview only.

## Primary rules

- [168/1997. (X. 6.) Korm. rendelet, Vhr §16(1)–(4), version effective 2026-01-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.100), and [version effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), checked 2026-11-26. Both have identical relevant wording. §16(3) explicitly applies to income periods after 1996-12-31: where multiple insured relationships exist concurrently, a day is eligible only if every active relationship has earnings on it. §16(2) separates divisor days from proportionally recognised service time; §16(4) excludes certain suspension/full-month flat/minimum-contribution cases. The complete amendment and commencement-date audit, including changes outside these versions, is still outstanding.
- [Tny §22(10), version effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.101) requires eligible insured earning days, including applicable rest days, public holidays and free days. §22(2) conditional-benefit selection and pre-1997 primary-occupation rules are not resolved by this prototype. No new deduction or tax interpretation is introduced.

## Implementation

`src/divisor-days.ts` implements the reviewed calendar calculation for income years 1997–2026 in the 2026 award preview. For each day in the supplied annual interval, count active relationships and active relationships with qualifying earnings. Count one divisor day iff the two counts are equal and nonzero. Use inclusive Gregorian dates, UTC day ordinals and integer counts (no rounding). Gaps in explicitly reviewed earning intervals mean no qualifying earnings. Caller must have established all relevant relationships, legal eligibility, exact earning dates and any excluded days. No inference of actual tax, paid contributions, ceiling days, service time, payment dates, benefit grouping, or 36-hour exemptions. No inference for pre-1997. An insured interval is not a payment interval.

`src/pdf/divisor-draft.ts` offers a separate unconfirmed day-only draft in unresolved years, after 1996, when all source insurance intervals lie within the reviewed year/award cutoff, have full recognised-day counts, and have distinct unambiguous category/date association with income records. Every insured day must have explicit earning-period or unpaid-period evidence. No split amounts, unidentified JENYI, benefit overlaps, unrecognised categories, mixed financial columns, overlapping same-family insurance intervals, duplicate overlapping income intervals or unpaid periods overlapping another relationship. A missing earnings record is not evidence of zero pay. A recognised day count is used only as a conservative filter, not as a divisor. The source evidence is suggestive, not proof of eligibility or relationship identity; the user must independently confirm these. The PDF cannot identify the owner of a concurrent unpaid row without additional information. That case is supported only by the reviewed interval function, not by automatic PDF association.

A draft is separate from partial salary proposals. The UI shows the unique insured calendar days, concurrent days, excluded days and suggested divisor. The user must verify that the entire included income set corresponds to the draft, then may fill only a blank divisor. It preserves existing money/payment fields, invalidates nonemployee confirmations, and does not resolve the annual review. Existing partial proposals remain explicitly incomplete and are not a complete concurrent-relationship calculation. Existing annual wage proposals are now blocked if overlapping employee insurance rows have indistinguishable ownership, even if the wage rows themselves do not overlap. Service-time warnings remain separate. No new persistence or raw text retention.

## Tests and limitations

`tests/divisor-days.test.mjs`: synthetic overlaps, unpaid days, uninsured gaps, duplicated earning intervals, leap days, pre-1997/1997 boundary, award cutoff, invalid dates, missing/ambiguous PDF evidence, no-overwrite and confirmation invalidation. `scripts/make-synthetic-pdf.py --concurrent` generates an invented one-year example; `scripts/test-concurrent-pdf.mjs` checks PDF.js through draft staging. It has 365 unique insured days, 183 concurrent days, 5 nonconcurrent unpaid days and a 360-day draft. This is not a complete pension history. The service sum warning is expected because concurrent insurance rows are summed in that separate diagnostic; it must not be used to set amount-service time. The three complete career fixtures are unchanged.

Firefox smoke test: import the concurrent fixture with commencement 2026-12-01, open the 2019 source records, check the 360-day draft and use **Osztónap előtöltése (ellenőrizendő)**. Confirm the input is staged, the annual review is still pending, an existing divisor is not overwritten, and the reset clears all state. Do not calculate a pension from this one-year fixture. Concurrent contribution eligibility and shared cap allocation still require independent review. No official worked example yet; local tests do not establish legal parity. All existing release gates remain in force.

## Phase 53 automatic scenario

The existing unconfirmed manual draft and one-year fixture remain unchanged.
The automatic synthetic baseline now reuses the same conservative association
and day result in supported uncapped concurrent ordinary years only. Service
interval union must reconcile to the authority statement; every overlapping
calendar year must be prepared and all earnings accounted for. See the phase
53 section of [ESTIMATION-MODES](ESTIMATION-MODES.md) for precise exclusions,
assumptions, the complete career fixture and expected dual amounts. No inference
of missing pay, same-family ownership or a shared historical ceiling.

## Phase 81: partially recognised insurance

See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md) for the narrow 2013–2019 ordinary unpaid-leave reconciliation scenario, separate service and divisor counts, safeguards and remaining evidence gaps. No automatic allocation of an unexplained service deficit. Synthetic-only gate unchanged.
