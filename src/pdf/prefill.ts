import { rowHasOrdinaryIncome, ordinaryFieldsPresent, type FormFields, type RowFields } from '../form-data.js';
import { acceptedRows, type AnnualReview, type RegistryReview } from './annual-review.js';

export type Resolution = 'imported' | 'manual' | 'no-earnings' | 'partial' | 'simplified-manual' | 'omitted';
export type YearStatus = Resolution | 'pending' | 'changed' | 'unsupported';

export function hasEnteredValues(row: RowFields): boolean {
    return (
        rowHasOrdinaryIncome(row) ||
        [row.regular, row.bonus, row.exempt, row.days].some((v) => v.trim() !== '') ||
        (row.earlyPeriods ?? []).some((p) => [p.regular, p.bonus, p.days].some((v) => v.trim() !== ''))
    );
}

function snapshot(row: RowFields): string {
    return JSON.stringify([
        row.year,
        row.regular,
        row.bonus,
        row.exempt,
        row.days,
        row.capConfirmed,
        row.earlyPeriods?.map((p) => [p.period, p.regular, p.bonus, p.days]) ?? null,
        [row.ordinaryIncome, row.additionalOrdinaryIncome].map((o) =>
            ordinaryFieldsPresent(o)
                ? [o!.kind ?? '', o!.gross, o!.paymentFrom, o!.paymentTo, o!.capDays, o!.confirmed]
                : null,
        ),
    ]);
}

function unsupported(year: AnnualReview): boolean {
    // A favourable-benefit year cannot be made ordinary by ticking a box.
    // Structural extraction failure also prevents a trustworthy review workflow.
    return year.issues.some(
        (i) =>
            i === 'overlapping-earnings' ||
            i === 'ekho-unresolved' ||
            i === 'kata-unresolved' ||
            i === 'agricultural-producer-unresolved' ||
            i === 'agricultural-cooperative-unresolved' ||
            i === 'casual-employment-unresolved' ||
            i === 'paid-sick-leave-unresolved' ||
            i === 'passive-sickness-review' ||
            i === 'profit-share' ||
            i === 'partially-recognised-insurance' ||
            i === 'conditional-benefit' ||
            i === 'conditional-overlap' ||
            i === 'layout-issues' ||
            i === 'coverage-unconfirmed',
    );
}

/** In-memory, single-document review state. No persistence, network or legal inference. */
export class PrefillSession {
    private readonly resolutions = new Map<number, { kind: Resolution; snapshot: string }>();
    private simplifiedMode = false;
    constructor(readonly review: RegistryReview) {}
    get simplified() {
        return this.simplifiedMode;
    }
    enableSimplified() {
        this.simplifiedMode = true;
    }
    private blocked(entry: AnnualReview): boolean {
        return this.simplified
            ? entry.issues.some(
                  (i) =>
                      i === 'overlapping-earnings' ||
                      i === 'ekho-unresolved' ||
                      i === 'kata-unresolved' ||
                      i === 'agricultural-producer-unresolved' ||
                      i === 'agricultural-cooperative-unresolved' ||
                      i === 'casual-employment-unresolved' ||
                      i === 'sole-proprietor-regime-unresolved' ||
                      i === 'paid-sick-leave-unresolved' ||
                      i === 'passive-sickness-review' ||
                      i === 'profit-share' ||
                      i === 'partially-recognised-insurance' ||
                      i === 'layout-issues' ||
                      i === 'coverage-unconfirmed',
              )
            : unsupported(entry);
    }
    incompleteYears(fields: FormFields): number[] {
        return this.review.years
            .filter((y) => ['partial', 'simplified-manual', 'omitted'].includes(this.status(fields, y.year)))
            .map((y) => y.year);
    }

    private year(year: number): AnnualReview {
        const entry = this.review.years.find((y) => y.year === year);
        if (!entry) throw Error('Unknown review year');
        return entry;
    }
    private checkStart(fields: FormFields) {
        if (fields.start !== this.review.start) throw Error('Review date changed');
    }
    private row(fields: FormFields, year: number): RowFields {
        const matches = fields.rows.filter((r) => r.year === year);
        if (matches.length !== 1) throw Error('Missing or duplicate form year');
        return matches[0]!;
    }
    /** Plan the complete batch before committing any resolution. Never overwrite a field. */
    planTransfer(fields: FormFields, selected: readonly number[]): RowFields[] {
        this.checkStart(fields);
        const proposed = acceptedRows(this.review, selected, this.simplified);
        for (const r of proposed) {
            if (
                this.blocked(this.year(r.year)) ||
                r.year === 1992 ||
                r.year === 1993 ||
                hasEnteredValues(this.row(fields, r.year))
            )
                throw Error('Cannot transfer year');
        }
        return proposed;
    }
    /** Check that the UI actually wrote exactly the planned values before marking them reviewed. */
    confirmTransfer(fields: FormFields, selected: readonly number[]) {
        this.checkStart(fields);
        const proposed = acceptedRows(this.review, selected, this.simplified);
        const confirmed = proposed.map((r) => {
            if (this.blocked(this.year(r.year)) || r.year === 1992 || r.year === 1993)
                throw Error('Cannot transfer year');
            // The form has no exempt field after 1990. Its absent value is represented as blank.
            const expected = { ...r, exempt: r.year > 1990 ? '' : r.exempt };
            if (snapshot(this.row(fields, r.year)) !== snapshot(expected)) throw Error('Transferred values differ');
            return expected;
        });
        for (const r of confirmed)
            this.resolutions.set(r.year, {
                kind: this.year(r.year).candidate ? 'imported' : 'partial',
                snapshot: snapshot(r),
            });
    }
    /** Independent manual review; not a way to override known unsupported benefits. */
    resolveManually(fields: FormFields, year: number, kind: 'manual' | 'no-earnings') {
        this.checkStart(fields);
        if (unsupported(this.year(year))) throw Error('Unsupported review year');
        const row = this.row(fields, year);
        if ([row.ordinaryIncome, row.additionalOrdinaryIncome].some((o) => ordinaryFieldsPresent(o) && !o?.confirmed))
            throw Error('Unconfirmed ordinary income');
        if (hasEnteredValues(row) !== (kind === 'manual')) throw Error('Manual resolution does not match fields');
        this.resolutions.set(year, { kind, snapshot: snapshot(row) });
    }
    /** Explicitly acknowledge incomplete ordinary-only data. Never pretend an
     * omitted record/year is verified zero income. Structural failures stay blocked. */
    resolveSimplified(fields: FormFields, year: number, kind: 'simplified-manual' | 'omitted') {
        this.checkStart(fields);
        const entry = this.year(year),
            row = this.row(fields, year);
        if (
            !this.simplified ||
            this.blocked(entry) ||
            !entry.issues.length ||
            (!entry.sources.length && !entry.insuranceSources.length)
        )
            throw Error('Cannot simplify year');
        if ([row.ordinaryIncome, row.additionalOrdinaryIncome].some((o) => ordinaryFieldsPresent(o) && !o?.confirmed))
            throw Error('Unconfirmed ordinary income');
        if (hasEnteredValues(row) !== (kind === 'simplified-manual'))
            throw Error('Manual resolution does not match fields');
        this.resolutions.set(year, { kind, snapshot: snapshot(row) });
    }
    /** Batch only completely undocumented blank years, never years with source
     * evidence, proposals, conditional benefits or structural ambiguity. */
    blankReviewYears(fields: FormFields): number[] {
        this.checkStart(fields);
        return this.review.years
            .filter(
                (y) =>
                    !y.candidate &&
                    !y.sources.length &&
                    !y.insuranceSources.length &&
                    y.issues.every((i) =>
                        ['no-earnings-record', 'outside-document', 'partial-document-year'].includes(i),
                    ) &&
                    ['pending', 'changed'].includes(this.status(fields, y.year)) &&
                    !hasEnteredValues(this.row(fields, y.year)),
            )
            .map((y) => y.year);
    }
    resolveBlankYears(fields: FormFields, selected: readonly number[]) {
        const allowed = new Set(this.blankReviewYears(fields));
        if (new Set(selected).size !== selected.length || selected.some((y) => !allowed.has(y)))
            throw Error('Cannot batch resolve year');
        // Check the entire selection before mutating review state.
        for (const year of selected) this.resolveManually(fields, year, 'no-earnings');
    }
    status(fields: FormFields, year: number): YearStatus {
        const entry = this.year(year);
        if (this.blocked(entry)) return 'unsupported';
        const resolution = this.resolutions.get(year);
        if (!resolution) return 'pending';
        return fields.start === this.review.start && resolution.snapshot === snapshot(this.row(fields, year))
            ? resolution.kind
            : 'changed';
    }
    pending(fields: FormFields): number[] {
        this.checkStart(fields);
        return this.review.years
            .filter((y) => ['pending', 'changed', 'unsupported'].includes(this.status(fields, y.year)))
            .map((y) => y.year);
    }
}
