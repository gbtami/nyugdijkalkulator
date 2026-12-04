import type { RegistryReview } from './annual-review.js';
import type { AssumptionScope } from './preparation-contracts.js';
import type { PensionRow } from '../pension.js';
import { isolated1991CooperativeReferences } from './historical-cooperative-draft.js';
import { mixedEarlyCooperativeDraft } from './mixed-early-cooperative-draft.js';
import { cooperative1992TransitionDraft } from './cooperative-transition-draft.js';
import { cooperative1993JenyiDraft, aggregate1993JenyiDraft } from './cooperative-jenyi-draft.js';

export interface CooperativeChoice {
    year: number;
    assumedExcludedDays: number;
    model: string;
    days: number;
    valorised: number;
}
interface AnnualReferences {
    scope: AssumptionScope;
    carrier: PensionRow;
    choices: CooperativeChoice[];
    pre1993CooperativeServiceDays: number;
}

/** Adapt existing, complete annual research ledgers, not a new earnings
 * classification. Carriers are private geometry only, never netted. */
export function cooperativeAnnualReferences(
    review: RegistryReview,
    year: number,
    excluded: number,
): AnnualReferences | undefined {
    const build = (
        scope: AssumptionScope,
        days: number,
        amounts: Record<string, number>,
        gross: Pick<PensionRow, 'regular' | 'bonus' | 'exempt'>,
        pre1993CooperativeServiceDays = 0,
    ): AnnualReferences => ({
        scope,
        pre1993CooperativeServiceDays,
        carrier: { year, days, regular: gross.regular, bonus: gross.bonus, exempt: gross.exempt },
        choices: Object.entries(amounts).map(([model, valorised]) => ({
            year,
            assumedExcludedDays: excluded,
            model,
            days,
            valorised,
        })),
    });
    if (year >= 1988 && year <= 1990) {
        const a = mixedEarlyCooperativeDraft(review, year, {
            assumedExcludedCooperativeDays: excluded,
            assumeReportedRegularIsEntireTaxableEligibleGross: true,
        });
        if (a)
            return build(
                a.scope,
                a.references.days,
                {
                    mixedTaxPeriod: a.references.mixedTaxPeriodReference.valorised,
                    calendar: a.references.ordinaryCalendarReference.valorised,
                },
                a.ledger.totals,
                a.cooperativeRecognisedDays,
            );
    } else if (year === 1991) {
        const a = isolated1991CooperativeReferences(review, excluded);
        if (a)
            return build(
                a.scope,
                a.days,
                {
                    'pensionOnly/thirtyDay': a.valorised.pensionOnly.thirtyDay,
                    'pensionOnly/calendar': a.valorised.pensionOnly.calendar,
                    'pensionAndWorker/thirtyDay': a.valorised.pensionAndWorker.thirtyDay,
                    'pensionAndWorker/calendar': a.valorised.pensionAndWorker.calendar,
                },
                { regular: a.gross, bonus: 0, exempt: 0 },
                a.days + excluded,
            );
    } else if (year === 1992) {
        const a = cooperative1992TransitionDraft(review, excluded);
        if (a)
            return build(
                a.scope,
                a.references.days,
                {
                    'pensionHealth/thirtyDay': a.references.pensionHealth.thirtyDayReference.valorised,
                    'pensionHealth/calendar': a.references.pensionHealth.ordinaryCalendarReference.valorised,
                    'pensionHealthAndWorker/thirtyDay':
                        a.references.pensionHealthAndWorker.thirtyDayReference.valorised,
                    'pensionHealthAndWorker/calendar':
                        a.references.pensionHealthAndWorker.ordinaryCalendarReference.valorised,
                },
                a.ledger.totals,
                a.references.recognisedDays,
            );
    } else if (year === 1993) {
        const a = cooperative1993JenyiDraft(review, excluded);
        if (a)
            return build(
                a.scope,
                a.references.days,
                {
                    pensionHealth: a.references.pensionHealth.valorised,
                    pensionHealthAndWorker: a.references.pensionHealthAndWorker.valorised,
                },
                a.ledger.totals,
            );
        const aggregate = aggregate1993JenyiDraft(review, excluded);
        if (aggregate) {
            const r = aggregate.references;
            return build(
                aggregate.scope,
                r.days,
                {
                    uniformWorkerLevy: r.uniformWorkerLevy.valorised,
                    cooperativeLevyExemptMinimumAllocation: r.cooperativeLevyExemptMinimumAllocation.valorised,
                    cooperativeLevyExemptMaximumAllocation: r.cooperativeLevyExemptMaximumAllocation.valorised,
                },
                aggregate.ledger.totals,
            );
        }
    }
}
