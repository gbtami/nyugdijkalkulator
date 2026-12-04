import type { RegistryReview } from './annual-review.js';
import type { EarningsRow, InsuranceRow, SourceRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import {
    calendarCoverage,
    emptyOrZero,
    inclusiveSpan,
    nonnegativeMoney,
    positiveMoney,
    validDay,
    withinCalendarYear,
} from './preparation-evidence.js';
import {
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    accountMonetaryCells,
    type MonetaryDecision,
} from './preparation-contracts.js';
import { ordinaryDailyCeiling, ordinaryGrossAccounting } from './ordinary-money.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';

const special = (r: SourceRow) =>
    !!(
        r.sicknessBenefit ||
        r.accidentSicknessBenefit ||
        r.childCareSicknessBenefit ||
        r.passiveSicknessBenefit ||
        r.unpaidLeave ||
        r.ekhoEvidence ||
        r.kataEvidence ||
        r.agriculturalProducerEvidence ||
        r.agriculturalCooperativeEvidence ||
        r.cooperativeEvidence ||
        r.cooperativeSubtype ||
        r.casualEmploymentEvidence ||
        r.paidSickLeaveEvidence
    );
const unemployment = (r: SourceRow) =>
    r.category === 'conditional-benefit' &&
    (r.benefitKind === 'unemploymentAllowance' ||
        r.benefitKind === 'historicalUnemploymentBenefit' ||
        r.benefitKind === 'unemploymentAllowanceOrEarningsReplacement');
// Both alternatives named in the exact combined label are covered by Tny 22(2)(a).
// This is an exclusion classification only, not a payment or deduction inference.
export const explicitHistoricalUnemployment = (r: SourceRow) =>
    r.benefitKind === 'unemploymentAllowance' || r.benefitKind === 'unemploymentAllowanceOrEarningsReplacement';
const validInterval = (r: SourceRow) => validDay(r.start) && validDay(r.end) && r.start <= r.end;
const moneyValid = (r: EarningsRow) => monetaryFields.every((f) => r[f] === null || nonnegativeMoney(r[f]));

/** Conditional salary-shaped JENYI accounting, after matched employee
 * ownership has been established. ORD-17 is a primary-wage hypothesis, not
 * proof of the reporting category, actual deductions or occupation status. */
export function historicalJenyiWageAccounting(year: number, wage: EarningsRow) {
    if (
        !Number.isInteger(year) ||
        year < 1994 ||
        year > 1996 ||
        wage.category !== 'mixed-insured' ||
        !withinCalendarYear(wage, year) ||
        special(wage) ||
        wage.benefitKind ||
        !moneyValid(wage) ||
        !positiveMoney(wage.regular) ||
        ![wage.contributionBase, wage.profitShare, wage.exemptRegular, wage.exemptBonus, wage.unpaidDays].every(
            emptyOrZero,
        )
    )
        return;
    const decisions: MonetaryDecision[] = monetaryFields.map((field) => ({
        source: { table: 'earnings', page: wage.page, serial: wage.serial, field },
        role:
            wage[field] === null
                ? 'absent'
                : wage[field] === 0
                  ? 'zero'
                  : field === 'regular'
                    ? 'regular'
                    : field === 'bonus'
                      ? 'bonus'
                      : 'corroborating',
        reason:
            field === 'paidPensionContribution'
                ? 'Reported contribution only; no deduction inferred'
                : 'Conditional salary-shaped primary JENYI wage accounting',
    }));
    const ledger = accountMonetaryCells([wage], decisions);
    if (ledger.status !== 'complete') return;
    const ceiling = ordinaryDailyCeiling(year, inclusiveSpan(wage), 0, ledger.totals.regular + ledger.totals.bonus);
    if (ceiling) return { ledger, ceiling };
}

/** Shared evidence screen, not an eligibility decision. Its successful result
 * retains the local sources for exclusion accounting. Only the diagnostic
 * projection below may be returned by a probe. */
export function historicalBenefitEvidence(review: RegistryReview, year: number) {
    // Research window: pre-1998 daily-cap years, not a legal effective interval.
    if (year < 1994 || year > 1997 || review.layoutIssues.length) return;
    const entry = review.years.find((e) => e.year === year);
    if (!entry) return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    if (
        !insurance.some(unemployment) ||
        !earnings.some((r) => r.category === 'employee' || r.category === 'mixed-insured')
    )
        return;
    if (
        !review.coverage ||
        !disjointYearServiceAvailable(review, year) ||
        review.coverage.start > `${year}-01-01` ||
        review.coverage.end < `${year}-12-31` ||
        review.start <= `${year}-12-31` ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        !preparationScopeValid(review, {
            year,
            rule: 'historical-benefit-diagnostic',
            sources: annualSourceRefs(review, year),
        })
    )
        return { status: 'review-unresolved' };
    if (
        insurance.some(
            (r) =>
                !validInterval(r) ||
                r.recognisedDays !== inclusiveSpan(r) ||
                special(r) ||
                (r.tenHourWorkdays != null && r.tenHourWorkdays !== 0),
        ) ||
        earnings.some((r) => !withinCalendarYear(r, year) || special(r) || !moneyValid(r))
    )
        return { status: 'source-unresolved' };
    if (
        insurance.some((r) => !unemployment(r) && (r.category !== 'employee' || r.benefitKind)) ||
        earnings.some((r) => !['employee', 'mixed-insured', 'conditional-benefit'].includes(r.category ?? ''))
    )
        return { status: 'category-unresolved' };
    const from = `${year}-01-01`,
        to = `${year}-12-31`;
    const clipped = insurance.map((r) => ({
        ...r,
        start: r.start < from ? from : r.start,
        end: r.end > to ? to : r.end,
    }));
    const geometry = calendarCoverage(year, clipped, earnings);
    if (
        !geometry ||
        geometry.overlappingInsuranceDays ||
        geometry.overlappingEarningsDays ||
        geometry.uncoveredEarningsDays
    )
        return { status: 'interval-unresolved' };
    const owner = (e: EarningsRow) => clipped.filter((i) => i.start <= e.start && i.end >= e.end);
    const benefits = earnings.filter((r) => r.category === 'conditional-benefit');
    const wages = earnings.filter((r) => r.category !== 'conditional-benefit');
    const matches = (i: InsuranceRow, rows: EarningsRow[]) =>
        rows.filter((r) => owner(r).length === 1 && owner(r)[0] === i);
    const wageChecks = clipped
        .filter((i) => i.category === 'employee')
        .map((i) => {
            const rows = matches(i, wages);
            if (rows.length !== 1 || rows[0]!.start !== i.start || rows[0]!.end !== i.end)
                return { status: 'coverage-unresolved' };
            const w = rows[0]!;
            if (w.category === 'mixed-insured') return { status: 'legacy-mapping-required' };
            if (w.benefitKind || !emptyOrZero(w.unpaidDays)) return { status: 'fields-unresolved' };
            const ledger = ordinaryGrossAccounting(year, w, []);
            if (!ledger) return { status: 'fields-unresolved' };
            const gross = ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt;
            return {
                status: 'compared',
                withinDailyAggregate: ordinaryDailyCeiling(year, inclusiveSpan(i), 0, gross)?.withinCeiling ?? null,
            };
        });
    const benefitChecks = clipped.filter(unemployment).map((i) => {
        const rows = matches(i, benefits);
        const fieldsValid = rows.every((r) =>
            [r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].every(emptyOrZero),
        );
        const label =
            rows.length === 0
                ? 'absent'
                : rows.some(
                        (r) =>
                            r.benefitKind !== undefined &&
                            !explicitHistoricalUnemployment(r) &&
                            r.benefitKind !== 'historicalUnemploymentBenefit',
                    )
                  ? 'conflicting'
                  : rows.some((r) => !r.benefitKind)
                    ? 'unidentified'
                    : rows.some((r) => r.benefitKind === 'historicalUnemploymentBenefit')
                      ? 'broad'
                      : rows.some((r) => r.benefitKind === 'unemploymentAllowanceOrEarningsReplacement')
                        ? 'explicit-allowance-or-replacement'
                        : 'explicit-allowance';
        const financialCoverage =
            rows.length === 0
                ? 'absent'
                : rows.reduce((n, r) => n + inclusiveSpan(r), 0) === inclusiveSpan(i)
                  ? 'complete'
                  : 'partial';
        return {
            insuranceLabel:
                i.benefitKind === 'unemploymentAllowance'
                    ? 'explicit-allowance'
                    : i.benefitKind === 'unemploymentAllowanceOrEarningsReplacement'
                      ? 'explicit-allowance-or-replacement'
                      : 'broad',
            earningsLabel: label,
            financialCoverage,
            baseOnlyFields: fieldsValid,
            positiveBase: rows.length > 0 && rows.every((r) => positiveMoney(r.contributionBase)),
        };
    });
    const allRowsOwned = earnings.every((r) => {
        const matches = owner(r);
        return (
            matches.length === 1 &&
            (r.category === 'conditional-benefit' ? unemployment(matches[0]!) : matches[0]!.category === 'employee')
        );
    });
    return {
        status: 'compared',
        allRowsOwned,
        wageChecks,
        benefitChecks,
        sources: { insurance, earnings, clipped, wages, benefits },
        geometry,
    } as const;
}

/** Research evidence only. A shared, fully recognised insurance record and
 * explicit payment label in the following year are corroboration, not proof
 * that a broad earlier payment has the same statutory subtype. Compare the
 * whole original interval, not its clipped annual portion. Six calendar months
 * never exceed 184 days; exceeding this is a screening observation, not a
 * finding of the actual payment duration or an exhaustive benefit classification. */
export function historicalUnemploymentContinuationEvidence(review: RegistryReview, year: number) {
    const current = historicalBenefitEvidence(review, year);
    if (year < 1994 || year > 1996 || !current || !('sources' in current) || !current.sources || !current.allRowsOwned)
        return [];
    const following = historicalBenefitEvidence(review, year + 1);
    return current.sources.insurance
        .filter((i) => i.benefitKind === 'historicalUnemploymentBenefit')
        .flatMap((owner) => {
            const rows = current.sources.benefits.filter((r) => r.start >= owner.start && r.end <= owner.end);
            if (!rows.some((r) => r.benefitKind === 'historicalUnemploymentBenefit')) return [];
            const fullIntervalExceedsSixMonths = inclusiveSpan(owner) > 184;
            const crossesIntoFollowingYear =
                withinCalendarYear({ start: owner.start, end: `${year}-12-31` }, year) &&
                withinCalendarYear({ start: `${year + 1}-01-01`, end: owner.end }, year + 1);
            const currentFinancialCoverage =
                rows.reduce((n, r) => n + inclusiveSpan(r), 0) ===
                inclusiveSpan({
                    start: owner.start >= `${year}-01-01` ? owner.start : `${year}-01-01`,
                    end: owner.end <= `${year}-12-31` ? owner.end : `${year}-12-31`,
                });
            const baseOnly = (r: EarningsRow) =>
                positiveMoney(r.contributionBase) &&
                [r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].every(emptyOrZero);
            const currentCompatible =
                currentFinancialCoverage &&
                rows.every(
                    (r) =>
                        baseOnly(r) &&
                        (explicitHistoricalUnemployment(r) || r.benefitKind === 'historicalUnemploymentBenefit'),
                );
            const sameInsuranceRecord = !!(
                crossesIntoFollowingYear &&
                following &&
                'sources' in following &&
                following.sources &&
                following.allRowsOwned &&
                following.sources.insurance.includes(owner)
            );
            const followingRows =
                sameInsuranceRecord && following && 'sources' in following && following.sources
                    ? following.sources.benefits.filter((r) => r.start >= owner.start && r.end <= owner.end)
                    : [];
            const followingExplicitCoverage =
                sameInsuranceRecord &&
                followingRows.length > 0 &&
                followingRows.every((r) => explicitHistoricalUnemployment(r) && baseOnly(r)) &&
                followingRows.reduce((n, r) => n + inclusiveSpan(r), 0) ===
                    inclusiveSpan({ start: `${year + 1}-01-01`, end: owner.end });
            const status = !crossesIntoFollowingYear
                ? 'not-cross-year'
                : !sameInsuranceRecord
                  ? 'following-owner-unresolved'
                  : !currentCompatible
                    ? 'current-payment-unresolved'
                    : !followingExplicitCoverage
                      ? 'following-payment-unresolved'
                      : 'corroborated-continuation';
            return [
                {
                    owner,
                    rows,
                    followingRows,
                    status,
                    fullIntervalExceedsSixMonths,
                    crossesIntoFollowingYear,
                    sameInsuranceRecord,
                    currentFinancialCoverage,
                    followingExplicitCoverage,
                },
            ];
        });
}

/** Diagnostic only; never export the local evidence or source references. */
export function historicalBenefitResidualChecks(review: RegistryReview, year: number) {
    const evidence = historicalBenefitEvidence(review, year);
    if (!evidence) return;
    if (!('sources' in evidence) || !evidence.sources) return { status: evidence.status };
    const { status, allRowsOwned, wageChecks, benefitChecks } = evidence;
    const jenyiWages = evidence.sources.wages.filter((w) => w.category === 'mixed-insured');
    // Distinguish the existing unresolved legal mapping from an arithmetic
    // salary-shape/ceiling screen. Do not expose source records or amounts.
    const jenyiWageChecks = jenyiWages.map((w) => {
        const matches = evidence.sources.clipped.filter((i) => i.start <= w.start && i.end >= w.end);
        if (
            matches.length !== 1 ||
            matches[0]!.category !== 'employee' ||
            matches[0]!.start !== w.start ||
            matches[0]!.end !== w.end
        )
            return { status: 'coverage-unresolved' };
        const draft = historicalJenyiWageAccounting(year, w);
        return draft
            ? { status: 'conditional-primary-wage', withinDailyAggregate: draft.ceiling.withinCeiling }
            : { status: 'fields-or-window-unresolved' };
    });
    const continuationChecks = historicalUnemploymentContinuationEvidence(review, year).map(
        ({
            status,
            fullIntervalExceedsSixMonths,
            crossesIntoFollowingYear,
            sameInsuranceRecord,
            currentFinancialCoverage,
            followingExplicitCoverage,
        }) => ({
            status,
            fullIntervalExceedsSixMonths,
            crossesIntoFollowingYear,
            sameInsuranceRecord,
            currentFinancialCoverage,
            followingExplicitCoverage,
        }),
    );
    return {
        status,
        allRowsOwned,
        wageChecks,
        benefitChecks,
        ...(jenyiWages.length ? { jenyiWageChecks } : {}),
        ...(continuationChecks.length ? { continuationChecks } : {}),
    };
}
