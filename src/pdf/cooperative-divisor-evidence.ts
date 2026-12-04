import type { RegistryReview } from './annual-review.js';
import { annualSourceRefs, preparationScopeValid } from './preparation-contracts.js';
import { inclusiveSpan, validDay } from './preparation-evidence.js';
import { sourceRecordsForYear } from './source-records.js';

/** Amount-free evidence inventory, not a divisor preparer. Neither full
 * recognition, workday units nor an empty/zero absence cell establish that
 * every membership day qualifies under Vhr 17(1) or Tny 22(10). */
export function cooperativeDivisorEvidence(review: RegistryReview, year: number) {
    const entry = review.years.find((e) => e.year === year);
    if (!entry?.issues.includes('agricultural-cooperative-unresolved')) return null;
    const rule = year < 1993 ? 'special-pre-1993' : 'general-from-1993';
    const unresolved = { rule, policy: 'withhold' as const, excludedDayEvidence: 'not-established' as const };
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const cooperative = insurance.filter(
        (i) => i.category === 'agricultural-cooperative' || i.agriculturalCooperativeEvidence,
    );
    if (
        !cooperative.length ||
        review.layoutIssues.length ||
        !review.coverage ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        !preparationScopeValid(review, {
            year,
            rule: 'cooperative-divisor-evidence',
            sources: annualSourceRefs(review, year),
        }) ||
        [...insurance, ...earnings].some((r) => !validDay(r.start) || !validDay(r.end) || r.start > r.end)
    )
        return { ...unresolved, status: 'source-unresolved' as const };
    const touches = (a: { start: string; end: string }, b: { start: string; end: string }) =>
        a.start <= b.end &&
        b.start <= a.end &&
        [a, b].every((r) => r.start <= `${year}-12-31` && r.end >= `${year}-01-01`);
    const relevant = earnings.filter((e) => cooperative.some((i) => touches(i, e)));
    const recognition = cooperative.every((i) => i.recognisedDays === inclusiveSpan(i))
        ? 'full'
        : cooperative.every(
                (i) =>
                    Number.isSafeInteger(i.recognisedDays) &&
                    i.recognisedDays >= 0 &&
                    i.recognisedDays <= inclusiveSpan(i),
            )
          ? 'not-full'
          : 'invalid';
    const units = cooperative.map((i) => i.tenHourWorkdays);
    const workdayFields = units.some((u) => u != null && (!Number.isSafeInteger(u) || u < 0))
        ? 'invalid'
        : units.every((u) => u == null)
          ? 'missing'
          : units.every((u) => u != null && u > 0)
            ? 'positive'
            : units.every((u) => u === 0)
              ? 'zero'
              : 'mixed';
    const absenceFields = !relevant.length
        ? 'no-overlapping-earnings'
        : relevant.some((e) => e.unpaidDays !== null && (!Number.isSafeInteger(e.unpaidDays) || e.unpaidDays < 0))
          ? 'invalid'
          : relevant.some(
                  (e) =>
                      e.unpaidLeave ||
                      e.sicknessBenefit ||
                      e.accidentSicknessBenefit ||
                      e.childCareSicknessBenefit ||
                      e.passiveSicknessBenefit ||
                      e.paidSickLeaveEvidence ||
                      e.benefitKind ||
                      (e.unpaidDays ?? 0) > 0,
              )
            ? 'reported-indicator'
            : relevant.some((e) => e.unpaidDays === null)
              ? 'blank-present'
              : 'zero-only';
    // An aggregate JENYI row may overlap more than one relationship. An
    // indicator in such a row is not attributed to the cooperative owner.
    const multipleInsuranceIntervalsTouched = relevant.some((e) => insurance.filter((i) => touches(i, e)).length > 1);
    return {
        ...unresolved,
        status: 'observed' as const,
        recognition,
        workdayFields,
        absenceFields,
        multipleInsuranceIntervalsTouched,
    };
}
