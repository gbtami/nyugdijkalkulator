import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import { ordinaryGrossAccounting, monthlyFloorComponent, type MonthlyFloorComponent } from './ordinary-money.js';
import {
    annualSourceRefs,
    preparationScopeValid,
    accountMonetaryCells,
    type AssumptionScope,
    type AccountedMonetaryCell,
} from './preparation-contracts.js';
import { DAY_MS, emptyOrZero, inclusiveSpan, positiveMoney, withinCalendarYear } from './preparation-evidence.js';
import { proportionalPeriodService, type ProportionalServiceTrace } from './proportional-service.js';
import type { SourceRow, InsuranceRow, EarningsRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';

export interface MonthlyFloorTrace {
    months: readonly (MonthlyFloorComponent & { source: { page: number; serial: number } })[];
    reportedWage: number;
    adjustment: number;
    pensionBase: number;
    service: ProportionalServiceTrace;
    monetaryCells: readonly AccountedMonetaryCell[];
}
const special = (r: SourceRow) =>
    r.category !== 'employee' ||
    r.benefitKind ||
    r.ekhoEvidence ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.cooperativeSubtype ||
    r.casualEmploymentEvidence ||
    r.paidSickLeaveEvidence ||
    r.passiveSicknessBenefit ||
    r.sicknessBenefit ||
    r.accidentSicknessBenefit ||
    r.childCareSicknessBenefit ||
    r.unpaidLeave;

/** A single fully recognised relationship, partitioned by independently
 * reported, contiguous monthly wage cells (partial first/last months allowed).
 * All months are consumed once; proportional service uses the entire period,
 * NOT a sum of separately rounded monthly service estimates. The reported
 * wages and hypothetical statutory adjustments are kept in distinct ledgers. */
export function monthlyFloorPreparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: MonthlyFloorTrace; scope: AssumptionScope } | undefined {
    const { year } = entry;
    if (
        year < 2020 ||
        year > 2026 ||
        !review.start.startsWith('2026-') ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        entry.conditionalSources.length ||
        entry.issues.some((c) => c !== 'partial-document-year' && c !== 'insurance-coverage')
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    if (
        insurance.length !== 1 ||
        earnings.length < 2 ||
        earnings.length > 12 ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        [...insurance, ...earnings].some(
            (r) =>
                special(r) ||
                !withinCalendarYear(r, year) ||
                r.start < review.coverage!.start ||
                r.end > review.coverage!.end ||
                r.end >= review.start,
        )
    )
        return;
    const trace = monthlyOrdinaryPartition(year, insurance[0]!, earnings);
    const scope = { year, rule: 'ordinary-monthly-contribution-floor', sources: annualSourceRefs(review, year) };
    if (!trace || !preparationScopeValid(review, scope)) return;
    return {
        row: { year, regular: trace.pensionBase, bonus: 0, exempt: 0, days: trace.service.insuredDays },
        trace,
        scope,
    };
}

/** Reusable, complete month-resolved wage partition. The caller establishes
 * review coverage, ownership, and source-scoped acceptance. */
export function monthlyOrdinaryPartition(
    year: number,
    i: InsuranceRow,
    earnings: readonly EarningsRow[],
): MonthlyFloorTrace | undefined {
    if (
        year < 2020 ||
        year > 2026 ||
        earnings.length < 2 ||
        earnings.length > 12 ||
        [i, ...earnings].some((r) => special(r) || !withinCalendarYear(r, year))
    )
        return;
    if (i.recognisedDays !== inclusiveSpan(i) || !emptyOrZero(i.tenHourWorkdays ?? null)) return;
    const ordered = [...earnings].sort((a, b) => a.start.localeCompare(b.start));
    if (
        ordered[0]!.start !== i.start ||
        ordered.at(-1)!.end !== i.end ||
        i.end < '2020-09-01' ||
        ordered.some(
            (w, k) =>
                k > 0 &&
                (Date.parse(w.start) !== Date.parse(ordered[k - 1]!.end) + DAY_MS ||
                    w.start.slice(0, 7) === ordered[k - 1]!.start.slice(0, 7)),
        )
    )
        return;
    const months: MonthlyFloorTrace['months'][number][] = [],
        cells: AccountedMonetaryCell[] = [];
    for (const w of ordered) {
        if (
            !positiveMoney(w.regular) ||
            [w.bonus, w.profitShare, w.exemptRegular, w.exemptBonus, w.contributionBase, w.unpaidDays].some(
                (v) => !emptyOrZero(v),
            )
        )
            return;
        const month = monthlyFloorComponent(w, w.regular),
            ledger = ordinaryGrossAccounting(year, w, []);
        if (!month || !ledger) return;
        months.push({ ...month, source: { page: w.page, serial: w.serial } });
        cells.push(...ledger.cells);
    }
    const ledger = accountMonetaryCells(ordered, cells);
    if (ledger.status !== 'complete') return;
    const reportedWage = ledger.totals.regular,
        adjustment = months.reduce((sum, m) => sum + m.adjustment, 0),
        pensionBase = reportedWage + adjustment;
    if (!positiveMoney(pensionBase)) return;
    const service = proportionalPeriodService(i.start, i.end, pensionBase);
    if (!service || service.insuredDays !== i.recognisedDays) return;
    return { months, reportedWage, adjustment, pensionBase, service, monetaryCells: ledger.cells };
}

/** Initial special-income integration: only one fully recognised ordinary
 * owner, all special payments money-only, no absences or other owners.
 * Do not use any special base (including EKHO) to reach the minimum.
 * The actual monetary threshold must be met, not just rounded full days. */
export function monthlyFloorForSpecialPayments(
    review: RegistryReview,
    year: number,
    insurance: readonly InsuranceRow[],
    wages: readonly EarningsRow[],
    absences: readonly EarningsRow[],
): MonthlyFloorTrace | undefined {
    if (
        insurance.length !== 1 ||
        absences.length ||
        !disjointYearServiceAvailable(review, year) ||
        wages.some((w) => !positiveMoney(w.paidPensionContribution))
    )
        return;
    const trace = monthlyOrdinaryPartition(year, insurance[0]!, wages);
    if (
        !trace ||
        trace.pensionBase < trace.service.minimumWageTotal ||
        trace.service.amountDays !== trace.service.insuredDays
    )
        return;
    return trace;
}
