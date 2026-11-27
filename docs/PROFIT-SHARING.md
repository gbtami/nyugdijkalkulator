# Historical profit sharing — phase 84

Scope: synthetic 2026 award previews, ordinary employment earnings reported
in 1988-01-01–1991-12-31. This is a conservative preparation assumption,
not a new statutory rate or a claim that every profit distribution is wages.

## Evidence (accessed 2026-11-27)

- [Tny, version effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103), §22(1)(a), (6)–(7), includes eligible historical main-occupation earnings and year-end profit sharing paid during the relevant period, with contribution and notional tax deductions. It does not specify the exported PDF column semantics.
- [Vhr, version effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22), §15(3)(a–b), expressly groups taxable year-end profit sharing with taxable bonuses, not with the ordinary earnings annualised from paid days (except the already documented 2010–2012 combined annualisation rule). §15(3)(f) distinguishes contribution-liable earnings outside the tax base. The existing engine implements these categories; the historical rate and tax amendment chain and earlier award-date versions are not newly audited here.
- [MÁK earnings-entry guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-kereseti-adatok-rogzitesehez) (page image checked), groups bonuses and profit-sharing payments in nonregular income and lists pre-1991 exempt payments separately. The guide identifies reconciliation decisions as the source, and explains the ceiling introduced 1992-03-01. It is not a field-level data dictionary. The original payment-year, tax classification and distinctness of the PDF cells have not been independently established from populated authentic examples.

## Preparation policy

For ordinary employee rows with positive integer regular wages in one calendar
year from 1988 through 1991, interpret the separate `profitShare` cell
(Járulékköteles részesedés) as additional taxable nonregular gross earnings,
consistent with the separate exempt columns and MÁK's guide. This is a
source-column assumption disclosed by the automatic preview
(`historical-profit-share` and the affected annual trace), not an inference about arbitrary dividends or
company distributions. Aggregate `bonus + profitShare` exactly once; retain
both raw cells for inspection. Keep the existing separate exempt mapping for
1988–1990. The regular base, service days and divisor are not changed by the
amount. The existing annual netting engine performs contributions and notional
PIT, including annualisation of regular earnings only in this interval.

All prior coverage, overlap, absence, category and aggregate checks still apply.
Nonzero standalone profit sharing, invalid values, cross-year records, other
relationship categories and years from 1992 onward remain unresolved. Do not
infer a payment date, move amounts across calendar years, or infer historical
eligibility from the label. The 1992 cutoff is an implementation boundary, not
a claim that the legal treatment ended in 1991: later periods require cap and
source-field research. No manual override or omission of an unresolved
`profit-share` year within an active PDF review; independent manual calculation
outside an import remains unchanged. No new public-use approval.

## Validation

Synthetic source-column extraction, annual preparation for 1988–1991, 1992
boundary and later rejection, distinct exempt/bonus fields, unsupported and
invalid inputs, overlap, incomplete-mode refusal and partial-document-year
regressions. A 1990 half-year example with 60,000 HUF regular, 10,000 HUF bonus
and 5,000 HUF profit share yields 54,000 regular and 13,500 nonregular after
contributions over 184 days; annualisation uses round(54,000 × 365 / 184) +
13,500, not the annualisation of the combined amount. Its two pension results
match the equivalent synthetic 15,000 HUF bonus input. This is internal
metamorphic validation, not an independent MÁK pension observation. Authentic
populated columns and independent profit-sharing calculation remain pending.
