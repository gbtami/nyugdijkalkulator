import { followingYearOtherWorkNettingReferences } from './other-work-payment-year-reference.js';
import { dailyCeiling } from '../historical.js';
import { roundProduct } from '../rounding.js';
import type { RegistryReview } from './annual-review.js';
import { hasStandardOtherWorkContribution } from './other-work-composition.js';
import { ordinaryAbsenceRows } from './ordinary-absence.js';
import { ordinaryDailyCeiling } from './ordinary-money.js';
import { distinctOverlappingWages } from './overlapping-wage-composition.js';
import { positiveMoney, withinCalendarYear } from './preparation-evidence.js';
import type { EarningsRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import { conservativePaidEnvelopeDays } from './special-absence-envelope.js';

// Diagnostic comparisons against the already documented Phase 289 reference
// components. They do not establish membership, actual liability dates,
// settlement, field semantics or a permissible alternative netting rate.
function contributionReferences(r: EarningsRow) {
    const interval = withinCalendarYear(r, 2010)
        ? r.end < '2010-11-01'
            ? 'before-november'
            : r.start >= '2010-11-01'
              ? 'november-onward'
              : 'crosses-november'
        : 'unverified';
    if (!positiveMoney(r.contributionBase) || !positiveMoney(r.paidPensionContribution))
        return { interval, status: 'missing-or-invalid-positive-fields' };
    const base = r.contributionBase,
        paid = r.paidPensionContribution;
    const standard = roundProduct(base, 95, 1000),
        state = roundProduct(base, 15, 1000),
        fee = roundProduct(base, 80, 1000);
    // The documented following-year reference is an arithmetic comparison only.
    // In particular, a match cannot establish a following-year liability date.
    const followingYearStandard = roundProduct(base, 100, 1000);
    return {
        interval,
        status: 'compared',
        standardMatch: hasStandardOtherWorkContribution(2010, r),
        relativeToStandard: paid === standard ? 'equal' : paid < standard ? 'below' : 'above',
        oneForintFromStandard: Math.abs(paid - standard) === 1,
        historicalStateComponentMatch: paid === state,
        historicalFundFeeMatch: paid === fee,
        separatelyRoundedComponentsMatch: paid === state + fee,
        followingYearStandardMatch: paid === followingYearStandard,
        relativeToFollowingYearStandard:
            paid === followingYearStandard ? 'equal' : paid < followingYearStandard ? 'below' : 'above',
    };
}

/** Opt-in residual diagnostic only. Inspect the ordinary wage/absence
 * subcomponent independently of broad payment classification. No altered
 * source data, proposal selection, acceptance or pension calculation. */
export function otherWork2010ResidualChecks(review: RegistryReview, year: number) {
    if (year !== 2010 || review.layoutIssues.length) return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const broad = earnings.filter((r) => r.category === 'other-work');
    if (!broad.length) return;
    const references = broad.map(contributionReferences);
    const entry = review.years.find((e) => e.year === year);
    const timing =
        entry && references.some((r) => r.followingYearStandardMatch && !r.standardMatch)
            ? {
                  followingYearPaymentResearchAvailable: !!followingYearOtherWorkNettingReferences(review, entry),
                  paymentDate: 'not-established',
                  incomeYear: 'not-established',
                  ceilingAttribution: 'not-established',
              }
            : undefined;
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings);
    const wages = earnings.filter((r) => r.category === 'employee');
    // Restrict the independent screens to one ordinary owner and a complete
    // partition of the source records into the three supported row shapes.
    const owner = insurance[0];
    if (
        !owner ||
        insurance.length !== 1 ||
        owner.category !== 'employee' ||
        wages.length < 2 ||
        unidentified.length ||
        wages.length + absences.length + broad.length !== earnings.length ||
        !review.coverage ||
        [...insurance, ...earnings].some(
            (r) =>
                !withinCalendarYear(r, year) ||
                r.start < review.coverage!.start ||
                r.end > review.coverage!.end ||
                r.end >= review.start,
        )
    )
        return { references, wageAbsenceGroup: 'not-applicable', ...timing };
    const group = distinctOverlappingWages(year, insurance, wages, absences, true);
    if (!group) return { references, wageAbsenceGroup: 'unresolved', ...timing };
    const component = group.components.get(owner)!;
    const limit = dailyCeiling(year);
    const bases = broad.map((r) => r.contributionBase);
    const reducedWindowWithinLimit = broad.map((r) => {
        if (limit === null || r.start < owner.start || r.end > owner.end || !positiveMoney(r.contributionBase))
            return null;
        return r.contributionBase <= limit * conservativePaidEnvelopeDays(r, absences, group.unexplainedExcludedDays);
    });
    const gross = bases.every(positiveMoney)
        ? component.row.regular +
          component.row.bonus +
          group.extraRegular +
          group.extraBonus +
          bases.reduce((n, b) => n + b, 0)
        : null;
    return {
        references,
        wageAbsenceGroup: 'available',
        unexplainedRecognitionDeficit: group.unexplainedExcludedDays > 0,
        reducedWindowWithinLimit,
        annualAggregateWithinLimit:
            gross === null
                ? null
                : (ordinaryDailyCeiling(
                      year,
                      component.trace.calendarDays,
                      component.trace.calendarDays - component.row.days,
                      gross,
                  )?.withinCeiling ?? null),
        ...timing,
    };
}
