import { prepareActualPensionHistory, pensionAmountForAward, type PensionInput, type PensionRow } from './pension.js';
import { awardRules } from './award-rules.js';
import { roundProduct } from './rounding.js';
import { yearDays } from './historical.js';
import {
    netIsolatedBenefit,
    netAssumedBenefit,
    netAssumedMixedBenefit,
    type IsolatedBenefitInput,
} from './benefit-netting.js';

/** Whole-year net pension earnings AFTER statutory contributions and notional tax,
 * BEFORE valorisation. These are not take-home pay or PDF gross/base cells. */
export interface ReviewedNetYear {
    net: number;
    days: number;
}
export interface BenefitYear {
    year: number;
    /** Null means independently confirmed no eligible income or divisor days. */
    included: ReviewedNetYear;
    excluded: ReviewedNetYear | null;
}
export interface ReviewedBenefitGroup {
    /** Caller has independently verified legal classification, grouping, annual
     * netting, dates, caps, concurrent earnings and the complete alternatives. */
    alternativesConfirmed: true;
    years: readonly BenefitYear[];
}
type CommonInput = Omit<PensionInput, 'pre1988' | 'pre1988Exhausted'>;
const DAY = 86400000;

function validNet(row: ReviewedNetYear, maxDays: number) {
    if (
        !Number.isSafeInteger(row.net) ||
        row.net < 0 ||
        row.net > 1e12 ||
        !Number.isSafeInteger(row.days) ||
        row.days < 1 ||
        row.days > maxDays
    )
        throw new RangeError('Invalid reviewed annual net earnings');
}

/** Experimental comparison of exactly two complete alternatives for ONE reviewed
 * group under Tny 22(2). Does not determine permissible groups or classify PDFs.
 * Only pairs with sufficient actual coverage in both branches are supported; no
 * supplementation or alternative-specific service time. No arbitrary subsets. */
export function compareFavourable(common: CommonInput, group: ReviewedBenefitGroup) {
    if (group.alternativesConfirmed !== true) throw new RangeError('Complete reviewed benefit alternatives required');
    return compareAlternatives(common, group.years);
}

/** One hypothetical isolated benefit alternative. The PDF preparation
 * layer checks the source evidence; this API does not claim independent review. */
export function compareAssumedBenefit(
    common: CommonInput,
    input: Parameters<typeof netAssumedBenefit>[0],
    wage?: PensionRow,
) {
    if (wage) {
        const matches = common.earnings.filter((r) => r.year === wage.year);
        if (
            matches.length !== 1 ||
            Object.keys(matches[0]!).some((k) => !['year', 'regular', 'bonus', 'exempt', 'days'].includes(k)) ||
            matches[0]!.regular !== wage.regular ||
            matches[0]!.days !== wage.days ||
            matches[0]!.bonus !== wage.bonus ||
            matches[0]!.exempt !== wage.exempt
        )
            throw new RangeError('Mixed benefit wage must match the common annual input');
        const { netting, mixedAnnual } = netAssumedMixedBenefit(input, wage);
        const { included, excluded } = mixedAnnual;
        return {
            ...compareAlternatives(
                common,
                [
                    {
                        year: input.year,
                        included: { net: included.net, days: included.days },
                        excluded: { net: excluded.net, days: excluded.days },
                    },
                ],
                true,
            ),
            netting,
            mixedAnnual,
        };
    }
    const netting = netAssumedBenefit(input);
    return {
        ...compareAlternatives(common, [
            { year: netting.year, included: { net: netting.net, days: netting.days }, excluded: null },
        ]),
        netting,
        mixedAnnual: undefined,
    };
}

function compareAlternatives(common: CommonInput, alternatives: readonly BenefitYear[], replaceExcluded = false) {
    if (!alternatives.length || alternatives.length > 39)
        throw new RangeError('Complete benefit alternatives required');
    if ('pre1988' in common || 'pre1988Exhausted' in common)
        throw new RangeError('Supplementation not supported in favourable comparison');
    const commonYears = new Set(common.earnings.map((r) => r.year));
    const years = new Set<number>();
    for (const row of alternatives) {
        const maxDays = Math.min(yearDays(row.year), (Date.parse(common.start) - Date.UTC(row.year, 0, 1)) / DAY);
        if (years.has(row.year) || commonYears.has(row.year) !== replaceExcluded || !Number.isFinite(maxDays))
            throw new RangeError('Duplicate or overlapping annual alternatives');
        years.add(row.year);
        validNet(row.included, maxDays);
        if (row.excluded !== null) validNet(row.excluded, maxDays);
    }
    // Net the common rows without requiring the incomplete history to satisfy
    // the coverage test. Both complete branches must satisfy it independently.
    const base = prepareActualPensionHistory(common);
    const rules = awardRules(Number(common.start.slice(0, 4)));
    // For a mixed year the complete excluded baseline contains that year's wages.
    // Validate and remove that annual total before inserting either replacement;
    // coverage is established on the full baseline, not just unrelated years.
    const commonAnnual = base.annual.filter((r) => !years.has(r.year));
    if (replaceExcluded)
        for (const row of alternatives) {
            const existing = base.annual.find((r) => r.year === row.year);
            if (!existing || !row.excluded || existing.net !== row.excluded.net || existing.days !== row.excluded.days)
                throw new RangeError('Mixed annual exclusion must match baseline');
        }
    const commonTotal = commonAnnual.reduce((sum, r) => sum + r.valorised, 0),
        commonDays = commonAnnual.reduce((sum, r) => sum + r.days, 0);
    function alternative(key: 'included' | 'excluded') {
        const annual = alternatives
            .flatMap((row) => {
                const value = row[key];
                if (value === null) return [];
                const factor = rules.factorThousandths(row.year);
                return [
                    {
                        year: row.year,
                        ...value,
                        factorThousandths: factor,
                        valorised: roundProduct(value.net, factor, 1000),
                    },
                ];
            })
            .sort((a, b) => a.year - b.year);
        const total = annual.reduce((sum, r) => sum + r.valorised, commonTotal),
            days = annual.reduce((sum, r) => sum + r.days, commonDays);
        if (days > common.serviceDays)
            throw new RangeError('Actual earning days exceed recognised service days in alternative');
        if (days < base.requiredDays) throw new RangeError('Insufficient earnings coverage in alternative');
        // Same recognised service duration in both branches. Pension minima, delay,
        // degression and final rounding are evaluated independently.
        return {
            annual,
            total,
            days,
            ...pensionAmountForAward(
                rules.year,
                total,
                days,
                common.amountServiceDays,
                common.pensionType,
                common.delayDays,
                common.serviceDays,
            ),
        };
    }
    const included = alternative('included'),
        excluded = alternative('excluded');
    const preferred =
        included.final > excluded.final ? 'included' : included.final < excluded.final ? 'excluded' : 'tie';
    return {
        included,
        excluded,
        preferred,
        difference: Math.abs(included.final - excluded.final),
        commonAnnual,
        requiredDays: base.requiredDays,
    };
}

/** Convert an independently reviewed isolated benefit year into a complete
 * annual alternative. Legal grouping is still confirmed by the caller. */
export function isolatedBenefitYear(input: IsolatedBenefitInput): BenefitYear {
    const { year, net, days } = netIsolatedBenefit(input);
    return { year, included: { net, days }, excluded: null };
}

/** Compatibility adapter for the existing GYES demonstration. */
export function isolatedGyesYear(input: Omit<IsolatedBenefitInput, 'kind'>): BenefitYear {
    return isolatedBenefitYear({ ...input, kind: 'gyes' });
}

/** Invented demonstration only; never uses a PDF or manual form values. */
export function favourableDemo() {
    const common: CommonInput = {
        start: '2026-12-01',
        historyConfirmed: true,
        serviceDays: 20 * 365,
        amountServiceDays: 20 * 365,
        pensionType: 'full',
        delayDays: 0,
        earnings: Array.from({ length: 11 }, (_, i) => ({
            year: 2013 + i,
            days: yearDays(2013 + i),
            regular: 3600000,
            bonus: 0,
            exempt: 0,
        })),
    };
    return compareFavourable(common, {
        alternativesConfirmed: true,
        years: [isolatedGyesYear({ year: 2024, gross: 342000, days: 366, isolatedConfirmed: true })],
    });
}
