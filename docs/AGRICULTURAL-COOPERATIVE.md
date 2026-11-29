# Historical agricultural cooperative membership

## Phase 200 — Source evidence and guarded import

Do not confuse a historical mezőgazdasági (termelő)szövetkezeti tag with a
modern insured őstermelő, an employee, or an ordinary company member.

For new 2026 awards, [Vhr (168/1997 Korm.) §§17,40,43, version effective
2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101) (checked
2026-11-29; subsequent boundary not audited) establishes special treatment:

- §17(1) concerns pre-1993 cooperative earnings and excludes specified
  periods from the earnings divisor, including the §40(6) cases.
- §17(2) uses monthly earnings and a corresponding notional PIT period
  calculated with 30 days per month. Do not substitute the general annual
  netting formula or assume that recognised service days equal divisor days.
- §17(3) separately addresses earnings from other insured relationships
  during membership. Mixed ordinary/cooperative earnings cannot simply be
  merged into a general employee calculation.
- §40(4) defines historical ten-hour workday units through 1992-12-31;
  §§40(6)–(7),42–43 address qualifying membership and exclusions. §43 also
  covers certain paid-contribution periods and further divisor exclusions.
  The number of workday units is neither an ordinary calendar-day count
  nor a substitute for the authority's recognised service-time total.

Historical research checkpoints, not an audited executable schedule:
[89/1990 (V. 1.) MT rendelet §305](https://njt.jog.gov.hu/jogszabaly/1990-89-20-65)
addresses historical cooperative pension earnings;
[48/1992 (III. 13.) Korm. rendelet §24](https://njt.jog.gov.hu/jogszabaly/1992-48-20-22)
amends §99 of that regulation and identifies a post-1992-02-29 contribution
basis transition. Exact effective text, exceptions and transitional scope
need verification before implementing historical income treatment. Do not
apply historical award-date rules to a new 2026 award. The field's presence,
even after 1992, is not proof of the applicability of the historical workday
rule. The relationship between reported earnings, contribution bases,
credited units, excluded periods and notional tax remains unresolved.

### Implementation and evidence status

The layout adapter recognises the two explicit cooperative membership labels
and retains independent category evidence when a label is ambiguous or split
across pages. The optional `tenHourWorkdays` field is read separately from the
core insurance grid only when the exact semantic heading and enclosing vertical
borders are identified; printed zero, empty and unrecognised are distinct.
Probe output reports presence only, never the number of workday units.

`agricultural-cooperative-unresolved` prevents ordinary and divisor drafts,
both estimate modes, unsafe partial candidates and manual omission of the
unresolved component. Positive workday evidence independently triggers review,
not an automatic legal classification. No new income, deduction, service or
valorisation formula; no change to the statutory engine or release gates.
The authority's recognised service statement remains the service-time input.

Synthetic tests cover labels in both tables, split labels, optional cell
geometry, positive/zero/blank distinctions and fail-closed preparation.
Evidence is D for documented source recognition/guarding, U for unresolved
historical source semantics, netting and divisor treatment. Independent
authority calculation validation is pending. No authentic data in fixtures.
