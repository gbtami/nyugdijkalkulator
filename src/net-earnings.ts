import { ekhoRegime } from './ekho-regime.js';
import { dailyCeiling, employeeRate, taxBrackets, yearDays } from './historical.js';
import { award2026, awardRules } from './award-rules.js';
import { roundProduct, roundRatio } from './rounding.js';
import {
    assumed2020H1MandateRateTenths,
    pre1997StandardMandateWindow,
    ordinaryInsuredContribution,
    ordinaryRegimeForYear,
    sharedHistoricalNonemployeeRateTenths,
    sequentialHistoricalDifferentRateRegimes,
    type ReviewedOrdinaryIncome,
} from './ordinary-insured-contributions.js';

/** Ordinary employee and narrowly supported independently reviewed nonemployee
 * income. Inputs are already classified pension-eligible earnings.
 * For 1992–93 or capped mixed earnings, caller must supply verified capped amounts.
 * No eligibility, coverage or special benefit determination is performed here. */
export interface AnnualEarnings {
    year: number;
    days: number;
    regular: number;
    bonus: number;
    exempt: number;
    /** Original full-rate EKHO base, only in the explicitly assumed 2006–26 PDF
     * scenario. Regular includes its rounded 50%/61% gross; the 4%/5.5%
     * deduction on converted gross is hypothetical. */
    assumedEkhoBase?: number;
    /** Subset of regular gross treated as standard insured mandate income in
     * the explicit non-clipped 1998 mixed, 1997–2009 / 2011–12 concurrent or sequential wage/mandate
     * and the restricted post-Jan-10 2010 concurrent
     * or 2013–19 / separated 2020 H1 PDF scenario;
     * NOT an independently reviewed regime. */
    assumedMandateBase?: number;
    /** Explicit marker for the 1998 standard (no 36-hour exemption) or
     * separated 2020 H1 scenario, or standard historical concurrent/sequential scenarios. */
    assumedMandatePeriod?:
        | '1998-standard'
        | '2020-H1'
        | '2011-2012-concurrent-standard'
        | '1997-2004-concurrent-standard'
        | '2005-2009-concurrent-standard'
        | '1997-2012-sequential-standard'
        | '2010-after-jan10-concurrent-standard'
        | '2013-2019-composed-standard'
        | '2020-H1-composed-standard'
        | '1997-2012-composed-standard'
        | '1988-1996-independent-standard';
    /** Subset of regular gross in the explicitly assumed 1995 sole-proprietor
     * (April–December) or 1996 primary company-member PDF scenario. The
     * preparation layer checks source periods; not a reviewed payment date. */
    assumedEarlyEntrepreneurBase?: number;
    /** Entire regular gross is an isolated or same-rate sequential reported
     * nonemployee base in documented standard regimes, 1997–2012. Assumed common
     * contribution base, payment year and no special rules; not reviewed income. */
    assumedHistoricalRegime?: 'standard-entrepreneur' | 'standard-insured-mandate' | 'standard-sequential-nonemployee';
    /** Mandate subset of unchanged regular gross in the 2005–2008 or 2011–2012 sequential
     * company-member/mandate PDF assumption. Remainder is company-member gross;
     * neither subset is independently reviewed. */
    assumedSequentialHistoricalMandateBase?: number;
    /** Explicit part-year source-period assumption, not verified payment dates.
     * Required for the two documented partial historical windows. */
    assumedHistoricalPartialWindow?: '2009-H1' | '2010-after-jan10';
    /** Additional taxable regular gross from ONE reviewed nonemployee regime.
     * Employee regular/bonus exclude this gross. All dates, main occupations,
     * nonoverlapping eligible divisor days and combined ceilings must be checked
     * independently; the form requires explicit confirmation. */
    ordinaryInsuredIncome?: ReviewedOrdinaryIncome;
    /** One independently reviewed aggregate per distinct contribution regime.
     * Cannot be combined with the legacy singular field. */
    ordinaryInsuredIncomes?: readonly ReviewedOrdinaryIncome[];
    /** Annual union of eligible divisor days, distinct income and shared ceiling
     * verified across ALL components; concurrent-occupation exceptions excluded. */
    ordinaryAggregationConfirmed?: true;
    /** Explicit assertion: historical cap already applied to all capped components. */
    capAlreadyApplied?: boolean;
    /** Conditional August 2010–December 2012 flat-levy EFO subset of regular gross.
     * Outside the ordinary pension contribution ceiling; standard pension
     * netting remains a provisional approximation. Only prepared PDF rows. */
    assumedEfoOutsideCap?: number;
    /** Conditional 2006–12 composition with separately established paid days; the
     * shared ordinary cap excludes EFO and uses the income-year EKHO fraction. */
    assumedCappedMixedRegime?: true;
    /** Disjoint recognised EFO days in a capped mixed PDF row: divisor only. */
    assumedMixedIndependentEfoDays?: number;
    /** Distinct cap days, when verified; defaults to earning days for ordinary employees.
     * Zero is permitted only for an EFO-only historical row. */
    capDays?: number;
    /** Explicit synthetic minimum-wage gross, separate from actual earnings. */
    minimumWageSupplement?: { days: number; gross: number };
}
export function reviewedOrdinaryComponents(input: AnnualEarnings): readonly ReviewedOrdinaryIncome[] {
    const multiple = input.ordinaryInsuredIncomes;
    if (multiple === undefined) {
        if (input.ordinaryAggregationConfirmed !== undefined)
            throw new RangeError('Unexpected annual aggregation confirmation');
        return input.ordinaryInsuredIncome === undefined ? [] : [input.ordinaryInsuredIncome];
    }
    if (
        input.ordinaryInsuredIncome !== undefined ||
        !Array.isArray(multiple) ||
        multiple.length < 2 ||
        multiple.length > 5 ||
        input.ordinaryAggregationConfirmed !== true
    )
        throw new RangeError('Explicit reviewed annual aggregation required');
    // Do not allow repeated regimes: arbitrary fragmentation can change rounding.
    if ([...multiple].some((c) => !c || typeof c !== 'object'))
        throw new RangeError('Invalid ordinary income component');
    if (new Set(multiple.map((component) => component.kind)).size !== multiple.length)
        throw new RangeError('Duplicate ordinary contribution regime');
    if (input.year <= 2012 && input.capDays === undefined)
        throw new RangeError('Verified combined ceiling days required');
    return multiple;
}
function money(n: number) {
    if (!Number.isSafeInteger(n) || n < 0 || n > 1e12) throw new RangeError('Invalid HUF amount');
}
export function progressiveTax(year: number, base: number): number {
    money(base);
    const bands = taxBrackets(year);
    return roundRatio(
        bands.reduce(
            (tax, [lower, rate], i) =>
                tax + BigInt(Math.max(0, Math.min(base, bands[i + 1]?.[0] ?? base) - lower)) * BigInt(rate),
            0n,
        ),
        100n,
    );
}
/** Existing MÁK-method annual credit convention, also used by research references. */
export function annualCredit(year: number, base: number): number {
    if (year === 1991) return 3000;
    if (year === 1993) return 2400;
    if (year === 1995) return roundProduct(base, 25, 1000);
    const pensionRate = year === 1998 ? 7 : year === 2003 ? 8.5 : 8;
    const pensionCredit = year >= 1998 && year <= 2003 ? roundProduct(base, Math.round(pensionRate * 10), 4000) : 0;
    let rate = 0,
        limit = 0;
    if (year === 1997) [rate, limit] = [20, 43200];
    if (year === 1998) [rate, limit] = [20, 50400];
    if (year >= 1999 && year <= 2001) [rate, limit] = [10, 36000];
    if (year === 2002) [rate, limit] = [18, 60000];
    if (year >= 2003 && year <= 2007) [rate, limit] = [18, 108000];
    if (year >= 2008 && year <= 2009) [rate, limit] = [18, 136080];
    if (year === 2010) [rate, limit] = [17, 181200];
    if (year === 2011) [rate, limit] = [16, 145200];
    return pensionCredit + Math.min(roundProduct(base, rate, 100), limit);
}
/** Shared notional annual tax stage for already contribution-reduced taxable
 * earnings. This does not classify income or establish its legal deductions. */
export function annualNotionalTax(year: number, days: number, R: number, B: number) {
    const Y = yearDays(year);
    [R, B].forEach(money);
    if (!Number.isInteger(days) || days < 1 || days > Y) throw new RangeError('Invalid divisor days');
    const combined = year >= 2010 && year <= 2012;
    const annualised = combined ? roundProduct(R + B, Y, days) : roundProduct(R, Y, days) + B;
    const supplement =
        year === 2010 || year === 2011
            ? roundProduct(annualised, 27, 100)
            : year === 2012
              ? roundProduct(Math.max(0, annualised - 2424000), 27, 100)
              : 0;
    const supplemented = annualised + supplement;
    const taxBase = Math.max(
        0,
        year <= 1990
            ? supplemented - 12000
            : year === 1994
              ? supplemented - roundProduct(supplemented, 1, 10)
              : supplemented,
    );
    const taxBeforeCredit = progressiveTax(year, taxBase);
    // MÁK example 1 uses annualised contribution-reduced earnings for contribution-linked credits.
    const credit = annualCredit(year, supplemented);
    const annualTax = Math.max(0, taxBeforeCredit - credit);
    const tax = roundProduct(annualTax, days, Y);
    return { annualised, supplement, taxBase, taxBeforeCredit, credit, annualTax, tax };
}
export function netEarnings(input: AnnualEarnings) {
    return netEarningsForAward(input, award2026.year);
}

/** Award-date valorisation is separate from earnings-year rates. Netting
 * itself is still the audited 2026 interpretation; no future pack is enabled. */
export function netEarningsForAward(input: AnnualEarnings, awardYear: number) {
    const rules = awardRules(awardYear);
    const { year, days: actualDays, bonus, exempt } = input;
    const synthetic = input.minimumWageSupplement;
    const days = actualDays + (synthetic?.days ?? 0);
    let { regular } = input;
    const Y = yearDays(year);
    const components = reviewedOrdinaryComponents(input);
    const insured = components.map((component) => ordinaryInsuredContribution(component));
    if (insured.length && (insured.some((c) => c.year !== year) || input.capAlreadyApplied !== true || synthetic))
        throw new RangeError('Reviewed ordinary insured income requires matching year and verified combined cap');
    const insuredGross = insured.reduce((sum, c) => sum + c.gross, 0);
    money(insuredGross);
    [regular, bonus, exempt, synthetic?.gross ?? 0].forEach(money);
    if (
        !Number.isInteger(actualDays) ||
        actualDays < 0 ||
        (!actualDays && (regular || bonus || exempt || insuredGross))
    )
        throw new RangeError('Invalid actual days');
    if (synthetic && (year < 2013 || !Number.isInteger(synthetic.days) || synthetic.days < 1 || !synthetic.gross))
        throw new RangeError('Unsupported minimum-wage supplement');
    if (!Number.isInteger(days) || days < 1 || days > Y) throw new RangeError('Invalid divisor days');
    if (exempt && year > 1990) throw new RangeError('Unsupported exempt income');
    const capDays = input.capDays ?? (actualDays || days);
    const efoOutsideCap = input.assumedEfoOutsideCap;
    const cappedMixed = input.assumedCappedMixedRegime === true;
    const mixedHistoricalMandate = input.assumedMandatePeriod === '1997-2012-composed-standard';
    const independentEfoDays = input.assumedMixedIndependentEfoDays;
    if (
        independentEfoDays !== undefined &&
        (!cappedMixed ||
            !Number.isSafeInteger(independentEfoDays) ||
            independentEfoDays <= 0 ||
            efoOutsideCap === undefined ||
            independentEfoDays > efoOutsideCap / 1370 ||
            independentEfoDays > (year === 2010 ? 153 : Y) ||
            capDays !== actualDays - independentEfoDays ||
            capDays < 1)
    )
        throw new RangeError('Unsupported independent mixed EFO days');
    if (
        input.assumedCappedMixedRegime !== undefined &&
        (!cappedMixed ||
            year < 2006 ||
            year > 2012 ||
            input.capAlreadyApplied !== true ||
            input.capDays !== actualDays - (independentEfoDays ?? 0) ||
            (efoOutsideCap === undefined && input.assumedEkhoBase === undefined) ||
            exempt ||
            insured.length ||
            synthetic ||
            input.assumedEarlyEntrepreneurBase !== undefined ||
            input.assumedHistoricalRegime !== undefined ||
            input.assumedHistoricalPartialWindow !== undefined ||
            input.assumedSequentialHistoricalMandateBase !== undefined ||
            (input.assumedMandatePeriod !== undefined && !mixedHistoricalMandate))
    )
        throw new RangeError('Unsupported assumed capped mixed regime');
    if (efoOutsideCap !== undefined) {
        // This marker is only an explicit prepared-row assumption. It never
        // bypasses the cap on ordinary wages. Other special regimes require
        // the explicit, separately guarded historical mixed marker.
        if (
            year < 2010 ||
            year > 2012 ||
            input.capAlreadyApplied !== true ||
            input.capDays === undefined ||
            !Number.isSafeInteger(efoOutsideCap) ||
            efoOutsideCap <= 0 ||
            efoOutsideCap > regular ||
            efoOutsideCap % 1370 !== 0 ||
            efoOutsideCap > 2740 * Math.min(actualDays, year === 2010 ? 153 : Y) ||
            capDays > actualDays ||
            (capDays === 0 ? regular !== efoOutsideCap || bonus !== 0 : regular === efoOutsideCap) ||
            exempt ||
            insured.length ||
            synthetic ||
            (!cappedMixed &&
                (input.assumedEkhoBase !== undefined ||
                    input.assumedMandateBase !== undefined ||
                    input.assumedMandatePeriod !== undefined)) ||
            input.assumedEarlyEntrepreneurBase !== undefined ||
            input.assumedHistoricalRegime !== undefined ||
            input.assumedHistoricalPartialWindow !== undefined ||
            input.assumedSequentialHistoricalMandateBase !== undefined
        )
            throw new RangeError('Unsupported assumed EFO ceiling exclusion');
    }
    if (!Number.isInteger(capDays) || capDays < (efoOutsideCap === undefined ? 1 : 0) || capDays > Y)
        throw new RangeError('Invalid cap days');
    const daily = dailyCeiling(year);
    const ceiling = daily === null || year <= 1993 ? null : daily * capDays;
    if (year >= 1992 && year <= 1993 && input.capAlreadyApplied !== true)
        throw new RangeError('1992–93 require verified capped inputs');
    if (
        input.capAlreadyApplied === true &&
        ((ceiling !== null && regular - (efoOutsideCap ?? 0) + bonus + exempt + insuredGross > ceiling) ||
            (year === 1993 && regular + bonus + exempt > 915000))
    )
        throw new RangeError('Verified earnings exceed historical ceiling');
    if (ceiling !== null && input.capAlreadyApplied !== true) {
        if (regular + bonus + exempt + insuredGross > ceiling && (bonus || exempt))
            throw new RangeError('Mixed income above ceiling requires verified allocation');
        regular = Math.min(regular, ceiling);
    }
    const rate = employeeRate(year);
    const reduced = (gross: number) => roundProduct(gross, 1000 - Math.round(rate * 10), 1000);
    const mandateBase = input.assumedMandateBase;
    let assumedMandateContribution:
        | { gross: number; rate: number; afterContributions: number; contributions: number }
        | undefined;
    const earlyMandate = year === 1998 && input.assumedMandatePeriod === '1998-standard';
    const composedH1 = year === 2020 && input.assumedMandatePeriod === '2020-H1-composed-standard';
    const halfYearMandate = year === 2020 && (input.assumedMandatePeriod === '2020-H1' || composedH1);
    const concurrent2010 = year === 2010 && input.assumedMandatePeriod === '2010-after-jan10-concurrent-standard';
    const composedMandate =
        year >= 2013 && year <= 2019 && input.assumedMandatePeriod === '2013-2019-composed-standard';
    const pre1997Mandate =
        year >= 1988 && year <= 1996 && input.assumedMandatePeriod === '1988-1996-independent-standard';
    const composedHistorical =
        year >= 1997 && year <= 2012 && input.assumedMandatePeriod === '1997-2012-composed-standard';
    const historicalMixedMandate =
        pre1997Mandate ||
        composedHistorical ||
        concurrent2010 ||
        ((year === 2011 || year === 2012) && input.assumedMandatePeriod === '2011-2012-concurrent-standard') ||
        (year >= 1997 && year <= 2004 && input.assumedMandatePeriod === '1997-2004-concurrent-standard') ||
        (year >= 2005 && year <= 2009 && input.assumedMandatePeriod === '2005-2009-concurrent-standard') ||
        (year >= 1997 &&
            year <= 2012 &&
            year !== 2010 &&
            input.assumedMandatePeriod === '1997-2012-sequential-standard');
    if (
        input.assumedMandatePeriod !== undefined &&
        ((!earlyMandate && !halfYearMandate && !historicalMixedMandate && !composedMandate) ||
            mandateBase === undefined)
    )
        throw new RangeError('Unexpected assumed mandate period');
    if (mandateBase !== undefined) {
        const regime = ordinaryRegimeForYear(year, 'standard-insured-mandate');
        const rateTenths = pre1997Mandate
            ? pre1997StandardMandateWindow(year)?.rateTenths
            : halfYearMandate
              ? assumed2020H1MandateRateTenths
              : (earlyMandate || historicalMixedMandate || (year >= 2013 && year <= 2019)) &&
                  regime?.from ===
                      (concurrent2010 || (composedHistorical && year === 2010) ? '2010-01-11' : `${year}-01-01`) &&
                  regime.to === `${year}-12-31`
                ? regime.rateTenths
                : undefined;
        // In capped historical scenarios the preparation layer must establish an unchanged, distinct
        // mandate subset (possibly all regular gross in composed mandate-only years)
        // of the already capped combined regular gross. A cap
        // that clipped either component must not be allocated here.
        const capValid =
            pre1997Mandate && year < 1992
                ? daily === null && input.capAlreadyApplied === undefined
                : earlyMandate || historicalMixedMandate
                  ? daily !== null &&
                    input.capAlreadyApplied === true &&
                    (pre1997Mandate || composedHistorical ? mandateBase <= regular : mandateBase < regular)
                  : daily === null && input.capAlreadyApplied === undefined;
        if (
            rateTenths === undefined ||
            !capValid ||
            ((pre1997Mandate || composedHistorical) &&
                ((!cappedMixed && input.assumedEkhoBase !== undefined) ||
                    input.assumedEarlyEntrepreneurBase !== undefined ||
                    input.assumedHistoricalRegime !== undefined ||
                    input.assumedHistoricalPartialWindow !== undefined ||
                    input.assumedSequentialHistoricalMandateBase !== undefined)) ||
            !Number.isSafeInteger(mandateBase) ||
            mandateBase <= 0 ||
            mandateBase > regular ||
            (bonus && !concurrent2010 && !composedMandate && !composedH1 && !composedHistorical && !pre1997Mandate) ||
            exempt ||
            insured.length ||
            synthetic ||
            (pre1997Mandate && year <= 1993
                ? input.capDays !== undefined
                : pre1997Mandate || composedHistorical
                  ? input.capDays !== actualDays - (independentEfoDays ?? 0)
                  : input.capDays !== undefined) ||
            (concurrent2010 && days >= Y)
        )
            throw new RangeError('Unsupported assumed mandate scenario');
        const afterContributions = roundProduct(mandateBase, 1000 - rateTenths, 1000);
        assumedMandateContribution = {
            gross: mandateBase,
            rate: rateTenths / 10,
            afterContributions,
            contributions: mandateBase - afterContributions,
        };
    }
    const entrepreneurBase = input.assumedEarlyEntrepreneurBase;
    let assumedEarlyEntrepreneurContribution: typeof assumedMandateContribution;
    if (entrepreneurBase !== undefined) {
        const kind = year === 1995 ? 'primary-sole-proprietor' : year === 1996 ? 'primary-company-member' : undefined;
        const regime = kind ? ordinaryRegimeForYear(year, kind) : undefined;
        if (
            !regime ||
            input.capAlreadyApplied !== true ||
            input.capDays !== undefined ||
            daily === null ||
            !Number.isSafeInteger(entrepreneurBase) ||
            entrepreneurBase <= 0 ||
            entrepreneurBase > regular ||
            exempt ||
            insured.length ||
            synthetic ||
            mandateBase !== undefined ||
            (year === 1995 && (entrepreneurBase !== regular || bonus))
        )
            throw new RangeError('Unsupported assumed early entrepreneur scenario');
        const afterContributions = roundProduct(entrepreneurBase, 1000 - regime.rateTenths, 1000);
        assumedEarlyEntrepreneurContribution = {
            gross: entrepreneurBase,
            rate: regime.rateTenths / 10,
            afterContributions,
            contributions: entrepreneurBase - afterContributions,
        };
    }
    let assumedHistoricalContribution:
        | (NonNullable<typeof assumedMandateContribution> & {
              kind: NonNullable<AnnualEarnings['assumedHistoricalRegime']>;
          })
        | undefined;
    const historicalKind = input.assumedHistoricalRegime;
    const partialWindow = input.assumedHistoricalPartialWindow;
    if (partialWindow !== undefined && historicalKind === undefined)
        throw new RangeError('Unexpected assumed historical partial window');
    if (historicalKind !== undefined) {
        const regime =
            historicalKind === 'standard-entrepreneur' || historicalKind === 'standard-insured-mandate'
                ? ordinaryRegimeForYear(year, historicalKind)
                : undefined;
        const fullYear = regime?.from === `${year}-01-01` && regime.to === `${year}-12-31`;
        const partialValid =
            (partialWindow === '2009-H1' &&
                year === 2009 &&
                historicalKind === 'standard-entrepreneur' &&
                regime?.from === '2009-01-01' &&
                regime.to === '2009-06-30') ||
            (partialWindow === '2010-after-jan10' &&
                year === 2010 &&
                historicalKind === 'standard-insured-mandate' &&
                regime?.from === '2010-01-11' &&
                regime.to === '2010-12-31');
        const shared = historicalKind === 'standard-sequential-nonemployee';
        const rateTenths = shared ? sharedHistoricalNonemployeeRateTenths(year) : regime?.rateTenths;
        const windowValid = shared
            ? partialWindow === undefined && rateTenths !== undefined
            : partialWindow === undefined
              ? fullYear
              : partialValid &&
                regime !== undefined &&
                actualDays <= (Date.parse(regime.to) - Date.parse(regime.from)) / 86400000 + 1;
        if (
            year < 1997 ||
            year > 2012 ||
            rateTenths === undefined ||
            !windowValid ||
            rateTenths === Math.round(rate * 10) ||
            daily === null ||
            input.capAlreadyApplied !== true ||
            input.capDays !== undefined ||
            !regular ||
            bonus ||
            exempt ||
            insured.length ||
            synthetic ||
            mandateBase !== undefined ||
            entrepreneurBase !== undefined
        )
            throw new RangeError('Unsupported assumed historical reported base');
        const afterContributions = roundProduct(regular, 1000 - rateTenths, 1000);
        assumedHistoricalContribution = {
            kind: historicalKind,
            gross: regular,
            rate: rateTenths / 10,
            afterContributions,
            contributions: regular - afterContributions,
        };
    }
    const sequentialMandateBase = input.assumedSequentialHistoricalMandateBase;
    let assumedSequentialHistoricalContributions:
        | readonly (NonNullable<typeof assumedMandateContribution> & {
              kind: 'standard-entrepreneur' | 'standard-insured-mandate';
          })[]
        | undefined;
    if (sequentialMandateBase !== undefined) {
        const pair = sequentialHistoricalDifferentRateRegimes(year);
        if (
            !pair ||
            daily === null ||
            input.capAlreadyApplied !== true ||
            input.capDays !== undefined ||
            !Number.isSafeInteger(sequentialMandateBase) ||
            sequentialMandateBase <= 0 ||
            sequentialMandateBase >= regular ||
            actualDays < 2 ||
            bonus ||
            exempt ||
            insured.length ||
            synthetic ||
            mandateBase !== undefined ||
            entrepreneurBase !== undefined ||
            historicalKind !== undefined ||
            partialWindow !== undefined
        )
            throw new RangeError('Unsupported assumed sequential historical components');
        // Aggregate each distinct regime before rounding, then combine for ONE
        // annual tax calculation. No invented reviewed payment confirmation.
        const component = (
            kind: 'standard-entrepreneur' | 'standard-insured-mandate',
            gross: number,
            rateTenths: number,
        ) => {
            const afterContributions = roundProduct(gross, 1000 - rateTenths, 1000);
            return {
                kind,
                gross,
                rate: rateTenths / 10,
                afterContributions,
                contributions: gross - afterContributions,
            };
        };
        assumedSequentialHistoricalContributions = [
            component('standard-entrepreneur', regular - sequentialMandateBase, pair.entrepreneur.rateTenths),
            component('standard-insured-mandate', sequentialMandateBase, pair.mandate.rateTenths),
        ];
    }
    const ekhoBase = input.assumedEkhoBase;
    let assumedEkhoContribution:
        | { originalBase: number; gross: number; rate: number; afterContributions: number; contributions: number }
        | undefined;
    if (ekhoBase !== undefined) {
        money(ekhoBase);
        const regime = ekhoRegime(year);
        if (!regime) throw new RangeError('Unsupported assumed EKHO scenario');
        const gross = roundProduct(ekhoBase, regime.grossPercent, 100);
        const cappedEkho =
            year <= 2012 &&
            input.capAlreadyApplied === true &&
            ceiling !== null &&
            ekhoBase <= regime.capDivisor * (ceiling - (regular - gross - (efoOutsideCap ?? 0) + bonus));
        if (
            !gross ||
            gross >= regular ||
            exempt ||
            insured.length ||
            synthetic ||
            (year <= 2012 ? !cappedEkho : input.capAlreadyApplied !== undefined) ||
            (!cappedMixed && input.capDays !== undefined) ||
            (mandateBase !== undefined &&
                !(
                    ((cappedMixed && composedHistorical) ||
                        (year === 2011 && input.assumedMandatePeriod === '2011-2012-concurrent-standard') ||
                        composedMandate ||
                        composedH1) &&
                    mandateBase + gross + (efoOutsideCap ?? 0) < regular
                )) ||
            entrepreneurBase !== undefined ||
            historicalKind !== undefined ||
            sequentialMandateBase !== undefined
        )
            throw new RangeError('Unsupported assumed EKHO scenario');
        const afterContributions = roundProduct(gross, 1000 - regime.deductionTenths, 1000);
        assumedEkhoContribution = {
            originalBase: ekhoBase,
            gross,
            rate: regime.deductionTenths / 10,
            afterContributions,
            contributions: gross - afterContributions,
        };
    }
    if (cappedMixed && regular - (efoOutsideCap ?? 0) - (mandateBase ?? 0) - (assumedEkhoContribution?.gross ?? 0) <= 0)
        throw new RangeError('Capped mixed regime requires ordinary earnings');
    const supplementAfterContributions = reduced(synthetic?.gross ?? 0);
    const R =
            (assumedSequentialHistoricalContributions?.reduce((sum, c) => sum + c.afterContributions, 0) ??
                assumedHistoricalContribution?.afterContributions ??
                reduced(
                    regular - (mandateBase ?? 0) - (entrepreneurBase ?? 0) - (assumedEkhoContribution?.gross ?? 0),
                )) +
            (assumedEkhoContribution?.afterContributions ?? 0) +
            (assumedMandateContribution?.afterContributions ?? 0) +
            (assumedEarlyEntrepreneurContribution?.afterContributions ?? 0) +
            supplementAfterContributions +
            insured.reduce((sum, c) => sum + c.afterContributions, 0),
        B = reduced(bonus),
        E = reduced(exempt);
    const { annualised, supplement, taxBase, taxBeforeCredit, credit, annualTax, tax } = annualNotionalTax(
        year,
        days,
        R,
        B,
    );
    const net = R + B + E - tax;
    if (net < 0) throw new RangeError('Unsupported negative net earnings');
    const factor = rules.factorThousandths(year);
    return {
        year,
        days,
        actualDays,
        minimumWageGross: synthetic?.gross ?? 0,
        minimumWageDays: synthetic?.days ?? 0,
        supplementAfterContributions,
        ceiling,
        eligibleGross: regular + bonus + exempt + insuredGross + (synthetic?.gross ?? 0),
        contributionRate: rate,
        ...(assumedEkhoContribution ? { assumedEkhoContribution } : {}),
        ...(assumedMandateContribution ? { assumedMandateContribution } : {}),
        ...(assumedEarlyEntrepreneurContribution ? { assumedEarlyEntrepreneurContribution } : {}),
        ...(assumedHistoricalContribution ? { assumedHistoricalContribution } : {}),
        ...(assumedSequentialHistoricalContributions ? { assumedSequentialHistoricalContributions } : {}),
        ordinaryInsuredContribution: insured.length === 1 ? insured[0] : undefined,
        ordinaryInsuredContributions: insured,
        regularAfterContributions: R,
        bonusAfterContributions: B,
        exemptAfterContributions: E,
        annualised,
        supplement,
        taxBase,
        taxBeforeCredit,
        credit,
        annualTax,
        tax,
        net,
        factorThousandths: factor,
        valorised: roundProduct(net, factor, 1000),
    };
}
