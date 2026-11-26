# Legal specification — draft, 2026-11-25

Scope is the amount of a newly awarded domestic old-age pension, not entitlement. The official calculator is a UX and comparison oracle, not a substitute for legislation. Sources and effective-date caveats in SOURCES.md. This is engineering research, not legal advice.

## Rule map

| Rule | Authority | Implementation decision |
|---|---|---|
| Full/partial pension and Nők 40 | Tny 18–20 | Assume entitlement already established; amount only; use amount-specific recognised service time, not Nők 40 qualifying time |
| Service time | Tny 37–43, annex 2 | Accept authoritative days/years; 365 days per year, no rounding up; do not adjudicate service history |
| Proportional service | Tny 39; Vhr 16(2) | Use reduced service time for multiplier, unreduced qualifying earning days for divisor |
| Minimum | Tny 20(3–4); Vhr 11; MÁK summary | 28,500 HUF for qualifying full pensions with at least 20 amount-years; if average is lower, use average instead; no floor for partial pensions |
| Delayed retirement | Tny 21 | 0.5% per complete 30 additional qualifying service days after applicable retirement age, at least 20 years of service; may exceed average |
| Private fund | Tny 21/A, annex 1 | Exclude relevant untransferred private fund cases, matching official calculator limitation |
| Earnings | Tny 22(1–3a), Vhr 14 | Use statutory contribution base, not take-home pay or generic gross salary |
| Coverage and supplementation | Tny 22(4–5) | Check half of shorter of averaging period and service period; if insufficient, supplement using closest pre-1988 earnings then statutory minimum wages |
| Netting | Tny 22(6–8), Vhr 15 | Historical contribution deduction followed by notional income tax, not actual tax paid |
| Valorisation | Tny 22(9), Vhr 15(6), annex 2 | Bring earlier earnings to preceding-year level |
| Divisor | Tny 22(10), Vhr 16–17 | Eligible calendar earning days, including relevant rest days; special overlap rules |
| Degression | Tny 22(11) | Marginal reductions above 372,000 and 421,000 HUF |
| Rounding | Act IV of 2008 §1; MÁK examples 8A–C | Final amount rounded upward to a multiple of 5 HUF; intermediate whole-HUF boundaries remain provisional |

## Earnings selection

For pre-1997 records, main employment generally takes precedence; later records can contain several insured jobs. Include only statutory earnings bases. Special bases (EKHO, KATA, tips, service fees, contribution floor, agreements, agricultural employment) need explicit normalisation or rejection. Tny 22(2) benefits and concurrent earnings are included only when advantageous; this requires paired earnings/day scenarios, not blindly adding benefit amounts. The restricted comparison prototype and unresolved legal grouping/netting questions are documented in [FAVOURABLE.md](FAVOURABLE.md). Earnings while already receiving own-right pension are excluded under 22(3a).

## Coverage

Do not interpret the half-coverage test as simply half of all years since first employment. Use the statutory averaging interval or shorter service duration. Exact day count, odd-day threshold and treatment of proportional service in this test must be confirmed from worked examples and law before enabling it. Example B uses pre-1988 records, example C minimum wages; both are now implemented for the documented cases (see PENSION-ENGINE.md). No silent zero substitution.

## Scope limits

Annex 2 specifies reduced multipliers for amount-specific service below 15 completed years. Phase 70 implements this for positive amount-service days and separate qualifying unscaled service; parity with the official calculator below 15 amount-years is not established (SRV-02). Exclude international coordination, survivor benefits, disability benefits, pension increases after award, exceptional pensions, appeals, other benefit types and eligibility adjudication. Nők 40 amount is supported only after recognised amount-time is supplied. Delayed retirement increase is a proposed extension to visible official form, not confirmed parity. The official form accepts service years only; extra fields may be necessary for correct minimum and coverage checks.

## Historical data to transcribe

MÁK attachments 1–7: contribution ceilings, contribution rates, tax brackets, notional allowances, valorisation, degression, minimum wages. Preserve effective dates, units, component-specific cap rules and source page. 1991 employee rate 0.2%; 2006 health 4.6%, employee 1.1% are statutory special rates. Split 1992 at March 1 as official form does. Do not infer cap from divisor days alone without verifying historical rules. Check any midyear rates and their prescribed averaging conventions.

## Release condition

Review rules effective on each supported commencement date, including temporary/decree overrides. The retrieved consolidated Tny is effective 2026-09-27 onward; Vhr 2026-07-01 onward. Earlier 2026 effective versions still require comparison. No claim of full legal coverage or calculator parity until the historical pipeline, fixtures and independent review are complete.

## Future-year reform

Parliament adopted T/932 on 2026-11-24. The proposed 2027 minimum is 120,000 HUF and the draft changes the minimum-pension exceptions as well as the amount. See [2027-CHANGES.md](2027-CHANGES.md) for sources, outstanding promulgation checks and separate year-specific implementation requirements. No change to the supported 2026 rule set.
