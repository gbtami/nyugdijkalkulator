# Algorithm specification — draft

## Estimation preparation

See [ESTIMATION-MODES](ESTIMATION-MODES.md) for the simplified baseline and PDF-informed detailed preparation contract. The shared engine below receives independently prepared, validated inputs; explicit defensible fallbacks belong in preparation, not in statutory calculation functions. The existing development form and fail-closed rules are retained.

## Input contract

Amounts in integer HUF; dates ISO local calendar dates (no timezone arithmetic). Pension start date is exclusive upper bound for earning periods (example 2026-03-16 has 74 days in 2026). Keep missing fields distinct from zero. Input rows: period start/end, gross eligible taxable regular earnings, taxable bonus-like earnings, tax-exempt contribution base (official form 1988–90), divisor days. 1992 has two input periods, ultimately annual tax computation requires consolidation. Retain authoritative contribution-base days separately if cap rules require them. Recognised amount service days/years, coverage service duration, full/partial status and delay days are independent inputs; never infer from sum of divisor days. For PDF import retain page/row reference, confidence and review status, not identifiers.

## Pipeline

1. Validate dates, nonnegative integer values, day bounds, duplicates, supported year and complete user confirmation. Blank rows must be explicitly confirmed as no earnings. Reject unknown classifications and unsupported special cases. Normalise earnings to statutory contribution bases; resolve overlap using Vhr 16(3), which requires careful treatment of concurrent jobs, not simply summing or unioning days.
2. For the supported classified actual earnings input, reject actual earning days exceeding recognised unscaled service (before supplementation; never compare against proportional amount-service). Determine half-coverage under Tny 22(4). If necessary use closest documented pre-1988 earnings; if unavailable, fill required missing calendar days backwards from award date with then-valid monthly minimum wage / 30. Add those days to divisor; keep synthetic amounts visible. Need exact allocation and rounding verified. Pre-1988 earnings use 1988 pension contribution rate only, then valorisation.
3. Apply historical ceilings to relevant bases and calculate statutory contribution components by period. Verify which components capped and whether gross earnings itself is capped; retain all components in trace. Aggregate by calendar year. Do not treat modern employee tax rules as historical rules.
4. Compute notional tax per Vhr 15. Let R and B be contribution-reduced taxable regular and bonus earnings, D earning days and Y calendar days (365/366). For years outside 2010–12, annualised tax basis is R/D*Y+B; in 2010–12 annualise the combined income and apply applicable tax-base supplement. Apply brackets and prescribed deductions/credits only. Actual tax = annual notional tax * D/Y. Subtract from actual contribution-reduced earnings; add correctly netted tax-exempt component without double counting. Exact contribution allocation between regular/bonus/exempt and supplement/rounding order requires fixture verification. D=0 with earnings is an explicit unsupported case until bonus-only handling verified.
5. Multiply each annual net by year-specific valorisation factor. For 2026 awards, 2025 and 2026 factor 1; earlier years use 2026 table. Unknown years are errors, not factor 1.
6. Sum valorised earnings and eligible days. Daily average = total / days; monthly = daily * 365 / 12 (always 365 here, unlike tax annualisation). Preserve precision until verified rounding boundaries.
7. Degress monthly M: min(M,372000) + 0.9*min(max(M-372000,0),49000) + 0.8*max(M-421000,0).
8. Multiply by annex 2 percentage (15–25: +2 points/year from 43%; 26–36: +1; 37–40: +1.5; 41–50: +2; cap 100%). Apply statutory floor for qualifying full pension; if basis below minimum use basis itself. Apply cap before delayed-retirement increase. Verify statutory order against examples and edge cases.
9. Add 0.5% of base per complete 30 eligible delay days if at least 20 years. Return breakdown. Final rounding upward to a multiple of 5 HUF is required by Act IV of 2008 §1. Intermediate rounding conventions still require independent verification. Do not publish estimates until release gates are met.

## Historical tax credits (Vhr 15(4–5))

Annual tax-base reductions: 1988–90 12000 HUF; 1994 10%. Tax credits: 1991 3000; 1993 2400; 1995 25% of health and pension contribution; 1997 20% of earnings capped at 43200; 1998 20% capped 50400 plus 25% pension contributions including applicable fund fees; 1999–2001 10% capped 36000 plus same pension credit; 2002 18% capped 60000 plus same pension credit; 2003 18% capped 108000 plus same pension credit; 2004–07 18% capped 108000; 2008–09 18% capped 136080; 2010 17% capped 181200; 2011 16% capped 145200 (last two use statutory supplemented basis). No other personal allowances. Verify annualisation of contribution-linked credits and nonnegative tax boundaries.

## Precision and trace

Use exact decimal/rational arithmetic or explicitly justified integer rounding, not implicit floating-point rounding in full engine. Every row trace: raw inputs, cap, contributions, annualised tax base, tax brackets/credits, prorated tax, net, factor, valorised net, days. Final trace: coverage and supplementation, totals, averages, degression bands, service multiplier, minimum, increase and rounding. Phase 3 implements the complete documented ordinary paths with exact rational arithmetic at the selected rounding boundaries; see PENSION-ENGINE.md for limitations.

## Phase 2 implementation

See [NET-EARNINGS.md](NET-EARNINGS.md) for the ordinary employee implementation, verified annual checkpoints, provisional rounding and unresolved cases. The overall algorithm above remains a draft; this implementation is not a complete pension estimator.

## Phase 3 implementation

See [PENSION-ENGINE.md](PENSION-ENGINE.md) for the actual API, verified examples, explicit unsupported cases and remaining release gates. This supersedes the phase 2 status for coverage, final stages and arithmetic.
