import { monthlyFloorComponent } from './ordinary-money.js';
import { supportedSickness } from './sickness-evidence.js';
import { minimumWage } from '../historical.js';
import type { PensionRow } from '../pension.js';
import type { RegistryReview } from './annual-review.js';
import { sourceRecordsForYear } from './source-records.js';

const DAY = 86400000;
export interface ProportionalServiceTrace {
    gross: number;
    minimumWageTotal: number;
    months: number;
    /** Recognised days before proportional reduction; excludes unpaid leave. */
    insuredDays: number;
    amountDays: number;
    /** Present for partial months or explicitly identified absences. */
    paidPeriod?: { days: number; partialMonthDays: number; sicknessDays: number; amountDays: number };
}
interface Period {
    start: string;
    end: string;
}
function validInterval(start: string, end: string): boolean {
    const a = Date.parse(start),
        b = Date.parse(end);
    return (
        Number.isFinite(a) &&
        Number.isFinite(b) &&
        a <= b &&
        new Date(a).toISOString().slice(0, 10) === start &&
        new Date(b).toISOString().slice(0, 10) === end &&
        start.slice(0, 4) === end.slice(0, 4)
    );
}

/** Vhr 56(1)–(2), single-year insurance, with independently identified fully
 * recognised non-contributory sickness days and non-recognised unpaid leave.
 * insuredDays excludes unpaid leave, so reductions apply to recognised days.
 * Full paid months use the monthly minimum; other paid days use 1/30. Keep the denominator in thirtieths of HUF
 * for exact arithmetic, rounding only the resulting day count upward. */
export function proportionalPeriodService(
    start: string,
    end: string,
    gross: number,
    sickness: readonly Period[] = [],
    unpaidLeave: readonly Period[] = [],
): ProportionalServiceTrace | undefined {
    if (!validInterval(start, end) || !Number.isSafeInteger(gross) || gross <= 0 || gross > 1e12) return;
    const year = Number(start.slice(0, 4));
    // Tny 39 reaches back to 1997 for the supported 2026 award.
    // The arithmetic accepts an already established base, including 2020.
    // PDF wage-to-base assumptions are guarded separately below.
    if (year < 1997 || year > 2026) return;
    const a = Date.parse(start),
        b = Date.parse(end),
        excluded = new Set<number>();
    for (const period of [...sickness, ...unpaidLeave]) {
        if (!validInterval(period.start, period.end) || period.start < start || period.end > end) return;
        for (let d = Date.parse(period.start); d <= Date.parse(period.end); d += DAY) {
            if (excluded.has(d)) return; // do not infer ownership of duplicate exclusions
            excluded.add(d);
        }
    }
    const unpaidDays = unpaidLeave.reduce((n, p) => n + (Date.parse(p.end) - Date.parse(p.start)) / DAY + 1, 0);
    let minimumThirtieths = 0,
        months = 0,
        partialMonthDays = 0;
    for (let m = new Date(a).getUTCMonth(); m <= new Date(b).getUTCMonth(); m++) {
        const first = Date.UTC(year, m, 1),
            next = Date.UTC(year, m + 1, 1);
        let paid = 0;
        for (let d = Math.max(first, a); d < Math.min(next, b + DAY); d += DAY) if (!excluded.has(d)) paid++;
        const minimum = minimumWage(new Date(first).toISOString().slice(0, 10));
        if (paid === (next - first) / DAY) {
            minimumThirtieths += minimum * 30;
            months++;
        } else {
            minimumThirtieths += minimum * paid;
            partialMonthDays += paid;
        }
    }
    const calendarDays = (b - a) / DAY + 1,
        insuredDays = calendarDays - unpaidDays,
        paidDays = calendarDays - excluded.size;
    const sicknessDays = excluded.size - unpaidDays;
    if (!paidDays || !minimumThirtieths) return;
    const denominator = BigInt(minimumThirtieths),
        numerator = BigInt(gross) * 30n;
    const amountPaidDays =
        numerator >= denominator ? paidDays : Number((numerator * BigInt(paidDays) + denominator - 1n) / denominator);
    return {
        gross,
        minimumWageTotal: minimumThirtieths / 30,
        months,
        insuredDays,
        amountDays: amountPaidDays + sicknessDays,
        ...(partialMonthDays || excluded.size
            ? { paidPeriod: { days: paidDays, partialMonthDays, sicknessDays, amountDays: amountPaidDays } }
            : {}),
    };
}

/** Whole-month convenience API; the partial-period calculation is separate. */
export function wholeMonthService(start: string, end: string, gross: number): ProportionalServiceTrace | undefined {
    if (
        !validInterval(start, end) ||
        new Date(start).getUTCDate() !== 1 ||
        new Date(Date.parse(end) + DAY).getUTCDate() !== 1
    )
        return;
    return proportionalPeriodService(start, end, gross);
}

/** Single-month scenario only: Tbj 27(2)–(3), 104(7), Tny 22(1)(h).
 * Assume ordinary non-exempt employment, regular earnings are the complete
 * monthly pre-floor base, and the reported period corresponds to that month.
 * Do not distribute annual earnings between months. */
export interface ContributionFloorTrace {
    month: string;
    reportedWage: number;
    floor: number;
    pensionBase: number;
    service: ProportionalServiceTrace;
}
export function assumedContributionFloor(review: RegistryReview, row: PensionRow): ContributionFloorTrace | undefined {
    const match = matchedEmployee(review, row);
    if (!match) return;
    const { i, e, absences } = match;
    if (e.start < '2020-09-01' || absences.length || e.start.slice(0, 7) !== e.end.slice(0, 7)) return;
    const original = wholeMonthService(e.start, e.end, row.regular);
    if (!original || original.insuredDays !== i.recognisedDays || original.insuredDays !== row.days) return;
    const component = monthlyFloorComponent(e, row.regular);
    if (!component) return;
    const { floor, pensionBase } = component;
    const service = wholeMonthService(e.start, e.end, pensionBase)!;
    return { month: e.start.slice(0, 7), reportedWage: row.regular, floor, pensionBase, service };
}

/** PDF assumption: a low regular wage is the pension base and the relationship
 * is subject to Tny 39 (not exempt full-time/training employment). Only exact,
 * unambiguous sickness labels in fully recognised insurance may be added back.
 * Generic unpaid days or other record shapes retain the earlier fallback. */
function matchedEmployee(review: RegistryReview, row: PensionRow) {
    const { insurance, earnings } = sourceRecordsForYear(review, row.year);
    const wages = earnings.filter((e) => e.category === 'employee'),
        absences = earnings.filter((e) => e.category === 'unpaid');
    if (insurance.length !== 1 || wages.length !== 1 || wages.length + absences.length !== earnings.length) return;
    const i = insurance[0]!,
        e = wages[0]!;
    if (
        i.category !== 'employee' ||
        i.start !== e.start ||
        i.end !== e.end ||
        e.start.slice(0, 4) !== String(row.year) ||
        e.end >= review.start ||
        e.regular !== row.regular ||
        row.bonus !== 0 ||
        row.exempt !== 0 ||
        [e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus, e.contributionBase, e.unpaidDays].some(
            (v) => v !== null && v !== 0,
        )
    )
        return;
    if (
        absences.some(
            (a) =>
                !supportedSickness(a) ||
                a.unpaidDays !== (Date.parse(a.end) - Date.parse(a.start)) / DAY + 1 ||
                [
                    a.regular,
                    a.bonus,
                    a.profitShare,
                    a.exemptRegular,
                    a.exemptBonus,
                    a.contributionBase,
                    a.paidPensionContribution,
                ].some((v) => v !== null && v !== 0),
        )
    )
        return;
    return { i, e, absences };
}

export function assumedProportionalService(
    review: RegistryReview,
    row: PensionRow,
): ProportionalServiceTrace | undefined {
    const match = matchedEmployee(review, row);
    if (!match) return;
    const { i, e, absences } = match;
    // Late 2020 remains on the earlier fallback unless the monthly floor
    // scenario is separately prepared. Multi-month later years retain the
    // explicitly disclosed wage-as-base assumption, not a computed floor.
    if (row.year === 2020 && e.end >= '2020-09-01') return;
    const trace = proportionalPeriodService(e.start, e.end, row.regular, absences);
    if (
        !trace ||
        trace.insuredDays !== i.recognisedDays ||
        (trace.paidPeriod?.days ?? trace.insuredDays) !== row.days ||
        trace.amountDays === trace.insuredDays
    )
        return;
    return trace;
}

/** Phases 92/140/141/142/143: a single, exactly matched, fully recognised ordinary mandate.
 * Caller must already have prepared the complete reported-base year. Do not
 * infer insurance eligibility or apportion a base across different periods. */
export function assumedMandateService(review: RegistryReview, row: PensionRow): ProportionalServiceTrace | undefined {
    // Amount-service reference is independent of the 2010 netting transition.
    // 1997: old T. 10(3)(b), 54(6), 1996 LXXXVII 27(3); see SRV-23.
    // 1998: 223/1997 §§2(1),3(1)–(2); general reference only (SRV-24).
    // Ordinary mandates are outside the employee/long-term mandate floor.
    // 2026: Tbj 6(1)(f) excludes the separately registered (l) category.
    // Only the existing exact ordinary label qualifies (SRV-25); no inference
    // of registration from duration or income. Explicit long-term remains unsupported.
    if (row.year < 1997 || row.year > 2026) return;
    const { insurance, earnings } = sourceRecordsForYear(review, row.year);
    if (insurance.length !== 1 || earnings.length !== 1) return;
    const i = insurance[0]!,
        w = earnings[0]!;
    if (
        i.category !== 'contractor' ||
        w.category !== 'contractor' ||
        i.start !== w.start ||
        i.end !== w.end ||
        w.start.slice(0, 4) !== String(row.year) ||
        w.end >= review.start ||
        w.contributionBase !== row.regular ||
        row.bonus !== 0 ||
        row.exempt !== 0 ||
        [i, w].some(
            (r) =>
                r.benefitKind ||
                r.ekhoEvidence ||
                r.kataEvidence ||
                r.agriculturalProducerEvidence ||
                r.agriculturalCooperativeEvidence ||
                r.cooperativeEvidence ||
                r.casualEmploymentEvidence ||
                r.paidSickLeaveEvidence ||
                r.passiveSicknessBenefit ||
                r.sicknessBenefit ||
                r.accidentSicknessBenefit ||
                r.childCareSicknessBenefit ||
                r.unpaidLeave,
        ) ||
        [w.regular, w.bonus, w.profitShare, w.exemptRegular, w.exemptBonus, w.unpaidDays].some(
            (v) => v !== null && v !== 0,
        )
    )
        return;
    const t = proportionalPeriodService(w.start, w.end, row.regular);
    if (!t || t.insuredDays !== i.recognisedDays || t.insuredDays !== row.days) return;
    // Conservative plausibility check, not a monthly insurance eligibility test.
    // In 1997 in particular this is not a claimed statutory 30% threshold.
    // A lower aggregate may indicate special rules or missing evidence.
    if (row.regular * 100 < Math.round(t.minimumWageTotal * 30)) return;
    return t;
}

export interface SequentialServiceTrace {
    insuredDays: number;
    amountDays: number;
    periods: readonly {
        category: 'employee' | 'contractor';
        start: string;
        end: string;
        service: ProportionalServiceTrace;
    }[];
}

/** Phase 139: one complete, distinct relationship of each kind. Calculate
 * separately, not from pooled earnings (a high wage must not offset a low
 * mandate base). The caller has already accepted the disjoint capped baseline.
 * Ordinary minimum and applicability assumptions are shared with SRV-01/13. */
export function assumedSequentialWageMandateService(
    review: RegistryReview,
    row: PensionRow,
): SequentialServiceTrace | undefined {
    if (row.year < 1999 || row.year > 2012 || row.year === 2010 || row.bonus !== 0 || row.exempt !== 0) return;
    const { insurance, earnings } = sourceRecordsForYear(review, row.year);
    if (insurance.length !== 2 || earnings.length !== 2) return;
    const periods: SequentialServiceTrace['periods'][number][] = [];
    for (const category of ['employee', 'contractor'] as const) {
        const ins = insurance.filter((r) => r.category === category),
            earn = earnings.filter((r) => r.category === category);
        if (ins.length !== 1 || earn.length !== 1) return;
        const i = ins[0]!,
            e = earn[0]!;
        if (
            i.start !== e.start ||
            i.end !== e.end ||
            e.start.slice(0, 4) !== String(row.year) ||
            e.end >= review.start ||
            [i, e].some(
                (r) =>
                    r.benefitKind ||
                    r.ekhoEvidence ||
                    r.kataEvidence ||
                    r.agriculturalProducerEvidence ||
                    r.agriculturalCooperativeEvidence ||
                    r.cooperativeEvidence ||
                    r.casualEmploymentEvidence ||
                    r.paidSickLeaveEvidence ||
                    r.passiveSicknessBenefit ||
                    r.sicknessBenefit ||
                    r.accidentSicknessBenefit ||
                    r.childCareSicknessBenefit ||
                    r.unpaidLeave,
            ) ||
            [
                e.bonus,
                e.profitShare,
                e.exemptRegular,
                e.exemptBonus,
                e.unpaidDays,
                category === 'employee' ? e.contributionBase : e.regular,
            ].some((v) => v !== null && v !== 0)
        )
            return;
        const gross = category === 'employee' ? e.regular : e.contributionBase;
        if (gross === null) return;
        const service = proportionalPeriodService(e.start, e.end, gross);
        if (!service || service.insuredDays !== i.recognisedDays) return;
        // Same conservative aggregate plausibility guard as SRV-13, not an
        // adjudication of historical monthly mandate insurance eligibility.
        if (category === 'contractor' && gross * 100 < Math.round(service.minimumWageTotal * 30)) return;
        periods.push({ category, start: e.start, end: e.end, service });
    }
    periods.sort((a, b) => a.start.localeCompare(b.start));
    if (periods[0]!.end >= periods[1]!.start) return;
    const insuredDays = periods.reduce((n, p) => n + p.service.insuredDays, 0);
    if (insuredDays !== row.days || periods.reduce((n, p) => n + p.service.gross, 0) !== row.regular) return;
    return { insuredDays, amountDays: periods.reduce((n, p) => n + p.service.amountDays, 0), periods };
}
