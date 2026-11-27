# Historical tax-exempt bonuses — phase 82

Scope: 2026 award preview, ordinary employment earnings paid from 1988-01-01
through 1990-12-31. This is a PDF preparation change, not a new tax or
contribution rule. Synthetic-only release gates remain in force.

## Evidence and boundaries (accessed 2026-11-26)

- [Tny, version effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), §22(1)(a) and (6)–(7): historical main-occupation earnings and qualifying bonuses/profit sharing; statutory contribution deduction before notional income tax. The historical classification of each payment is not inferred by this patch.
- [Vhr, version effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), §15(1), (2), (3)(a–f), (4)(a): deduct contributions, calculate notional tax on taxable regular and nonregular earnings, and add contribution-reduced non-tax-base pension-contributory earnings afterwards; the historical 12,000 HUF annual tax-base deduction in 1988–90 remains unchanged. Earlier 2026 award-date effective versions remain subject to the existing general audit.
- [MÁK calculator earnings-entry guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez) (page image checked): separates ordinary, nonregular and pre-1991 exempt payments and identifies reconciliation decisions as the source of earnings. This supports consolidating the two explicitly exempt source columns into the calculator's single exempt input, not treating an unlabelled award as exempt.
- [Official calculator glossary, tax-exempt payments section, PDF pp. 8–9](https://kalkulator.onyf.hu/resources/docs/nyugdijkalkulator-hasznalati-utmutato.pdf) (page images checked): examples include specified 1987 earnings paid in 1988 and historical awards/benefits in kind under rules before 1991. Do not treat every historical bonus as exempt or independently reconstruct eligibility, exemptions or payment dates. The precise historical tax-law amendment chain and individual award exceptions are not established by this research.
- [MÁK examples, pp. 3, 6](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/nyugdijszamitasi-peldak) (page images checked): individual ceiling begins March 1992, and the 1988 example adds the 6,300 HUF contribution-reduced exempt year-end payment after PIT. [MÁK annex 2](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/2.-sz.-melleklet---levonando-jarulekok-szazalekos-kulcsai) corroborates the existing 10% employee deduction in 1988–90. No new rate is introduced; the original historical rate enactments have not been independently re-audited here.

## Preparation

`annual-review.ts` accepts a positive integer `exemptBonus` for a single-year
1988–90 ordinary employee row with positive regular wages. In otherwise
eligible annual candidates (including boundary-year and explicitly incomplete
review proposals), `exempt = sum(exemptRegular + exemptBonus)` over the used
wage rows. The raw cells remain separate, including null versus zero. The
ordinary engine `netEarnings` applies the existing 10% deduction to the
combined exempt base, excludes it from taxable annualisation and adds the net
amount after PIT. No new earning days, service days, caps, reallocation to
other years or actual-withholding substitution. Normal coverage, insurance,
category, absence, overlap and aggregate checks still apply.

Standalone awards with no positive regular wage in the same record, positive
exempt bonuses after 1990, other regimes, ambiguous records and taxable or
unclassified profit-share cells remain unresolved in phase 82. Phase 84 adds a
separate limited pre-ceiling mapping for taxable nonregular profit sharing; see
[PROFIT-SHARING](PROFIT-SHARING.md). An `exempt-bonus` warning
also blocks partial ordinary proposals for that year rather than silently
omitting the unresolved bonus. Later-year exempt regular earnings retain the
existing guard. This narrow mapping assumes the PDF reports distinct gross
contribution-liable amounts in the indicated calendar year, consistent with
the guide; authentic populated exempt-bonus fields and payment-year semantics
have not been inspected. No generic rule for modern tax exemptions.

## Validation

The published fictional 1988 calculation (also already in `official-inputs.mjs`)
uses 93,000 HUF regular gross and 7,000 HUF exempt gross, 366 earning days.
Synthetic registry rows place the latter in the exempt-bonus field. Expected
annual results: 83,700 regular after contributions; 6,300 exempt after
contributions; 71,700 taxable base; 4,825 notional tax; 85,175 net;
5,859,614 valorised (factor 68.795). The new PDF-to-engine test matches all
checkpoints and shows the bonus changes neither notional PIT nor divisor days.
The MÁK example validates annual netting, not the physical PDF source column
or a newly observed final pension amount. Existing live `bonus-1988` oracle
observation (241,805 HUF, with taxable bonus and exempt earnings) is preserved.
Additional synthetic tests cover 1988–90, the 1991 transition, distinct source
columns, sequential/overlapping rows, absent regular income, other blockers
and a partial document year. Evidence D for preparation (ORD-26); no public
release or authentic field-validation claim.
