import type { RegistryReview, ReviewCode } from './annual-review.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type MonetaryDecision,
} from './preparation-contracts.js';
import {
    calendarCoverage,
    completeYearSources,
    emptyOrZero,
    inclusiveSpan,
    positiveMoney,
    nonnegativeMoney,
    DAY_MS,
} from './preparation-evidence.js';
import { conflictingHistoricalCooperativeEvidence } from './historical-cooperative-probe.js';
import { earlyAggregateCeiling } from './early-baseline.js';
import { cooperative1993TaxReferences, aggregate1993JenyiTaxReferences } from '../historical-cooperative-netting.js';
import { roundProduct } from '../rounding.js';

/** Exact disjoint insurance/earnings pairs, research only. A JENYI label
 * establishes neither employment subtype nor a separate income stream.
 * No clipping, payment allocation or pre-1993 workday conversion. */
export function cooperative1993JenyiDraft(review: RegistryReview, assumedExcludedDays: number) {
    const year = 1993;
    if (!Number.isSafeInteger(assumedExcludedDays) || assumedExcludedDays < 0) return;
    const entry = review.years.find((e) => e.year === year);
    const allowed: readonly ReviewCode[] = [
        'agricultural-cooperative-unresolved',
        'unrecognised-category',
        'insured-income-regime',
        'missing-earnings',
        'contribution-base',
        'missing-regular',
        'early-ceiling',
    ];
    if (
        !entry?.issues.includes('agricultural-cooperative-unresolved') ||
        entry.issues.some((i) => !allowed.includes(i))
    )
        return;
    const sources = completeYearSources(review, entry);
    if (!sources) return;
    const { insurance, earnings } = sources,
        all = [...insurance, ...earnings];
    const scope = {
        year,
        rule: `historical-cooperative-1993-jenyi-references-excluded-${assumedExcludedDays}`,
        sources: annualSourceRefs(review, year),
    };
    if (
        !preparationScopeValid(review, scope) ||
        all.some(conflictingHistoricalCooperativeEvidence) ||
        insurance.some(
            (i) =>
                !['agricultural-cooperative', 'employee'].includes(i.category ?? '') ||
                !emptyOrZero(i.tenHourWorkdays ?? null),
        ) ||
        all.some((r) => r.category !== 'agricultural-cooperative' && r.agriculturalCooperativeEvidence)
    )
        return;
    const geometry = calendarCoverage(year, insurance, earnings);
    if (
        !geometry ||
        geometry.overlappingInsuranceDays ||
        geometry.overlappingEarningsDays ||
        geometry.uncoveredInsuranceDays ||
        geometry.uncoveredEarningsDays ||
        insurance.length !== earnings.length
    )
        return;
    const decisions: MonetaryDecision[] = [];
    let cooperativeRegular = 0,
        cooperativeBonus = 0,
        ordinaryRegular = 0,
        ordinaryBonus = 0,
        cooperativeDays = 0,
        ordinaryDays = 0,
        aggregateCeiling = 0,
        jenyiPairs = 0;
    for (const i of insurance) {
        const matches = earnings.filter((e) => e.start === i.start && e.end === i.end);
        if (matches.length !== 1) return;
        const e = matches[0]!,
            cooperative = i.category === 'agricultural-cooperative',
            span = inclusiveSpan(i);
        if (
            i.recognisedDays !== span ||
            !(e.category === i.category || e.category === 'mixed-insured') ||
            ![e.unpaidDays, e.profitShare, e.exemptRegular, e.exemptBonus].every(emptyOrZero) ||
            (!emptyOrZero(e.bonus) && !nonnegativeMoney(e.bonus))
        )
            return;
        // Base-only is permitted only with an explicit cooperative earnings
        // category and no bonus. JENYI needs a salary-shaped regular component.
        const baseOnly =
            cooperative &&
            e.category === 'agricultural-cooperative' &&
            emptyOrZero(e.regular) &&
            emptyOrZero(e.bonus) &&
            positiveMoney(e.contributionBase);
        const regular = baseOnly ? e.contributionBase : e.regular,
            bonus = e.bonus ?? 0;
        if (
            !positiveMoney(regular) ||
            (!emptyOrZero(e.contributionBase) && e.contributionBase !== regular + bonus) ||
            !positiveMoney(e.paidPensionContribution) ||
            e.paidPensionContribution !== roundProduct(regular + bonus, 6, 100)
        )
            return;
        const paid = new Set<number>();
        for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += DAY_MS) paid.add(d);
        const limit = earlyAggregateCeiling(year, paid);
        // Aggregate screen per exact pair; even a crossing pair is not split.
        // Full Jan/Feb months only. Not proof of monthly withholding or payment date.
        if (!limit || limit.ceiling === null || regular + bonus > limit.ceiling) return;
        aggregateCeiling += limit.ceiling;
        if (e.category === 'mixed-insured') jenyiPairs++;
        if (cooperative) {
            cooperativeRegular += regular;
            cooperativeBonus += bonus;
            cooperativeDays += span;
        } else {
            ordinaryRegular += regular;
            ordinaryBonus += bonus;
            ordinaryDays += span;
        }
        const owned = baseOnly ? 'contributionBase' : 'regular';
        decisions.push(
            ...monetaryFields.map((field): MonetaryDecision => ({
                source: { table: 'earnings', page: e.page, serial: e.serial, field },
                role:
                    e[field] === null
                        ? 'absent'
                        : e[field] === 0
                          ? 'zero'
                          : field === owned
                            ? 'regular'
                            : field === 'bonus'
                              ? 'bonus'
                              : 'corroborating',
                reason:
                    field === owned || field === 'bonus'
                        ? 'Hypothesis: matched eligible taxable earnings'
                        : 'Absent/zero or corroboration; not additional earnings',
            })),
        );
    }
    if (cooperativeDays <= assumedExcludedDays || aggregateCeiling > 915000) return;
    const ledger = accountMonetaryCells(earnings, decisions);
    if (
        ledger.status !== 'complete' ||
        ledger.totals.regular !== cooperativeRegular + ordinaryRegular ||
        ledger.totals.bonus !== cooperativeBonus + ordinaryBonus
    )
        return;
    const references = cooperative1993TaxReferences({
        cooperativeRegular,
        cooperativeBonus,
        ordinaryRegular,
        ordinaryBonus,
        cooperativeDays,
        ordinaryDays,
        assumedExcludedDays,
    });
    return {
        status: 'research-only' as const,
        scope,
        ledger,
        references,
        aggregateCeiling,
        jenyiPairs,
        incomeEvidence: 'assumed-taxable-eligible' as const,
        divisorEvidence: 'assumed-not-established' as const,
        ceilingEvidence: 'reported-base-and-aggregate-screen-only' as const,
    };
}

/** One aggregate JENYI remuneration record covering consecutive, fully
 * recognised cooperative and employee intervals. No relationship-level
 * monetary rows are synthesized. Workday units do not set 1993 service or
 * divisor days. Only regular remuneration is supported in this shape. */
export function aggregate1993JenyiDraft(review: RegistryReview, assumedExcludedDays: number) {
    const year = 1993;
    if (!Number.isSafeInteger(assumedExcludedDays) || assumedExcludedDays < 0) return;
    const entry = review.years.find((e) => e.year === year);
    const allowed: readonly ReviewCode[] = [
        'agricultural-cooperative-unresolved',
        'unrecognised-category',
        'insured-income-regime',
        'missing-earnings',
        'contribution-base',
        'missing-regular',
        'early-ceiling',
    ];
    if (
        !entry?.issues.includes('agricultural-cooperative-unresolved') ||
        entry.issues.some((i) => !allowed.includes(i))
    )
        return;
    const sources = completeYearSources(review, entry, { clipFullyRecognisedEmployeeInsurance: true });
    if (!sources) return;
    const { insurance, earnings } = sources,
        all = [...insurance, ...earnings];
    const [e] = earnings;
    const scope = {
        year,
        rule: `historical-cooperative-1993-aggregate-jenyi-references-excluded-${assumedExcludedDays}`,
        sources: annualSourceRefs(review, year),
    };
    if (
        !e ||
        earnings.length !== 1 ||
        insurance.length < 2 ||
        e.category !== 'mixed-insured' ||
        !preparationScopeValid(review, scope) ||
        all.some(conflictingHistoricalCooperativeEvidence) ||
        all.some((r) => r.category !== 'agricultural-cooperative' && r.agriculturalCooperativeEvidence) ||
        ![e.unpaidDays, e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus].every(emptyOrZero) ||
        !positiveMoney(e.regular) ||
        (!emptyOrZero(e.contributionBase) && e.contributionBase !== e.regular) ||
        !positiveMoney(e.paidPensionContribution) ||
        e.paidPensionContribution !== roundProduct(e.regular, 6, 100)
    )
        return;
    const geometry = calendarCoverage(year, insurance, earnings);
    if (
        !geometry ||
        geometry.overlappingInsuranceDays ||
        geometry.overlappingEarningsDays ||
        geometry.uncoveredInsuranceDays ||
        geometry.uncoveredEarningsDays
    )
        return;
    let cooperativeDays = 0,
        ordinaryDays = 0,
        cooperativeCeiling = 0,
        ordinaryCeiling = 0;
    for (const i of insurance) {
        const span = inclusiveSpan(i),
            cooperative = i.category === 'agricultural-cooperative';
        if (
            i.recognisedDays !== span ||
            (!cooperative && i.category !== 'employee') ||
            (cooperative
                ? !emptyOrZero(i.tenHourWorkdays ?? null) && !positiveMoney(i.tenHourWorkdays ?? null)
                : !emptyOrZero(i.tenHourWorkdays ?? null))
        )
            return;
        const paid = new Set<number>();
        for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += DAY_MS) paid.add(d);
        const limit = earlyAggregateCeiling(year, paid);
        if (!limit || limit.ceiling === null) return;
        if (cooperative) {
            cooperativeDays += span;
            cooperativeCeiling += limit.ceiling;
        } else {
            ordinaryDays += span;
            ordinaryCeiling += limit.ceiling;
        }
    }
    if (
        cooperativeDays <= assumedExcludedDays ||
        ordinaryDays < 1 ||
        cooperativeCeiling + ordinaryCeiling > 915000 ||
        e.regular > cooperativeCeiling + ordinaryCeiling
    )
        return;
    const decisions = monetaryFields.map((field): MonetaryDecision => ({
        source: { table: 'earnings', page: e.page, serial: e.serial, field },
        role:
            e[field] === null ? 'absent' : e[field] === 0 ? 'zero' : field === 'regular' ? 'regular' : 'corroborating',
        reason:
            field === 'regular'
                ? 'Hypothesis: eligible already-capped aggregate JENYI regular remuneration'
                : 'Absent/zero or corroboration; not additional earnings',
    }));
    const ledger = accountMonetaryCells(earnings, decisions);
    if (ledger.status !== 'complete' || ledger.totals.regular !== e.regular) return;
    const references = aggregate1993JenyiTaxReferences({
        gross: e.regular,
        cooperativeDays,
        ordinaryDays,
        cooperativeCeiling,
        ordinaryCeiling,
        assumedExcludedDays,
    });
    return {
        status: 'research-only' as const,
        scope,
        ledger,
        references,
        cooperativeCeiling,
        ordinaryCeiling,
        incomeEvidence: 'assumed-taxable-eligible' as const,
        divisorEvidence: 'assumed-not-established' as const,
        ceilingEvidence: 'aggregate-allocation-screen-only' as const,
        allocationEvidence: 'not-established' as const,
    };
}
