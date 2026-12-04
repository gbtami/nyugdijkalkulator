import { historicalGyesNettingReference } from '../historical-gyes-netting.js';
import type { DetailedYearPlan } from '../estimates.js';
import type { BaselineYear } from './simplified-estimate.js';

/** Read-only research candidates for already prepared historical GYES years.
 * Do not select any of them, nor build a pension from an incomplete group. */
export function historicalGyesReferences(years: readonly BaselineYear[], plan: readonly DetailedYearPlan[]) {
    return years.flatMap((entry) => {
        const { year } = entry;
        if (year < 1998 || year > 2000) return [];
        if (
            entry.status !== 'benefit-baseline' &&
            entry.status !== 'mixed-benefit-baseline' &&
            entry.status !== 'mixed-1998-scenario'
        )
            return [];
        const mixed = entry.status === 'mixed-1998-scenario';
        if (
            !mixed &&
            (!entry.trace.exclusionOnly ||
                entry.trace.kind !== 'gyes' ||
                entry.trace.reportedBaseIncomplete ||
                entry.trace.kinds?.some((k) => k !== 'gyes'))
        )
            return [];
        if (mixed && entry.trace.excludedByCeiling !== 0) return [];
        const wage = 'row' in entry ? (plan.find((p) => p.year === year)?.row ?? entry.row) : undefined;
        try {
            return [
                historicalGyesNettingReference({
                    year,
                    gross: mixed ? entry.trace.benefitBase : entry.trace.gross,
                    days: mixed ? entry.trace.benefitDays : entry.trace.days,
                    wage,
                    assumptionsConfirmed: true,
                }),
            ];
        } catch (error) {
            if (!(error instanceof RangeError)) throw error;
            return [];
        }
    });
}
