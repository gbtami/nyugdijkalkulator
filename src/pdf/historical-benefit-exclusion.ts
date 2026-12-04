import type { AnnualReview, RegistryReview, ReviewCode } from './annual-review.js';
import type { PensionRow } from '../pension.js';
import type { BenefitBaselineTrace } from './benefit-baseline.js';
import {
    historicalBenefitEvidence,
    explicitHistoricalUnemployment,
    historicalJenyiWageAccounting,
    historicalUnemploymentContinuationEvidence,
} from './historical-benefit-probe.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type AssumptionScope,
    type MonetaryDecision,
} from './preparation-contracts.js';
import { ordinaryDailyCeiling, ordinaryGrossAccounting } from './ordinary-money.js';
import { inclusiveSpan } from './preparation-evidence.js';

const allowed: readonly ReviewCode[] = [
    'conditional-benefit',
    'contribution-base',
    'missing-regular',
    'missing-earnings',
];

/** Conditional candidate for the exclusion branch of Tny 22(2)(a),(h).
 * Conditional proposal only: selection and confirmation issuance belong to
 * the engine and its consumers, not this accounting component.
 * Require an explicit eligible allowance or combined allowance/replacement label on every benefit earnings row; the
 * broad historical service label alone cannot classify an unknown payment.
 * The research window and complete-year constraint are implementation limits. */
export function historicalBenefitExclusionDraft(review: RegistryReview, entry: AnnualReview) {
    return historicalExclusionAccounting(review, entry, false);
}

/** Research-only extension. Neither this rule nor its distinct scope is
 * registered in the production inventory. Missing benefit amounts remain
 * unknown, and broad payment labels remain unclassified. */
export function historicalJenyiBenefitExclusionDraft(review: RegistryReview, entry: AnnualReview) {
    return historicalExclusionAccounting(review, entry, true);
}

/** Conditional developer research alternative: the shared cross-year source
 * plus explicit later payments support a continuity hypothesis, not a verified
 * subtype. Both exact scopes must be accepted; never a supported estimate. */
export function historicalJenyiContinuationExclusionDraft(review: RegistryReview, entry: AnnualReview) {
    return historicalExclusionAccounting(review, entry, true, true);
}

function historicalExclusionAccounting(
    review: RegistryReview,
    entry: AnnualReview,
    jenyiResearch: boolean,
    continuationResearch = false,
) {
    const { year, issues } = entry;
    if (jenyiResearch && (year < 1994 || year > 1996 || !issues.includes('insured-income-regime'))) return;
    if (
        !review.years.includes(entry) ||
        !issues.includes('conditional-benefit') ||
        issues.some((i) => !allowed.includes(i) && !(jenyiResearch && i === 'insured-income-regime'))
    )
        return;
    const evidence = historicalBenefitEvidence(review, year);
    const continuations = continuationResearch ? historicalUnemploymentContinuationEvidence(review, year) : [];
    // The duration screen is additional corroboration, never sufficient on its own.
    if (
        continuationResearch &&
        (!continuations.length ||
            continuations.some((c) => c.status !== 'corroborated-continuation' || !c.fullIntervalExceedsSixMonths))
    )
        return;
    const continuationRows = new Set(continuations.flatMap((c) => c.rows));
    if (
        !evidence ||
        !('sources' in evidence) ||
        !evidence.sources ||
        !evidence.allRowsOwned ||
        !evidence.wageChecks.length ||
        evidence.wageChecks.some(
            (c) =>
                !(c.status === 'compared' && c.withinDailyAggregate === true) &&
                !(jenyiResearch && c.status === 'legacy-mapping-required'),
        ) ||
        !evidence.benefitChecks.length ||
        evidence.benefitChecks.some(
            (c) =>
                !(
                    jenyiResearch &&
                    c.financialCoverage === 'absent' &&
                    ['explicit-allowance', 'explicit-allowance-or-replacement'].includes(c.insuranceLabel)
                ) &&
                ((!['explicit-allowance', 'explicit-allowance-or-replacement'].includes(c.earningsLabel) &&
                    !(continuationResearch && c.earningsLabel === 'broad')) ||
                    c.financialCoverage !== 'complete' ||
                    !c.baseOnlyFields ||
                    !c.positiveBase),
        )
    )
        return;
    const { earnings, wages, benefits, clipped } = evidence.sources;
    if (jenyiResearch && !wages.some((w) => w.category === 'mixed-insured')) return;
    const missingBenefits = clipped.filter(
        (i) => i.category === 'conditional-benefit' && !benefits.some((r) => r.start >= i.start && r.end <= i.end),
    );
    // No partial benefit gaps, unidentified owners or unmatched ordinary wages.
    if (missingBenefits.some((i) => !jenyiResearch || !explicitHistoricalUnemployment(i))) return;
    const missingBenefitDays = missingBenefits.reduce((n, r) => n + inclusiveSpan(r), 0);
    // The diagnostic's aggregate label is not sufficient if future label
    // handling changes: preserve explicit eligible benefit evidence on each payment.
    if (
        benefits.some(
            (r) =>
                !explicitHistoricalUnemployment(r) &&
                !(continuationResearch && r.benefitKind === 'historicalUnemploymentBenefit' && continuationRows.has(r)),
        )
    )
        return;
    const decisions: MonetaryDecision[] = [];
    const wageCeilings = [];
    let wageDays = 0;
    for (const wage of wages) {
        const jenyi =
            jenyiResearch && wage.category === 'mixed-insured' ? historicalJenyiWageAccounting(year, wage) : undefined;
        const ledger = jenyi?.ledger ?? ordinaryGrossAccounting(year, wage, []);
        if (!ledger) return;
        const days = inclusiveSpan(wage);
        const ceiling =
            jenyi?.ceiling ??
            ordinaryDailyCeiling(year, days, 0, ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt);
        if (!ceiling?.withinCeiling) return;
        wageCeilings.push(ceiling);
        wageDays += days;
        decisions.push(...ledger.cells);
    }
    let benefitGross = 0;
    for (const benefit of benefits) {
        benefitGross += benefit.contributionBase!;
        for (const field of monetaryFields) {
            const value = benefit[field];
            decisions.push({
                source: { table: 'earnings', page: benefit.page, serial: benefit.serial, field },
                role:
                    value === null
                        ? 'absent'
                        : value === 0
                          ? 'zero'
                          : field === 'contributionBase'
                            ? 'excluded'
                            : 'corroborating',
                reason:
                    field === 'contributionBase'
                        ? benefit.benefitKind === 'historicalUnemploymentBenefit'
                            ? 'Continuity hypothesis only; broad benefit excluded in conditional research alternative'
                            : 'Explicit unemployment benefit excluded in this alternative; included netting unresolved'
                        : field === 'paidPensionContribution'
                          ? 'Reported contribution, not an additional earning or statutory deduction'
                          : 'Blank or zero benefit field',
            });
        }
    }
    const monetary = accountMonetaryCells(earnings, decisions);
    if (
        monetary.status !== 'complete' ||
        !Number.isSafeInteger(benefitGross) ||
        benefitGross > 1e12 ||
        monetary.totals.regular + monetary.totals.bonus + monetary.totals.exempt > 1e12
    )
        return;
    const recognisedDays = clipped.reduce((n, r) => n + inclusiveSpan(r), 0);
    const benefitDays = benefits.reduce((n, r) => n + inclusiveSpan(r), 0) + missingBenefitDays;
    if (wageDays + benefitDays !== recognisedDays || evidence.geometry.uncoveredInsuranceDays !== missingBenefitDays)
        return;
    const scope: AssumptionScope = {
        year,
        rule: continuationResearch
            ? 'historical-jenyi-continuation-exclusion-draft'
            : jenyiResearch
              ? 'historical-jenyi-unemployment-exclusion-draft'
              : 'historical-disjoint-unemployment-exclusion',
        sources: annualSourceRefs(review, year),
    };
    if (!preparationScopeValid(review, scope)) return;
    const scopes = [scope];
    if (continuationResearch) {
        const followingScope: AssumptionScope = {
            year: year + 1,
            rule: 'historical-unemployment-continuation-evidence-draft',
            sources: continuations.flatMap((c) => [
                { table: 'insurance' as const, page: c.owner.page, serial: c.owner.serial },
                ...c.followingRows.map((r) => ({ table: 'earnings' as const, page: r.page, serial: r.serial })),
            ]),
        };
        if (!preparationScopeValid(review, followingScope)) return;
        scopes.push(followingScope);
    }
    const row: PensionRow = {
        year,
        regular: monetary.totals.regular,
        bonus: monetary.totals.bonus,
        exempt: monetary.totals.exempt,
        days: wageDays,
        capAlreadyApplied: true,
    };
    const kinds = [...new Set([...benefits, ...missingBenefits].map((r) => r.benefitKind!))];
    const combined = kinds.includes('unemploymentAllowanceOrEarningsReplacement');
    const trace: BenefitBaselineTrace = {
        kind: continuationResearch
            ? 'historicalUnemploymentBenefit'
            : combined
              ? 'unemploymentAllowanceOrEarningsReplacement'
              : 'unemploymentAllowance',
        year,
        gross: benefitGross,
        days: benefitDays,
        exclusionOnly: true,
        wage: row,
        ...(combined || continuationResearch ? { kinds } : {}),
        ...(missingBenefitDays ? { reportedBaseIncomplete: true as const } : {}),
    };
    return {
        row,
        trace,
        monetary,
        wageCeilings,
        recognisedDays,
        scopes,
        favourableComparison: 'deferred' as const,
        ...(continuationResearch ? { continuationHypothesis: true as const } : {}),
        ...(jenyiResearch
            ? {
                  jenyiResearch: {
                      missingBenefitDays,
                      missingBenefitIntervals: missingBenefits.map((r) => ({
                          start: r.start,
                          end: r.end,
                          days: inclusiveSpan(r),
                          reason: 'no-financial-row' as const,
                      })),
                      benefitAmountEvidence: missingBenefitDays ? ('incomplete' as const) : ('reported' as const),
                  },
              }
            : {}),
    };
}
