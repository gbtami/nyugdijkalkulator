import type { RegistryReview } from './annual-review.js';
import type { EarningsRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import { nonnegativeMoney } from './preparation-evidence.js';

/** A local reference within one immutable registry review, not an employer ID. */
export interface PreparationSourceRef {
    readonly table: 'insurance' | 'earnings';
    readonly page: number;
    readonly serial: number;
}
const refKey = (r: PreparationSourceRef) => `${r.table}/${r.page}/${r.serial}`;
const validRef = (r: PreparationSourceRef) =>
    (r.table === 'insurance' || r.table === 'earnings') &&
    Number.isSafeInteger(r.page) &&
    r.page > 0 &&
    Number.isSafeInteger(r.serial) &&
    r.serial > 0;
function refKeys(refs: readonly PreparationSourceRef[]): string[] | undefined {
    if (!refs.length || refs.some((r) => !validRef(r))) return;
    const keys = refs.map(refKey).sort();
    if (new Set(keys).size !== keys.length) return;
    return keys;
}

export interface AssumptionScope {
    readonly year: number;
    readonly rule: string;
    readonly sources: readonly PreparationSourceRef[];
}
export interface AssumptionConfirmation extends AssumptionScope {}
/** Only issued source-scoped confirmations authorize conditional preparation. */
export interface PreparationAcceptance {
    readonly confirmations: readonly AssumptionConfirmation[];
}
const issued = new WeakMap<AssumptionConfirmation, RegistryReview>();

export function annualSourceRefs(review: RegistryReview, year: number): PreparationSourceRef[] {
    const sources = sourceRecordsForYear(review, year);
    return [
        ...sources.insurance.map(({ page, serial }) => ({ table: 'insurance' as const, page, serial })),
        ...sources.earnings.map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
    ];
}
function validScope(review: RegistryReview, scope: AssumptionScope): string[] | undefined {
    if (!Number.isSafeInteger(scope.year) || !scope.rule.trim() || !review.years.some((y) => y.year === scope.year))
        return;
    const keys = refKeys(scope.sources),
        available = refKeys(annualSourceRefs(review, scope.year));
    if (!keys || !available || !keys.every((k) => available.includes(k))) return;
    return keys;
}
export function preparationScopeValid(review: RegistryReview, scope: AssumptionScope): boolean {
    return validScope(review, scope) !== undefined;
}

/** Issue only following explicit local acceptance of the stated assumption.
 * A new review (including a changed award date) invalidates all old tokens.
 * The review and its source records must not be mutated in place. */
export function confirmPreparationAssumption(review: RegistryReview, scope: AssumptionScope): AssumptionConfirmation {
    if (!validScope(review, scope)) throw Error('Invalid preparation assumption scope');
    const confirmation = Object.freeze({
        year: scope.year,
        rule: scope.rule,
        sources: Object.freeze(scope.sources.map((r) => Object.freeze({ ...r }))),
    });
    issued.set(confirmation, review);
    return confirmation;
}

export function missingPreparationAssumptions(
    review: RegistryReview,
    requirements: readonly AssumptionScope[],
    acceptance: PreparationAcceptance,
): AssumptionScope[] {
    return requirements.filter((required) => {
        const keys = validScope(review, required);
        return (
            !keys ||
            !acceptance.confirmations.some(
                (c) =>
                    issued.get(c) === review &&
                    c.year === required.year &&
                    c.rule === required.rule &&
                    refKeys(c.sources)?.join(',') === keys.join(','),
            )
        );
    });
}

export const monetaryFields = [
    'regular',
    'bonus',
    'profitShare',
    'exemptRegular',
    'exemptBonus',
    'contributionBase',
    'paidPensionContribution',
] as const;
export type MonetaryField = (typeof monetaryFields)[number];
export interface MonetaryCellRef extends PreparationSourceRef {
    readonly table: 'earnings';
    readonly field: MonetaryField;
}
export type MonetaryRole =
    | 'absent'
    | 'zero'
    | 'regular'
    | 'bonus'
    | 'exempt'
    | 'deduction'
    | 'corroborating'
    | 'excluded'
    | 'unresolved';
export interface MonetaryDecision {
    readonly source: MonetaryCellRef;
    readonly role: MonetaryRole;
    readonly reason: string;
}
export interface AccountedMonetaryCell extends MonetaryDecision {
    readonly value: number | null;
}
export type MonetaryAccounting =
    | {
          status: 'invalid';
          reason:
              | 'invalid-source'
              | 'invalid-cell'
              | 'duplicate-cell'
              | 'missing-decision'
              | 'invalid-decision'
              | 'overflow';
      }
    | { status: 'unresolved'; cells: readonly AccountedMonetaryCell[] }
    | {
          status: 'complete';
          cells: readonly AccountedMonetaryCell[];
          totals: { regular: number; bonus: number; exempt: number; deduction: number };
      };
const cellKey = (r: MonetaryCellRef) => `${refKey(r)}/${r.field}`;

/** Account for every monetary cell once in ONE alternative. A null is not a
 * zero: absent means explicitly irrelevant, unresolved means evidence is needed.
 * Whole-cell accounting only; allocation across dates/components needs a later
 * explicit contract. The deduction total is source accounting, not statutory
 * netting. Dates and service are independently reconciled by day rules. */
export function accountMonetaryCells(
    rows: readonly EarningsRow[],
    decisions: readonly MonetaryDecision[],
): MonetaryAccounting {
    const expected = new Map<string, number | null>();
    for (const row of rows) {
        const ref = { table: 'earnings' as const, page: row.page, serial: row.serial };
        if (!validRef(ref)) return { status: 'invalid', reason: 'invalid-source' };
        for (const field of monetaryFields) {
            const key = cellKey({ ...ref, field }),
                value = row[field];
            if (expected.has(key)) return { status: 'invalid', reason: 'duplicate-cell' };
            if (value !== null && !nonnegativeMoney(value)) return { status: 'invalid', reason: 'invalid-cell' };
            expected.set(key, value);
        }
    }
    const totals = { regular: 0, bonus: 0, exempt: 0, deduction: 0 },
        cells: AccountedMonetaryCell[] = [];
    for (const decision of decisions) {
        const { source, role, reason } = decision,
            key = cellKey(source);
        if (!validRef(source) || source.table !== 'earnings' || !monetaryFields.includes(source.field))
            return { status: 'invalid', reason: 'invalid-cell' };
        if (!expected.has(key))
            return {
                status: 'invalid',
                reason: cells.some((c) => cellKey(c.source) === key) ? 'duplicate-cell' : 'invalid-cell',
            };
        const value = expected.get(key)!;
        if (
            !reason.trim() ||
            (source.field === 'paidPensionContribution' && ['regular', 'bonus', 'exempt'].includes(role)) ||
            !(
                role === 'unresolved' ||
                (value === null
                    ? role === 'absent'
                    : value === 0
                      ? role === 'zero'
                      : ['regular', 'bonus', 'exempt', 'deduction', 'corroborating', 'excluded'].includes(role))
            )
        )
            return { status: 'invalid', reason: 'invalid-decision' };
        expected.delete(key);
        cells.push({ ...decision, value });
        if (role === 'regular' || role === 'bonus' || role === 'exempt' || role === 'deduction') totals[role] += value!;
    }
    if (expected.size) return { status: 'invalid', reason: 'missing-decision' };
    if (
        !Object.values(totals).every(Number.isSafeInteger) ||
        !Number.isSafeInteger(totals.regular + totals.bonus + totals.exempt)
    )
        return { status: 'invalid', reason: 'overflow' };
    if (cells.some((c) => c.role === 'unresolved')) return { status: 'unresolved', cells };
    return { status: 'complete', cells, totals };
}
