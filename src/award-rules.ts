import { servicePercent } from './core.js';
import { factorThousandths } from './valorisation-2026.js';

/** Commencement-year parameters, separate from historical earning-year rules.
 * Only 2026 is implemented; this is not a declaration of full legal validation.
 * Future packs require independently verified annual netting and final-stage rules. */
export interface AwardRulePack {
    readonly year: number;
    readonly firstDate: string;
    readonly lastDate: string;
    readonly factorThousandths: (earningYear: number) => number;
    readonly servicePercent: (years: number) => number;
    readonly degression: readonly [lower: number, upper: number];
    readonly degressionTenths: readonly [middle: number, upper: number];
    readonly minimum: number;
    readonly minimumAmountYears: number;
    readonly delayPeriodDays: number;
}

export const award2026: AwardRulePack = Object.freeze({
    year: 2026,
    firstDate: '2026-01-01',
    lastDate: '2026-12-31',
    factorThousandths,
    servicePercent,
    degression: Object.freeze([372000, 421000] as const),
    degressionTenths: Object.freeze([9, 8] as const),
    minimum: 28500,
    minimumAmountYears: 20,
    delayPeriodDays: 30,
});

/** No fallback to a neighbouring year. A forecast is not an award pack. */
export function awardRules(year: number): AwardRulePack {
    if (year === award2026.year) return award2026;
    throw new RangeError('Only 2026 awards supported');
}
