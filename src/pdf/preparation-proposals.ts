import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { AssumptionScope } from './preparation-contracts.js';
import { monthlyFloorPreparation } from './monthly-floor.js';
import { composedMixedRegimePreparation } from './mixed-regime-composition.js';
import { composedEkhoPreparation } from './ekho-composition.js';
import { composedEfoPreparation } from './efo-composition.js';
import { composedOverlappingWagePreparation } from './overlapping-wage-composition.js';
import { composedMandatePreparation } from './mandate-composition.js';
import {
    ordinaryAbsencePreparation,
    ordinaryAbsencePreparedScope,
    type OrdinaryAbsencePreparation,
} from './ordinary-absence.js';
import { composedJenyiSicknessPreparation } from './jenyi-baseline.js';
import { composedCooperativePreparation } from './cooperative-scenario.js';
import { composedSequential1996Preparation } from './sequential-1996.js';
import { composedMixed1998Preparation } from './mixed-1998.js';
import {
    historicalBenefitExclusionDraft,
    historicalJenyiContinuationExclusionDraft,
} from './historical-benefit-exclusion.js';
import { composedTaxableUnemploymentEfoPreparation } from './efo-benefit-netting-reference.js';
import { composedMissingEarningsPreparation } from './missing-earnings.js';

// Preserve the native component payloads (including traces and optional
// service adjustments). Incomplete earnings evidence is not a monetary row.
type ProposalPayloads = {
    absence: Extract<OrdinaryAbsencePreparation, { status: 'prepared' }>;
    cooperative: NonNullable<ReturnType<typeof composedCooperativePreparation>>;
    efo: NonNullable<ReturnType<typeof composedEfoPreparation>>;
    ekho: NonNullable<ReturnType<typeof composedEkhoPreparation>>;
    historicalUnemployment: NonNullable<ReturnType<typeof historicalBenefitExclusionDraft>>;
    jenyi: NonNullable<ReturnType<typeof composedJenyiSicknessPreparation>>;
    mandate: NonNullable<ReturnType<typeof composedMandatePreparation>>;
    missing: NonNullable<ReturnType<typeof composedMissingEarningsPreparation>>;
    mixed: NonNullable<ReturnType<typeof composedMixedRegimePreparation>>;
    mixed1998: NonNullable<ReturnType<typeof composedMixed1998Preparation>>;
    monthly: NonNullable<ReturnType<typeof monthlyFloorPreparation>>;
    sequential: NonNullable<ReturnType<typeof composedSequential1996Preparation>>;
    taxableUnemploymentEfo: NonNullable<ReturnType<typeof composedTaxableUnemploymentEfoPreparation>>;
    wage: NonNullable<ReturnType<typeof composedOverlappingWagePreparation>>;
};
export type PreparationProposalKind = keyof ProposalPayloads;
// Alphabetical enumeration is NOT engine, UI or diagnostic dispatch priority.
export const preparationProposalKinds = Object.freeze([
    'absence',
    'cooperative',
    'efo',
    'ekho',
    'historicalUnemployment',
    'jenyi',
    'mandate',
    'missing',
    'mixed',
    'mixed1998',
    'monthly',
    'sequential',
    'taxableUnemploymentEfo',
    'wage',
] as const satisfies readonly PreparationProposalKind[]);
// `satisfies` rejects invalid names but does not detect an omitted kind.
type AssertNever<T extends never> = T;
export type AllProposalKindsEnumerated = AssertNever<
    Exclude<PreparationProposalKind, (typeof preparationProposalKinds)[number]>
>;
type Proposal<K extends PreparationProposalKind> = {
    readonly kind: K;
    readonly year: number;
    readonly scopes: readonly AssumptionScope[];
    readonly payload: Readonly<ProposalPayloads[K]>;
};
export type AnnualPreparationProposal<K extends PreparationProposalKind = PreparationProposalKind> = {
    [P in K]: Proposal<P>;
}[K];
type Readers = { [K in PreparationProposalKind]: () => Proposal<K> | undefined };

export interface AnnualProposalInventory {
    readonly year: number;
    get<K extends PreparationProposalKind>(kind: K): AnnualPreparationProposal<K> | undefined;
    all(): readonly AnnualPreparationProposal[];
    /** Includes automatic, unresolved and not-applicable absence decisions. */
    ordinaryAbsence(): OrdinaryAbsencePreparation;
    /** Existing callback diagnostic, separate from a successful proposal. */
    jenyiFailure(): string | undefined;
}

function lazy<T>(evaluate: () => T): () => T {
    let result: T,
        done = false;
    return () => {
        if (!done) {
            result = evaluate();
            done = true;
        }
        return result;
    };
}

/** Operation-local, lazy discovery for an exact immutable review and entry.
 * No selection, confirmation issuance, service reconciliation or export
 * policy. Callers must treat returned payloads as read-only and discard the
 * inventory with the review; no cross-operation/review cache or persistence. */
export function annualProposalInventory(review: RegistryReview, entry: AnnualReview): AnnualProposalInventory {
    if (!review.years.includes(entry)) throw Error('Annual proposal entry does not belong to review');
    const { year } = entry;
    const ordinaryAbsence = lazy(() => ordinaryAbsencePreparation(review, entry));
    const jenyi = lazy(() => {
        let failure: string | undefined;
        const payload = composedJenyiSicknessPreparation(review, entry, (reason) => {
            failure = reason;
        });
        return { payload, failure };
    });
    function envelope<K extends PreparationProposalKind>(
        kind: K,
        payload: ProposalPayloads[K],
        scopes: readonly AssumptionScope[],
    ): Proposal<K> {
        return { year, kind, payload, scopes };
    }
    function scoped<K extends PreparationProposalKind>(
        kind: K,
        evaluate: () => (ProposalPayloads[K] & { scopes: readonly AssumptionScope[] }) | undefined,
    ): () => Proposal<K> | undefined {
        return lazy(() => {
            const payload = evaluate();
            return payload ? envelope(kind, payload, payload.scopes) : undefined;
        });
    }
    const readers: Readers = {
        absence: lazy(() => {
            const payload = ordinaryAbsence();
            if (payload.status !== 'prepared') return;
            const scope = ordinaryAbsencePreparedScope(review, entry, payload);
            if (scope) return envelope('absence', payload, [scope]);
        }),
        cooperative: scoped('cooperative', () => composedCooperativePreparation(review, entry)),
        efo: scoped('efo', () => composedEfoPreparation(review, entry)),
        ekho: scoped('ekho', () => composedEkhoPreparation(review, entry)),
        historicalUnemployment: scoped(
            'historicalUnemployment',
            () =>
                historicalBenefitExclusionDraft(review, entry) ??
                historicalJenyiContinuationExclusionDraft(review, entry),
        ),
        jenyi: scoped('jenyi', () => jenyi().payload),
        mandate: scoped('mandate', () => composedMandatePreparation(review, entry)),
        missing: scoped('missing', () => composedMissingEarningsPreparation(review, entry)),
        mixed: scoped('mixed', () => composedMixedRegimePreparation(review, entry)),
        mixed1998: scoped('mixed1998', () => composedMixed1998Preparation(review, entry)),
        monthly: lazy(() => {
            const payload = monthlyFloorPreparation(review, entry);
            if (payload) return envelope('monthly', payload, [payload.scope]);
        }),
        sequential: scoped('sequential', () => composedSequential1996Preparation(review, entry)),
        taxableUnemploymentEfo: scoped('taxableUnemploymentEfo', () =>
            composedTaxableUnemploymentEfoPreparation(review, year),
        ),
        wage: scoped('wage', () => composedOverlappingWagePreparation(review, entry)),
    };
    // The mapped reader table guarantees a kind's payload at the lookup site.
    // Returning a discriminated union also preserves narrowing for all().
    function get<K extends PreparationProposalKind>(kind: K): AnnualPreparationProposal<K> | undefined {
        return readers[kind]() as AnnualPreparationProposal<K> | undefined;
    }
    return {
        year,
        get,
        all: () =>
            preparationProposalKinds.flatMap((kind) => {
                const proposal = get(kind);
                return proposal ? [proposal] : [];
            }),
        ordinaryAbsence,
        jenyiFailure: () => jenyi().failure,
    };
}
