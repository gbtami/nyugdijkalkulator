import { disjointYearServiceAvailable } from './service-reconciliation.js';
import type { AccountedMonetaryCell } from './preparation-contracts.js';
import { supportedSickness } from './sickness-evidence.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { PensionRow } from '../pension.js';
import { proportionalPeriodService, type ProportionalServiceTrace } from './proportional-service.js';
import { sourceRecordsForYear } from './source-records.js';

const DAY = 86400000;
const span = (r: { start: string; end: string }) => (Date.parse(r.end) - Date.parse(r.start)) / DAY + 1;
export interface PartialInsuranceTrace {
    calendarDays: number;
    recognisedDays: number;
    unpaidLeaveDays: number;
    sicknessDays: number;
    paidPeriodMinimum?: number;
    historicalProfitShareGross?: number;
    /** Present only in the opt-in capped historical cases. */
    historicalCeiling?: number;
    /** Independently reconciled by the migrated capped component. */
    ceilingDays?: number;
    transitionCeiling?: import('./ordinary-absence.js').OrdinaryAbsenceTrace['transitionCeiling'];
    modernFloor?: import('./ordinary-absence.js').OrdinaryAbsenceTrace['modernFloor'];
    countOnlyAbsenceDays?: number;
    minimumIsUpperBound?: true;
    monetaryCells?: readonly AccountedMonetaryCell[];
    relationships?: import('./ordinary-absence.js').OrdinaryAbsenceTrace['relationships'];
    combinedMinimumUpperBound?: number;
    assumedUnidentifiedAbsenceDays?: number;
}

/** Retained automatic 2013–2019 fallback only; capped historical preparation
 * is exclusively handled by ordinaryAbsencePreparation. The authority's
 * recognised total is already reduced; the explicit leave dates establish the
 * divisor independently. Never place unidentified missing service days. */
export function partialInsuranceBaseline(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: PartialInsuranceTrace; proportionalService?: ProportionalServiceTrace } | undefined {
    const { year, issues } = entry;
    if (
        year < 2013 ||
        year > 2019 ||
        !issues.includes('partially-recognised-insurance') ||
        issues.some(
            (i) =>
                i !== 'partially-recognised-insurance' && i !== 'insurance-coverage' && i !== 'partial-document-year',
        ) ||
        !disjointYearServiceAvailable(review, year) ||
        !review.coverage
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const wages = earnings.filter((r) => r.category === 'employee'),
        absences = earnings.filter(
            (r) =>
                r.category === 'unpaid' &&
                (supportedSickness(r) ||
                    (r.unpaidLeave &&
                        !r.sicknessBenefit &&
                        !r.accidentSicknessBenefit &&
                        !r.childCareSicknessBenefit &&
                        !r.passiveSicknessBenefit)),
        );
    if (
        insurance.length !== 1 ||
        wages.length !== 1 ||
        !absences.some((r) => r.unpaidLeave) ||
        wages.length + absences.length !== earnings.length
    )
        return;
    const i = insurance[0]!,
        w = wages[0]!;
    const calendarDays = span(i);
    if (
        i.category !== 'employee' ||
        i.start !== w.start ||
        i.end !== w.end ||
        w.start < `${year}-01-01` ||
        w.end > `${year}-12-31` ||
        w.end >= review.start ||
        !Number.isSafeInteger(i.recognisedDays) ||
        i.recognisedDays <= 0 ||
        i.recognisedDays >= calendarDays ||
        w.regular === null ||
        !Number.isSafeInteger(w.regular) ||
        w.regular <= 0 ||
        w.regular > 1e12 ||
        [w.profitShare, w.exemptRegular, w.exemptBonus, w.contributionBase, w.unpaidDays].some(
            (v) => v !== null && v !== 0,
        ) ||
        (w.bonus !== null && w.bonus !== 0)
    )
        return;
    const bonus = w.bonus ?? 0;
    if (!Number.isSafeInteger(bonus) || bonus < 0 || bonus > 1e12) return;
    let unpaidLeaveDays = 0,
        sicknessDays = 0,
        last = '';
    for (const a of [...absences].sort((a, b) => a.start.localeCompare(b.start))) {
        if (
            a.start < w.start ||
            a.end > w.end ||
            a.start <= last ||
            !Number.isSafeInteger(span(a)) ||
            span(a) <= 0 ||
            a.unpaidDays !== span(a) ||
            [
                a.regular,
                a.bonus,
                a.profitShare,
                a.exemptRegular,
                a.exemptBonus,
                a.contributionBase,
                a.paidPensionContribution,
            ].some((v) => v !== null && v !== 0)
        )
            return;
        if (a.unpaidLeave) unpaidLeaveDays += span(a);
        else sicknessDays += span(a);
        last = a.end;
    }
    if (calendarDays - unpaidLeaveDays !== i.recognisedDays || calendarDays - unpaidLeaveDays - sicknessDays <= 0)
        return;
    // Exclude both absence types from the reference; only sickness counts as
    // recognised service. Under the existing wage-as-base and Tny 39 assumptions,
    // reduce the already recognised total by the paid-period shortfall only.
    const service = proportionalPeriodService(
        w.start,
        w.end,
        w.regular,
        absences.filter((a) => supportedSickness(a)),
        absences.filter((a) => a.unpaidLeave),
    );
    const days = calendarDays - unpaidLeaveDays - sicknessDays;
    if (
        !service ||
        service.insuredDays !== i.recognisedDays ||
        service.paidPeriod?.days !== days ||
        service.paidPeriod.sicknessDays !== sicknessDays
    )
        return;
    return {
        row: { year, regular: w.regular, bonus, exempt: 0, days },
        trace: {
            calendarDays,
            recognisedDays: i.recognisedDays,
            unpaidLeaveDays,
            sicknessDays,
            paidPeriodMinimum: service.minimumWageTotal,
        },
        ...(service.amountDays < service.insuredDays ? { proportionalService: service } : {}),
    };
}
