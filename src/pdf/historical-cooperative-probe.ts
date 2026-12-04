import type { RegistryReview } from './annual-review.js';
import { annualSourceRefs, monetaryFields, preparationScopeValid } from './preparation-contracts.js';
import {
    emptyOrZero,
    inclusiveSpan,
    nonnegativeMoney,
    positiveMoney,
    withinCalendarYear,
} from './preparation-evidence.js';
import type { SourceRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { roundProduct } from '../rounding.js';

const explicit = (r: SourceRow) => r.category === 'agricultural-cooperative';
export const conflictingHistoricalCooperativeEvidence = (r: SourceRow) =>
    r.benefitKind ||
    r.cooperativeSubtype ||
    r.cooperativeEvidence ||
    r.agriculturalProducerEvidence ||
    r.casualEmploymentEvidence ||
    r.ekhoEvidence ||
    r.kataEvidence ||
    r.sicknessBenefit ||
    r.accidentSicknessBenefit ||
    r.childCareSicknessBenefit ||
    r.passiveSicknessBenefit ||
    r.unpaidLeave ||
    r.paidSickLeaveEvidence;

/** Local research screen, not a preparer. Keep the 1992 transition and
 * mixed relationships outside the isolated pre-March-1992 hypothesis.
 * Never publish actual day counts, money, source refs, or infer sex.
 * Workday counts may include credited days that Vhr 17(1) excludes. */
export function historicalCooperativeResidualChecks(review: RegistryReview, year: number) {
    if (year < 1988 || year > 1992 || !Number.isInteger(year) || review.layoutIssues.length) return;
    const entry = review.years.find((e) => e.year === year);
    if (!entry?.issues.includes('agricultural-cooperative-unresolved')) return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const all = [...insurance, ...earnings];
    if (
        !review.coverage ||
        !disjointYearServiceAvailable(review, year) ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        !preparationScopeValid(review, {
            year,
            rule: 'historical-cooperative-research',
            sources: annualSourceRefs(review, year),
        })
    )
        return { status: 'review-unresolved' } as const;
    if (
        all.some(
            (r) =>
                !withinCalendarYear(r, year) ||
                r.start < review.coverage!.start ||
                r.end > review.coverage!.end ||
                r.end >= review.start,
        )
    )
        return { status: 'interval-unresolved' } as const;
    if (all.some((r) => r.end >= '1992-03-01')) return { status: 'march-1992-transition-or-later' } as const;
    const [i] = insurance,
        [e] = earnings;
    if (insurance.length !== 1 || earnings.length !== 1 || !i || !e) return { status: 'not-isolated' } as const;
    if (!explicit(i) || !explicit(e) || [i, e].some(conflictingHistoricalCooperativeEvidence))
        return { status: 'category-unresolved' } as const;
    if (i.start !== e.start || i.end !== e.end) return { status: 'interval-unresolved' } as const;
    const span = inclusiveSpan(i),
        recognised = i.recognisedDays,
        units = i.tenHourWorkdays;
    if (!Number.isSafeInteger(recognised) || recognised < 0 || recognised > span)
        return { status: 'recognition-unresolved' } as const;
    if (typeof units !== 'number' || !Number.isSafeInteger(units) || units <= 0)
        return { status: 'workdays-unresolved' } as const;
    if (!monetaryFields.every((f) => e[f] === null || nonnegativeMoney(e[f])) || !emptyOrZero(e.unpaidDays))
        return { status: 'fields-unresolved' } as const;
    const fullYear = i.start === `${year}-01-01` && i.end === `${year}-12-31`;
    // Compare both statutory workday references without choosing one or
    // overriding the authority's recognised service. This arithmetic does
    // not establish the qualifying/credited composition of the reported units.
    const referenceDays = (threshold: number, block: number) =>
        fullYear && units >= threshold ? span : Math.min(span, Math.floor(units / block) * 30);
    const matches = [referenceDays(150, 13), referenceDays(100, 8)].filter((n) => n === recognised).length;
    const regular = e.regular ?? 0,
        base = e.contributionBase ?? 0;
    const incomeShape =
        regular > 0 && base > 0
            ? regular === base
                ? 'matching-columns'
                : 'different-columns'
            : regular > 0
              ? 'regular-only'
              : base > 0
                ? 'base-only'
                : 'no-positive-income';
    const regularOnly =
        positiveMoney(e.regular) && [e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus].every(emptyOrZero);
    const paid = positiveMoney(e.paidPensionContribution) ? e.paidPensionContribution : null;
    // R. 307(1)'s general 10% reference is documented at the 1991 year-end
    // and February 1992 checkpoints. A match does not establish a payment
    // date, special cooperative base or taxable/deemed income classification.
    const compare = (gross: number) => (paid !== null && gross > 0 ? paid === roundProduct(gross, 10, 100) : null);
    return {
        status: 'compared',
        fullYear,
        recognition: recognised === span ? 'full' : recognised === 0 ? 'zero' : 'partial',
        workdayServiceReferenceMatch: matches === 2 ? 'both' : matches === 1 ? 'one' : 'neither',
        fullYearWorkdayThresholds: fullYear
            ? units >= 150
                ? 'both'
                : units >= 100
                  ? 'one'
                  : 'neither'
            : 'not-applicable',
        incomeShape,
        regularOnly,
        paidContributionPresent: paid !== null,
        regularTenPercentReferenceMatch: regularOnly ? compare(regular) : null,
        baseTenPercentReferenceMatch: compare(base),
        divisorEvidence: 'not-established',
        taxPeriod: 'special-thirty-day-rule',
    } as const;
}
