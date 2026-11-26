# Concurrent insured relationships: contribution exemptions

Research 2026-11-26. ORD-07: D for identified payroll provisions, U for
pension-specific application. Scope of intended award engine: 2026 only.
No new executable pension deduction is authorised by this record.

## Three independent payroll mechanisms

1. Personal health contribution exemption in a further insured relationship.
2. Separate entrepreneur levy exemption (Flt, from 2005 until the levy ended).
3. Entrepreneur minimum-base exception: actual eligible income rather than a
   prescribed minimum. This is a base rule, not a zero contribution rate.

A shared contribution ceiling is a fourth, independent issue. A day-count
union, relationship label, or pension contribution amount does not establish
weekly working hours or which other contributions were legally applicable.

## Payroll chronology (not a pension rate table)

| Ordinary period, inclusive | Health exemption for qualifying further relationship | Evidence / limitations |
|---|---|---|
| 1988–1996 | Unknown in this audit | Do not infer absence or extend 1997 backwards. |
| 1997-01-01–1997-12-31 | Whole personal health component | Old T. amendments; January contribution-period transition; 4% standard component. |
| 1998-01-01–2005-12-31 | Whole personal health component | Tbj 32; amendments include severance-related coverage; full intervening effective-version audit still required. |
| 2006-01-01–2006-08-31 | No 36-hour personal health exemption | Tbj 32 repealed; all relationships subject to health contribution in ordinary case. Other exemptions not excluded by this finding. |
| 2006-09-01–2011-12-31 | Cash-benefit health component only | Tbj 31(3); 2% at September 2006 introduction; later rates and precise eligibility wording require separate audit. |
| 2012-01-01 onward | No former Tbj 31(3) exemption | December 2011 transitional payments through January 10, 2012 must be treated separately in payroll. |
| 2020-07-01 onward | Unified contribution regime | Minimum-base exception remains distinct; not a blanket exemption. |

Primary sources (retrieved 2026-11-26):

- [1996 LXXXVII](https://njt.jog.gov.hu/jogszabaly/1996-87-00-00): amendments to old T. personal contributions, sole proprietors and company members; §27(5) first applies §§10–15 to January 1997 contributions. One relationship reaching 36 hours is the stated condition; pension contributions remain subject to combined ceiling. The daily ceiling in these provisions is 3,300 HUF. Do not assume its allocation from total earnings alone.
- [Original 1997 LXXX](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.0), §§24, 27–32; [1997 CLIII §40](https://njt.jog.gov.hu/jogszabaly/1997-153-00-00) substitutes §32; [1998 LXVII §11](https://mkogy.jogtar.hu/jogszabaly?docid=99800067.TV) substitutes §32 again and addresses severance-related insurance time. Check the latter's commencement and intervening amendments before implementing exceptional cases.
- [2005 CXIX §202(2)(a), (5)](https://mkogy.jogtar.hu/jogszabaly?docid=A0500119.TV&pagenum=3): repeal of Tbj 32 and transitional contribution-period rules. Contemporary supporting evidence: [University of Pécs 2006 bulletin](https://epa.oszk.hu/05400/05452/00052/pdf/EPA05452_oh_2006_01-02.pdf) describes payment in all relationships regardless of 36 hours. Only indexed text inspected, not PDF image; primary repeal is controlling.
- [2006 LXI §§137, 148, 251(1)–(2)](https://njt.jog.gov.hu/jogszabaly/2006-61-00-00.0): split personal health contribution from September 1 (4% in-kind, 2% cash); §31(3) exempts only cash component in further relationship. §31(4) separately addresses entrepreneur bases and aggregation of working hours. Do not automatically apply that aggregation to every earlier version of the health exemption. Later wording explicitly addresses aggregation in §31(3); see [historical Tbj version](https://njt.jog.gov.hu/jogszabaly/1997-80-00-00.44); exact effective boundary of wording change not established here.
- [2011 CLVI §216, repeal list, subsection (2) point 18](https://mkogy.jogtar.hu/jogszabaly?docid=a1100156.TV&pagenum=3): adds Tbj 65(2) and repeals 31(3). Ordinary January 2012 income uses new rules; qualifying December income received by January 10 and reportable for December uses old rules for payroll. Pension-specific treatment of the bridge is unresolved.
- [2004 CI, insertion of Flt 46/B](https://mkogy.jogtar.hu/jogszabaly?docid=a0400101.TV&pagenum=3) and [2005 XXVI §47](https://mkogy.jogtar.hu/jogszabaly?docid=a0500026.TV): separate entrepreneur levy exemption for concurrent 36-hour employment. Do not add this levy to a mandate or assume that the 2006 health exemption repeal also repealed the levy exemption. Full 2005–09 effective chain and pension treatment remain to audit.
- [2019 CXXII](https://net.jogtar.hu/jogszabaly?docid=a1900122.tv): unified insurance contribution and concurrent entrepreneur base rules. Review historical effective versions before implementing base calculations.

## Pension-specific interpretation: unresolved

[Tny 22(6)(a)](https://net.jogtar.hu/jogszabaly?docid=99700081.TV),
2026-09-27 effective consolidated version, specifies computed deductions
using rates in force at payment. [MÁK methodology](https://www.allamkincstar.gov.hu/nyugdij/sajat-jogu-ellatasok/az-oregsegi-nyugdij-osszegenek-szamitasa)
explains the statutory contribution and tax reduction stages. Neither source
as inspected supplies a worked example distinguishing a 36-hour exempt
secondary income from a standard income. The payroll exemption is established
in principle; its carryover to notional pension deductions is not. Nor is the
opposite (always applying full standard rates) established by these sources.
The existing standard regime confirmations continue to exclude these cases.

Illustrative discrimination case, not an official result: 2004 secondary
insured mandate, 100,000 HUF eligible common base, below shared ceiling,
qualifying 36-hour primary employment. Standard rate 8.5% pension + 4% health
produces 87,500 HUF before notional PIT. Payroll-exemption interpretation
produces 91,500 HUF. The 4,000 HUF difference is before annual tax and
valorisation, not a pension amount. Do not encode either as the expected
pension answer absent additional evidence.

## Implementation and validation plan

- Seek an anonymised official worked calculation, written MÁK methodology or
  expert interpretation explicitly addressing Tny 22(6) and Tbj 32/31(3).
  The ordinary MÁK calculator's annual gross/day input cannot by itself
  distinguish two otherwise identical records with different weekly hours.
- Model eligible gross separately from actual payroll bases and deductions,
  then pension-specific deduction components. Preserve payment date and
  earning/insurance period separately. Do not use an arbitrary rate override.
- Permit multiple slices of one relationship if its regime changes; reject
  duplicate earnings and unresolved cap allocations. Aggregate reduced
  taxable regular earnings before the single annual tax calculation.
- Test 35 versus 36 hours, missing hours, additional employment/mandate/
  entrepreneur, full vs partial overlap, combined hours only where supported,
  2005-12-31/2006-01-01, 2006-08-31/09-01, 2011-12-31/2012-01-01,
  January 10/11 bridge including wrong earning month, and separate levy/base
  rules. Test that PDFs without adequate evidence cannot confirm the regime.

No independent pension calculation located; no new numerical regression
expectations or user-facing regime choices. Baseline 465 tests and build
passed; documentation-only patch. Release gates unchanged.
