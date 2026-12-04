import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { EarningsRow, InsuranceRow, LayoutResult, SourceRow } from './registry-layout.js';

export interface SourceRecords {
    insurance: InsuranceRow[];
    earnings: EarningsRow[];
}
const key = ({ page, serial }: Pick<SourceRow, 'page' | 'serial'>) => `${page}/${serial}`;

/** Retain only records referenced by the annual review, once per table. Explicit
 * projection prevents accidentally retaining names, raw text or future parser metadata. */
export function snapshotSourceRecords(layout: LayoutResult, years: readonly AnnualReview[]): SourceRecords {
    const insuranceKeys = new Set(years.flatMap((y) => y.insuranceSources.map(key)));
    const earningsKeys = new Set(years.flatMap((y) => y.sources.map(key)));
    return {
        insurance: layout.insurance
            .filter((r) => insuranceKeys.has(key(r)))
            .map(
                ({
                    page,
                    serial,
                    start,
                    end,
                    category,
                    passiveSicknessBenefit,
                    benefitKind,
                    ekhoEvidence,
                    kataEvidence,
                    agriculturalProducerEvidence,
                    agriculturalCooperativeEvidence,
                    cooperativeEvidence,
                    cooperativeSubtype,
                    casualEmploymentEvidence,
                    paidSickLeaveEvidence,
                    recognisedDays,
                    tenHourWorkdays,
                }) => ({
                    page,
                    serial,
                    start,
                    end,
                    category,
                    ...(passiveSicknessBenefit ? { passiveSicknessBenefit } : {}),
                    ...(ekhoEvidence ? { ekhoEvidence } : {}),
                    ...(kataEvidence ? { kataEvidence } : {}),
                    ...(agriculturalProducerEvidence ? { agriculturalProducerEvidence } : {}),
                    ...(agriculturalCooperativeEvidence ? { agriculturalCooperativeEvidence } : {}),
                    ...(cooperativeEvidence ? { cooperativeEvidence } : {}),
                    ...(cooperativeSubtype ? { cooperativeSubtype } : {}),
                    ...(casualEmploymentEvidence ? { casualEmploymentEvidence } : {}),
                    ...(paidSickLeaveEvidence ? { paidSickLeaveEvidence } : {}),
                    ...(benefitKind ? { benefitKind } : {}),
                    recognisedDays,
                    ...(tenHourWorkdays !== undefined ? { tenHourWorkdays } : {}),
                }),
            ),
        earnings: layout.earnings
            .filter((r) => earningsKeys.has(key(r)))
            .map(
                ({
                    page,
                    serial,
                    start,
                    end,
                    category,
                    passiveSicknessBenefit,
                    benefitKind,
                    sicknessBenefit,
                    accidentSicknessBenefit,
                    childCareSicknessBenefit,
                    unpaidLeave,
                    ekhoEvidence,
                    kataEvidence,
                    agriculturalProducerEvidence,
                    agriculturalCooperativeEvidence,
                    cooperativeEvidence,
                    cooperativeSubtype,
                    casualEmploymentEvidence,
                    paidSickLeaveEvidence,
                    unpaidDays,
                    regular,
                    bonus,
                    profitShare,
                    exemptRegular,
                    exemptBonus,
                    contributionBase,
                    paidPensionContribution,
                }) => ({
                    page,
                    serial,
                    start,
                    end,
                    category,
                    ...(passiveSicknessBenefit ? { passiveSicknessBenefit } : {}),
                    ...(ekhoEvidence ? { ekhoEvidence } : {}),
                    ...(kataEvidence ? { kataEvidence } : {}),
                    ...(agriculturalProducerEvidence ? { agriculturalProducerEvidence } : {}),
                    ...(agriculturalCooperativeEvidence ? { agriculturalCooperativeEvidence } : {}),
                    ...(cooperativeEvidence ? { cooperativeEvidence } : {}),
                    ...(cooperativeSubtype ? { cooperativeSubtype } : {}),
                    ...(casualEmploymentEvidence ? { casualEmploymentEvidence } : {}),
                    ...(paidSickLeaveEvidence ? { paidSickLeaveEvidence } : {}),
                    ...(benefitKind ? { benefitKind } : {}),
                    ...(sicknessBenefit ? { sicknessBenefit } : {}),
                    ...(accidentSicknessBenefit ? { accidentSicknessBenefit } : {}),
                    ...(childCareSicknessBenefit ? { childCareSicknessBenefit } : {}),
                    ...(unpaidLeave ? { unpaidLeave } : {}),
                    unpaidDays,
                    regular,
                    bonus,
                    profitShare,
                    exemptRegular,
                    exemptBonus,
                    contributionBase,
                    paidPensionContribution,
                }),
            ),
    };
}

/** Use the same references as annual aggregation, not a second interpretation
 * of dates. Table identity matters: the serial sequences are independent. */
export function sourceRecordsForYear(review: RegistryReview, year: number): SourceRecords {
    const entry = review.years.find((y) => y.year === year);
    if (!entry) throw Error('Unknown review year');
    const insuranceKeys = new Set(entry.insuranceSources.map(key));
    const earningsKeys = new Set(entry.sources.map(key));
    return {
        insurance: review.sourceRecords.insurance.filter((r) => insuranceKeys.has(key(r))),
        earnings: review.sourceRecords.earnings.filter((r) => earningsKeys.has(key(r))),
    };
}

const number = new Intl.NumberFormat('hu-HU');
export function sourceNumber(value: number | null, unit: 'Ft' | 'nap'): string {
    return value === null ? '— (üres mező)' : `${number.format(value)} ${unit}`;
}
