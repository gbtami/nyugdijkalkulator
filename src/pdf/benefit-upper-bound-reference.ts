import {
    benefitUpperBounds,
    inverseValorisedThreshold,
    inverseDailyGrossThreshold,
    inverseRemainingDailyGrossThreshold,
    inverse1997TaxableGrossThreshold,
    type BenefitUpperBoundYear,
} from '../benefit-upper-bound.js';
import type { calculatePension } from '../pension.js';
import type { historicalGyesReferences } from './historical-gyes-reference.js';
import type { IsolatedBenefitKind } from '../benefit-netting.js';
import type { BaselineYear } from './simplified-estimate.js';

type BenefitFamily = 'childcare' | 'unemployment';
function family(kind: IsolatedBenefitKind): BenefitFamily {
    return kind === 'gyes' || kind === 'gyet' || kind === 'gyed' ? 'childcare' : 'unemployment';
}
function yearFamily(entry: BaselineYear): BenefitFamily | undefined {
    if (entry.status === 'mixed-1998-scenario') return 'childcare';
    if (
        entry.status !== 'benefit-baseline' &&
        entry.status !== 'mixed-benefit-baseline' &&
        entry.status !== 'historical-unemployment-scenario'
    )
        return;
    const families = new Set((entry.trace.kinds ?? [entry.trace.kind]).map(family));
    return families.size === 1 ? [...families][0] : undefined;
}

/** Diagnostic on the existing conditional ordinary comparison only. No new
 * PDF classifications, no inferred amounts, no change to monthly results. */
export function benefitUpperBoundReference(
    years: readonly BaselineYear[],
    base: ReturnType<typeof calculatePension>,
    gyes: ReturnType<typeof historicalGyesReferences> = [],
) {
    // The EFO/benefit divisor itself is unresolved. Do not present a partial
    // upper bound as if it covered every affected benefit year.
    if (years.some((y) => y.status === 'taxable-unemployment-efo-scenario')) return null;
    const inputs: BenefitUpperBoundYear[] = years.flatMap((entry) => {
        const { year } = entry;
        if (entry.status === 'mixed-1998-scenario') {
            const t = entry.trace;
            return [
                {
                    year,
                    additionalDays: t.benefitDays,
                    grossUpper: t.excludedByCeiling ? null : t.salary + t.mandateBase + t.benefitBase,
                },
            ];
        }
        if (
            entry.status !== 'benefit-baseline' &&
            entry.status !== 'mixed-benefit-baseline' &&
            entry.status !== 'historical-unemployment-scenario'
        )
            return [];
        const t = entry.trace;
        return [
            {
                year,
                additionalDays: t.days,
                grossUpper:
                    (entry.status === 'historical-unemployment-scenario' && entry.continuationHypothesis) ||
                    t.reportedBaseIncomplete ||
                    !t.gross
                        ? null
                        : t.gross + (t.wage?.regular ?? 0) + (t.wage?.bonus ?? 0) + (t.wage?.exempt ?? 0),
            },
        ];
    });
    if (!inputs.length) return null;
    let grossOnly: ReturnType<typeof benefitUpperBounds>;
    try {
        grossOnly = benefitUpperBounds(base, inputs);
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return null;
    }
    // Reuse only the contribution stage of the existing narrow GYES reference.
    // Do not assume its provisional tax-credit treatment is correct. The wage
    // component must match the excluded calculation and all days/gross reconcile.
    const tightened = inputs.map((row) => {
        const ref = gyes.find((r) => r.year === row.year);
        const excluded = base.annual.find((a) => a.year === row.year);
        if (
            !ref ||
            row.grossUpper === null ||
            ref.included.eligibleGross !== row.grossUpper ||
            ref.included.days !== row.additionalDays + (excluded?.days ?? 0) ||
            (ref.excluded?.days ?? 0) !== (excluded?.days ?? 0) ||
            (ref.excluded?.net ?? 0) !== (excluded?.net ?? 0) ||
            (ref.excluded?.valorised ?? 0) !== (excluded?.valorised ?? 0) ||
            ref.included.afterContributions >= row.grossUpper
        )
            return row;
        return { ...row, afterContributionsUpper: ref.included.afterContributions };
    });
    let contributionOnly: ReturnType<typeof benefitUpperBounds> | null = null;
    if (tightened.some((row) => row.afterContributionsUpper !== undefined)) {
        try {
            contributionOnly = benefitUpperBounds(base, tightened);
        } catch (error) {
            if (!(error instanceof RangeError)) throw error;
        }
    }
    // Research partitions only: never choose a family, discard a year, or
    // split annual netting across benefit categories. Withhold the entire
    // partition if any affected year cannot be assigned unambiguously.
    const families = new Map<number, BenefitFamily>();
    for (const entry of years) {
        const f = yearFamily(entry);
        if (f) families.set(entry.year, f);
    }
    const familyScenarios =
        inputs.every((row) => families.has(row.year)) && new Set(inputs.map((row) => families.get(row.year))).size > 1
            ? (['unemployment', 'childcare'] as const).map((f) => {
                  const rows = inputs.filter((row) => families.get(row.year) === f);
                  const gross = benefitUpperBounds(base, rows);
                  const tightRows = tightened.filter((row) => families.get(row.year) === f);
                  const contribution =
                      contributionOnly && tightRows.some((row) => row.afterContributionsUpper !== undefined)
                          ? benefitUpperBounds(base, tightRows)
                          : null;
                  function singleMissingGross(b: typeof gross) {
                      const u = b.unresolved;
                      if (!u || u.years.length !== 1 || u.maxCombinedIncludedValorised === null) return null;
                      const year = u.years[0]!,
                          grossThreshold = inverseValorisedThreshold(year, u.maxCombinedIncludedValorised);
                      // Only a missing, isolated full-year GYED trace qualifies for this
                      // explicitly hypothetical tax threshold. Never infer taxable status
                      // or a benefit ceiling from its registry label.
                      const entry = years.find((y) => y.year === year);
                      // Only isolated, partially documented years have an attributable
                      // known base. No deductions from recorded contributions, no inferred
                      // payment days, and no use of headroom from another family.
                      const coverage =
                          entry?.status === 'benefit-baseline' &&
                          !entry.trace.wage &&
                          !base.annual.some((a) => a.year === year)
                              ? entry.trace.financialCoverage
                              : undefined;
                      const knownGross = entry?.status === 'benefit-baseline' ? entry.trace.gross : 0;
                      const missingDays = coverage ? u.additionalDays - coverage.baseDays : 0;
                      const remaining =
                          coverage && coverage.baseDays > 0 && missingDays > 0 && knownGross > 0
                              ? {
                                    knownGross,
                                    missingDays,
                                    grossThreshold: grossThreshold >= knownGross ? grossThreshold - knownGross : null,
                                    dailyGrossThreshold:
                                        grossThreshold >= knownGross
                                            ? Math.floor((grossThreshold - knownGross) / missingDays)
                                            : null,
                                }
                              : null;
                      const taxable1997GrossThreshold =
                          year === 1997 &&
                          u.additionalDays === 365 &&
                          entry?.status === 'benefit-baseline' &&
                          entry.trace.kind === 'gyed' &&
                          (entry.trace.kinds ?? [entry.trace.kind]).every((k) => k === 'gyed') &&
                          !entry.trace.wage &&
                          !base.annual.some((a) => a.year === year)
                              ? inverse1997TaxableGrossThreshold(grossThreshold)
                              : null;
                      if (taxable1997GrossThreshold === null) return { year, grossThreshold, remaining };
                      // Sufficient daily ceilings only if the entire gross consists of
                      // 365 daily payments. Round a hypothetical 75% benefit UP to HUF.
                      const taxable1997DailyGrossThreshold = Math.floor(taxable1997GrossThreshold / 365);
                      const taxable1997DailyBaseThreshold = Math.floor((taxable1997DailyGrossThreshold * 4) / 3);
                      // The inverse tax bound is for the entire year, not just the missing
                      // payments. Only then subtract the documented gross; applying annual
                      // tax/credit to the two parts independently would double count credit.
                      const taxable1997Remaining = remaining
                          ? {
                                knownGross,
                                missingDays,
                                grossThreshold:
                                    taxable1997GrossThreshold >= knownGross
                                        ? taxable1997GrossThreshold - knownGross
                                        : null,
                                dailyGrossThreshold:
                                    taxable1997GrossThreshold >= knownGross
                                        ? Math.floor((taxable1997GrossThreshold - knownGross) / missingDays)
                                        : null,
                            }
                          : null;
                      return {
                          year,
                          grossThreshold,
                          remaining,
                          taxable1997GrossThreshold,
                          taxable1997DailyGrossThreshold,
                          taxable1997DailyBaseThreshold,
                          taxable1997Remaining,
                      };
                  }
                  return {
                      family: f,
                      years: rows.map((r) => r.year),
                      gross,
                      contribution,
                      grossSingleMissing: singleMissingGross(gross),
                      contributionSingleMissing: contribution ? singleMissingGross(contribution) : null,
                  };
              })
            : [];
    // A common daily gross ceiling is a sufficient hypothetical condition,
    // not a legal award reconstruction. Restrict it to entirely missing,
    // isolated early unemployment years with no excluded annual income.
    const unemployment = inputs.filter((row) => families.get(row.year) === 'unemployment');
    const isolated =
        inputs.every((row) => families.has(row.year)) &&
        unemployment.length > 0 &&
        unemployment.every((row) => {
            const entry = years.find((y) => y.year === row.year);
            return (
                row.year >= 1990 &&
                row.year <= 1992 &&
                row.grossUpper === null &&
                entry?.status === 'benefit-baseline' &&
                !entry.trace.wage &&
                !entry.trace.gross &&
                !base.annual.some((a) => a.year === row.year)
            );
        });
    let earlyUnemploymentDailyThreshold: null | { years: number[]; dailyGrossThreshold: number } = null;
    if (isolated) {
        const u = benefitUpperBounds(base, unemployment).unresolved;
        if (u && u.maxCombinedIncludedValorised !== null)
            earlyUnemploymentDailyThreshold = {
                years: u.years,
                dailyGrossThreshold: inverseDailyGrossThreshold(unemployment, u.maxCombinedIncludedValorised),
            };
    }
    // Only matched historical traces provide coverage evidence. A reported
    // base is an observed amount, not necessarily the complete gross payment.
    const financialCoverage = grossOnly.annual.flatMap((row) => {
        const entry = years.find((y) => y.year === row.year);
        if (
            entry?.status !== 'benefit-baseline' ||
            !entry.trace.financialCoverage ||
            entry.trace.wage ||
            base.annual.some((a) => a.year === row.year)
        )
            return [];
        const t = entry.trace,
            c = t.financialCoverage!;
        const missingDays = t.days - c.baseDays;
        const remainingGrossThreshold = row.grossThreshold >= t.gross ? row.grossThreshold - t.gross : null;
        return [
            {
                year: row.year,
                days: t.days,
                ...c,
                knownGross: t.gross,
                missingDays,
                remainingGrossThreshold,
                remainingDailyGrossThreshold:
                    missingDays > 0 && remainingGrossThreshold !== null
                        ? Math.floor(remainingGrossThreshold / missingDays)
                        : null,
            },
        ];
    });
    // Each whole-year alternative must fit its OWN budget to prove that every
    // union of these complete annual alternatives is non-improving. A family
    // aggregate can hide an individually inconclusive year. This is not a
    // claim that the law permits arbitrary annual subsets or intra-year splits.
    const wholeYearSubsetStatus = grossOnly.annual.every((row) => {
        const tight = contributionOnly?.annual.find((r) => r.year === row.year);
        return (tight?.bound ?? row.bound)?.status === 'cannot-improve';
    })
        ? ('cannot-improve' as const)
        : ('inconclusive' as const);
    const independentUnemploymentThresholds = financialCoverage.flatMap((c) => {
        const entry = years.find((y) => y.year === c.year);
        if (
            c.year < 1990 ||
            c.year > 1992 ||
            families.get(c.year) !== 'unemployment' ||
            grossOnly.annual.find((r) => r.year === c.year)?.grossUpper !== null ||
            c.missingDays <= 0 ||
            !Number.isSafeInteger(c.knownGross) ||
            c.knownGross < 0 ||
            c.knownGross > 1e12
        )
            return [];
        const budget = Number((BigInt(base.total) * BigInt(c.days)) / BigInt(base.days));
        if (!Number.isSafeInteger(budget) || budget < 0) return [];
        const taxable1991 = c.year === 1991 && c.knownGross > 0 && c.baseDays > 0;
        const taxable1992 =
            c.year === 1992 &&
            entry?.status === 'benefit-baseline' &&
            entry.trace.kind === 'unemploymentAllowance' &&
            (entry.trace.kinds ?? [entry.trace.kind]).every((k) => k === 'unemploymentAllowance');
        const taxableDailyThreshold =
            taxable1991 || taxable1992
                ? inverseRemainingDailyGrossThreshold(
                      [c],
                      budget,
                      taxable1991 ? c.days : undefined,
                      taxable1992 ? c.days : undefined,
                  )
                : undefined;
        return [
            {
                year: c.year,
                missingDays: c.missingDays,
                grossDailyThreshold: c.remainingDailyGrossThreshold,
                taxableDailyThreshold,
            },
        ];
    });
    // Use only unresolved unemployment years' budget after any complete years
    // have been accounted for. Do not borrow childcare headroom or treat a
    // partially reported year as fully bounded.
    let earlyUnemploymentTaxThreshold: null | {
        years: number[];
        missingDays: number;
        dailyGrossThreshold: number | null;
    } = null;
    let earlyUnemploymentTax1992Threshold: null | {
        years: number[];
        missingDays: number;
        dailyGrossThreshold: number | null;
    } = null;
    let earlyUnemploymentRemainingThreshold: null | {
        years: number[];
        missingDays: number;
        dailyGrossThreshold: number | null;
    } = null;
    if (
        inputs.every((row) => families.has(row.year)) &&
        unemployment.length &&
        unemployment.every(
            (row) => row.year >= 1990 && row.year <= 1992 && financialCoverage.some((c) => c.year === row.year),
        )
    ) {
        const u = benefitUpperBounds(base, unemployment).unresolved;
        if (u && u.maxCombinedIncludedValorised !== null) {
            const rows = financialCoverage.filter((c) => u.years.includes(c.year));
            if (rows.every((c) => c.missingDays > 0) && rows.some((c) => c.knownGross > 0))
                earlyUnemploymentRemainingThreshold = {
                    years: u.years,
                    missingDays: rows.reduce((n, c) => n + c.missingDays, 0),
                    dailyGrossThreshold: inverseRemainingDailyGrossThreshold(rows, u.maxCombinedIncludedValorised),
                };
            const taxYear = rows.find((c) => c.year === 1991);
            if (
                earlyUnemploymentRemainingThreshold &&
                taxYear &&
                taxYear.knownGross > 0 &&
                taxYear.knownGross <= 1e12 &&
                taxYear.baseDays > 0
            ) {
                earlyUnemploymentTaxThreshold = {
                    ...earlyUnemploymentRemainingThreshold,
                    dailyGrossThreshold: inverseRemainingDailyGrossThreshold(
                        rows,
                        u.maxCombinedIncludedValorised,
                        taxYear.days,
                    ),
                };
            }
            const tax1992 = rows.find((c) => c.year === 1992);
            const entry1992 = years.find((y) => y.year === 1992);
            // Only the explicit ordinary allowance label; no generic legacy aid
            // or training-category inference. The 1991 sensitivity is still optional.
            if (
                earlyUnemploymentRemainingThreshold &&
                tax1992 &&
                tax1992.knownGross <= 1e12 &&
                entry1992?.status === 'benefit-baseline' &&
                entry1992.trace.kind === 'unemploymentAllowance' &&
                (entry1992.trace.kinds ?? [entry1992.trace.kind]).every((k) => k === 'unemploymentAllowance')
            ) {
                earlyUnemploymentTax1992Threshold = {
                    ...earlyUnemploymentRemainingThreshold,
                    dailyGrossThreshold: inverseRemainingDailyGrossThreshold(
                        rows,
                        u.maxCombinedIncludedValorised,
                        earlyUnemploymentTaxThreshold ? taxYear!.days : undefined,
                        tax1992.days,
                    ),
                };
            }
        }
    }
    return {
        ...grossOnly,
        contributionOnly,
        familyScenarios,
        earlyUnemploymentDailyThreshold,
        financialCoverage,
        earlyUnemploymentRemainingThreshold,
        earlyUnemploymentTaxThreshold,
        earlyUnemploymentTax1992Threshold,
        wholeYearSubsetStatus,
        independentUnemploymentThresholds,
    };
}
