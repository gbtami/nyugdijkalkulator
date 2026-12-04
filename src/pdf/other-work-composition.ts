import { ordinaryEnvelopeOwners } from './special-cross-relationship.js';
import type { SourceRecords } from './source-records.js';
import type { EarningsRow } from './registry-layout.js';
import type { AssumptionScope } from './preparation-contracts.js';
import { emptyOrZero, positiveMoney, withinCalendarYear } from './preparation-evidence.js';
import { roundProduct } from '../rounding.js';

/** Conservative corroboration only, not a reconstruction of actual payroll.
 * Do not interpret a different ratio as proof of a private-fund membership,
 * an exemption or a settlement. Keep legacy and composed callers aligned. */
export function hasStandardOtherWorkContribution(year: number, r: EarningsRow): boolean {
    return (
        (year === 2010 || year === 2011 || year === 2012) &&
        positiveMoney(r.contributionBase) &&
        positiveMoney(r.paidPensionContribution) &&
        r.paidPensionContribution === roundProduct(r.contributionBase, year === 2010 ? 95 : 100, 1000)
    );
}

/** Preparation-only hypothesis, not a relabelling of the registry. Old Tbj
 * 5(1)(g), (2), 19(2), 25/A. A rounded pension contribution corroborates
 * the regime but does not establish insurance, payment dates or exemptions. */
export function assumedOtherWorkPayments(
    year: number,
    sources: SourceRecords,
): { earnings: EarningsRow[]; scope?: AssumptionScope } | undefined {
    return otherWorkPayments(year, sources, false);
}

/** Research-only alternative: a 2010 source with a distinct 2011 standard
 * pension contribution reference. Neither the payment date nor its income
 * year is established. Do not select this through the proposal inventory. */
export function followingYearOtherWorkPayments(year: number, sources: SourceRecords) {
    return otherWorkPayments(year, sources, true);
}

function otherWorkPayments(
    year: number,
    sources: SourceRecords,
    followingYear: boolean,
): { earnings: EarningsRow[]; scope?: AssumptionScope } | undefined {
    const broad = sources.earnings.filter((r) => r.category === 'other-work');
    // Initially study homogeneous broad payments only. Mixed timing and explicit
    // mandate rows need independent allocation, not an inferred shared rate.
    if (
        followingYear &&
        (year !== 2010 ||
            !broad.length ||
            sources.earnings.some((r) => r.category === 'contractor' || r.category === 'long-term-mandate'))
    )
        return;
    if (!broad.length) return { earnings: sources.earnings };
    if (year < 2010 || year > 2012 || sources.insurance.some((i) => i.category !== 'employee')) return;
    const refs = new Map<string, AssumptionScope['sources'][number]>();
    for (const r of broad) {
        if (
            !withinCalendarYear(r, year) ||
            (year === 2010 && r.start < '2010-01-11') ||
            !(followingYear
                ? hasStandardOtherWorkContribution(2011, r) && !hasStandardOtherWorkContribution(2010, r)
                : hasStandardOtherWorkContribution(year, r)) ||
            ![r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].every(emptyOrZero) ||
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
            r.unpaidLeave ||
            r.sicknessBenefit ||
            r.accidentSicknessBenefit ||
            r.childCareSicknessBenefit
        )
            return;
        const owners = ordinaryEnvelopeOwners(year, r, sources.insurance);
        if (!owners) return;
        for (const i of owners)
            refs.set(`insurance/${i.page}/${i.serial}`, { table: 'insurance', page: i.page, serial: i.serial });
        refs.set(`earnings/${r.page}/${r.serial}`, { table: 'earnings', page: r.page, serial: r.serial });
    }
    // Local calculation view only; the original source snapshot is unchanged.
    return {
        earnings: sources.earnings.map((r) => (r.category === 'other-work' ? { ...r, category: 'contractor' } : r)),
        scope: {
            year,
            rule: followingYear ? 'other-work-following-year-payment-research' : 'other-work-standard-mandate-regime',
            sources: [...refs.values()],
        },
    };
}
