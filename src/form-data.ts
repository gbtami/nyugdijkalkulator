import { aggregateEarlyCeilings, type EarlyCeilingPeriod } from './early-ceilings.js';
import {
    ordinaryInsuredContribution,
    ordinaryRegimeForYear,
    type OrdinaryIncomeKind,
    type ReviewedOrdinaryIncome,
} from './ordinary-insured-contributions.js';
import { netEarnings } from './net-earnings.js';
import { calculatePension, type PensionInput, type PensionRow } from './pension.js';

const DAY = 86_400_000;
const MONTH_LABELS = [
    'jan.',
    'febr.',
    'márc.',
    'ápr.',
    'máj.',
    'jún.',
    'júl.',
    'aug.',
    'szept.',
    'okt.',
    'nov.',
    'dec.',
] as const;
export const FIRST_YEAR = 1988;
export const AWARD_YEAR = 2026;
export const DEMO_DATE = '2026-12-01';
export interface OrdinaryIncomeFields {
    /** Required when more than one regime is supported for the year. */
    kind?: OrdinaryIncomeKind | '';
    gross: string;
    paymentFrom: string;
    paymentTo: string;
    capDays: string;
    confirmed: boolean;
}
export function ordinaryFieldsPresent(value: OrdinaryIncomeFields | undefined): boolean {
    return (
        !!value &&
        (value.confirmed ||
            !!value.kind ||
            [value.gross, value.paymentFrom, value.paymentTo, value.capDays].some((v) => v.trim() !== ''))
    );
}
export interface RowFields {
    year: number;
    regular: string;
    bonus: string;
    exempt: string;
    days: string;
    capConfirmed: boolean;
    ordinaryIncome?: OrdinaryIncomeFields;
    /** A distinct second regime; shared ceiling days belong to the first slot. */
    additionalOrdinaryIncome?: OrdinaryIncomeFields;
    /** Alternative to independently checked annual amounts; never combine the two modes. */
    earlyPeriods?: readonly EarlyPeriodFields[];
}
export function rowHasOrdinaryIncome(row: RowFields): boolean {
    return ordinaryFieldsPresent(row.ordinaryIncome) || ordinaryFieldsPresent(row.additionalOrdinaryIncome);
}
export interface EarlyPeriodFields {
    period: EarlyCeilingPeriod['period'];
    regular: string;
    bonus: string;
    days: string;
}
export function earlyPeriodDefinitions(year: 1992 | 1993) {
    const months = Array.from({ length: year === 1992 ? 12 : 2 }, (_, i) => ({
        period: (i + 1) as EarlyCeilingPeriod['period'],
        label: MONTH_LABELS[i]! as string,
        maxDays: new Date(Date.UTC(year, i + 1, 0)).getUTCDate(),
        ceiling: year === 1992 && i < 2 ? null : 75000,
    }));
    if (year === 1993) months.push({ period: 'march-december', label: 'márc.–dec.', maxDays: 306, ceiling: 2500 });
    return months;
}
export function earlyFieldId(year: number, period: EarlyCeilingPeriod['period'], key: string) {
    return `${key}-${year}-${period}`;
}
export interface FormFields {
    start: string;
    years: string;
    days: string;
    reduced: boolean;
    amountYears: string;
    amountDays: string;
    rows: readonly RowFields[];
    confirmed: boolean;
}
export class FormError extends Error {
    constructor(
        message: string,
        readonly field: string,
    ) {
        super(message);
    }
}
export function parseInteger(
    value: string,
    label: string,
    field: string,
    min: number,
    max: number,
    blankZero = false,
): number {
    // Allow ordinary Hungarian digit grouping (space, NBSP, narrow NBSP), not decimal fractions.
    const raw = value.trim();
    if (!raw && blankZero) return 0;
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:[ \u00a0\u202f][0-9]{3})+)$/.test(raw))
        throw new FormError(`${label}: egész számot adjon meg.`, field);
    const n = Number(raw.replace(/[ \u00a0\u202f]/g, ''));
    if (!Number.isSafeInteger(n) || n < min || n > max)
        throw new FormError(`${label}: ${min} és ${max} közötti érték szükséges.`, field);
    return n;
}
export function validStart(start: string): boolean {
    return (
        /^2026-\d{2}-\d{2}$/.test(start) &&
        Number.isFinite(Date.parse(start)) &&
        new Date(start).toISOString().slice(0, 10) === start
    );
}
export function availableDays(year: number, start: string): number {
    if (!validStart(start)) return 0;
    return Math.max(0, (Math.min(Date.parse(start), Date.UTC(year + 1, 0, 1)) - Date.UTC(year, 0, 1)) / DAY);
}
export function emptyRows(): RowFields[] {
    return Array.from({ length: AWARD_YEAR - FIRST_YEAR + 1 }, (_, i) => ({
        year: FIRST_YEAR + i,
        regular: '',
        bonus: '',
        exempt: '',
        days: '',
        capConfirmed: false,
    }));
}
export function demoFields(): FormFields {
    // Same synthetic earnings history as the independently verified service-40 scenario.
    return {
        start: DEMO_DATE,
        years: '40',
        days: '0',
        reduced: false,
        amountYears: '',
        amountDays: '',
        confirmed: false,
        rows: emptyRows().map((r) =>
            r.year >= 2006 && r.year <= 2025
                ? { ...r, regular: '3600000', days: String(availableDays(r.year, DEMO_DATE)) }
                : r,
        ),
    };
}
export function toPensionInput(fields: FormFields): PensionInput {
    if (!validStart(fields.start)) throw new FormError('2026. évi nyugdíjkezdő napot adjon meg.', 'start');
    const serviceDays =
        parseInteger(fields.years, 'Szolgálati idő (év)', 'years', 15, 82) * 365 +
        parseInteger(fields.days, 'További napok', 'days', 0, 364, true);
    if (serviceDays > 30000) throw new FormError('A szolgálati idő legfeljebb 30 000 nap lehet.', 'years');
    const amountServiceDays = fields.reduced
        ? parseInteger(fields.amountYears, 'Számításhoz elismert évek', 'amount-years', 0, 82) * 365 +
          parseInteger(fields.amountDays, 'Számításhoz elismert további napok', 'amount-days', 0, 364, true)
        : serviceDays;
    if (amountServiceDays < 1)
        throw new FormError('Az összeghez legalább egy nap szolgálati idő szükséges.', 'amount-years');
    if (amountServiceDays > serviceDays)
        throw new FormError(
            'Az összeghez figyelembe vett szolgálati idő nem lehet hosszabb a teljes szolgálati időnél.',
            'amount-years',
        );
    const earnings: PensionRow[] = [];
    const seen = new Set<number>();
    for (const r of fields.rows) {
        if (!Number.isInteger(r.year) || r.year < FIRST_YEAR || r.year > AWARD_YEAR || seen.has(r.year))
            throw new FormError('Érvénytelen vagy ismétlődő év.', 'earnings');
        seen.add(r.year);
        if (r.earlyPeriods !== undefined) {
            if (
                (r.year !== 1992 && r.year !== 1993) ||
                r.capConfirmed ||
                rowHasOrdinaryIncome(r) ||
                [r.regular, r.bonus, r.exempt, r.days].some((v) => v.trim())
            ) {
                throw new FormError('A részletes és az ellenőrzött éves adatok nem keverhetők.', `mode-${r.year}`);
            }
            const definitions = earlyPeriodDefinitions(r.year);
            const periods: EarlyCeilingPeriod[] = [];
            const seenPeriods = new Set<EarlyCeilingPeriod['period']>();
            for (const p of r.earlyPeriods) {
                const def = definitions.find((d) => d.period === p.period);
                if (!def || seenPeriods.has(p.period))
                    throw new FormError('Érvénytelen vagy ismétlődő időszak.', `mode-${r.year}`);
                seenPeriods.add(p.period);
                const id = (key: string) => earlyFieldId(r.year, p.period, key);
                const label = `${r.year}. ${def.label}`;
                const regular = parseInteger(p.regular, `${label}, kereset`, id('regular'), 0, 1e12, true);
                const bonus = parseInteger(p.bonus, `${label}, jutalom`, id('bonus'), 0, 1e12, true);
                const days = parseInteger(p.days, `${label}, osztónapok`, id('days'), 0, def.maxDays, true);
                if (!regular && !bonus && !days) continue;
                if (!days || !(regular || bonus))
                    throw new FormError(
                        `${label}: kereset és osztónap egyaránt szükséges.`,
                        id(!days ? 'days' : 'regular'),
                    );
                if (typeof p.period === 'number' && def.ceiling !== null && days !== def.maxDays)
                    throw new FormError(
                        `${label}: a havi felső határ időszakában csak teljes hónap adható meg. Tört hónaphoz ellenőrzött éves adat szükséges.`,
                        id('days'),
                    );
                const cap = p.period === 'march-december' ? 2500 * days : def.ceiling;
                if (cap !== null && bonus && regular + bonus > cap)
                    throw new FormError(
                        `${label}: a felső határt meghaladó, jutalmat is tartalmazó keresethez ellenőrzött éves adat szükséges.`,
                        id('bonus'),
                    );
                periods.push({ period: p.period, regular, bonus, days });
            }
            if (periods.length) earnings.push(aggregateEarlyCeilings(r.year, periods).earnings);
            continue;
        }
        const label = `${r.year}. év`;
        const regular = parseInteger(r.regular, `${label}, kereset`, `regular-${r.year}`, 0, 1e12, true);
        const bonus = parseInteger(r.bonus, `${label}, jutalom`, `bonus-${r.year}`, 0, 1e12, true);
        const exempt = parseInteger(
            r.exempt,
            `${label}, adómentes kereset`,
            `exempt-${r.year}`,
            0,
            r.year <= 1990 ? 1e12 : 0,
            true,
        );
        const days = parseInteger(
            r.days,
            `${label}, osztónapok`,
            `days-${r.year}`,
            0,
            availableDays(r.year, fields.start),
            true,
        );
        const components: ReviewedOrdinaryIncome[] = [];
        let capDays: number | undefined;
        const slots = [r.ordinaryIncome, r.additionalOrdinaryIncome];
        if (ordinaryFieldsPresent(slots[1]) && !ordinaryFieldsPresent(slots[0]))
            throw new FormError(`${label}: először az első jövedelmet töltse ki.`, `insured-gross-${r.year}`);
        for (const [index, o] of slots.entries()) {
            if (!o || !ordinaryFieldsPresent(o)) continue;
            const suffix = index === 0 ? String(r.year) : `extra-${r.year}`;
            const kind = ordinaryRegimeForYear(r.year, o.kind || undefined)?.kind,
                field = `insured-gross-${suffix}`;
            if (!kind)
                throw new FormError(`${label}: válassza ki a támogatott járulékszabályt.`, `insured-kind-${suffix}`);
            if (!o.confirmed)
                throw new FormError(
                    `${label}: a jövedelem jogcímét, járulékalapot, fizetési időszakot és napokat külön ellenőrizze.`,
                    `insured-confirmed-${suffix}`,
                );
            const component: ReviewedOrdinaryIncome = {
                kind,
                gross: parseInteger(o.gross, `${label}, jövedelemalap`, field, 1, 1e12),
                paymentFrom: o.paymentFrom,
                paymentTo: o.paymentTo,
                regimeConfirmed: true,
            };
            if (o.paymentTo >= fields.start)
                throw new FormError(
                    `${label}: a fizetési időszak vége legyen a nyugdíj kezdőnapja előtt.`,
                    `insured-paymentTo-${suffix}`,
                );
            if (index === 0 && r.year <= 2012)
                capDays = parseInteger(
                    o.capDays,
                    `${label}, plafonhoz tartozó napok`,
                    `insured-capDays-${suffix}`,
                    1,
                    availableDays(r.year, fields.start),
                );
            else if (o.capDays.trim())
                throw new FormError(
                    `${label}: csak az első jövedelemhez adható meg az együttes plafon napjainak száma.`,
                    `insured-capDays-${r.year}`,
                );
            if (components.some((c) => c.kind === kind))
                throw new FormError(
                    `${label}: azonos járulékszabályhoz egy ellenőrzött összeg szükséges.`,
                    `insured-kind-${suffix}`,
                );
            try {
                ordinaryInsuredContribution(component);
            } catch {
                throw new FormError(`${label}: a fizetési időszak nem támogatott.`, `insured-paymentFrom-${suffix}`);
            }
            components.push(component);
        }
        if (!regular && !bonus && !exempt && !days && !components.length) continue;
        if (!days || !(regular || bonus || exempt || components.length))
            throw new FormError(
                `${label}: kereset és osztónap egyaránt szükséges.`,
                !days ? `days-${r.year}` : `regular-${r.year}`,
            );
        if (r.year >= 1992 && r.year <= 1993 && !r.capConfirmed)
            throw new FormError(
                `${label}: a járulékfizetési felsőhatár szerint már ellenőrzött éves kereset szükséges.`,
                `mode-${r.year}`,
            );
        const row: PensionRow = {
            year: r.year,
            regular,
            bonus,
            exempt,
            days,
            ...(r.year >= 1992 && r.year <= 1993 ? { capAlreadyApplied: true } : {}),
            ...(components.length ? { capDays, capAlreadyApplied: true } : {}),
            ...(components.length === 1
                ? { ordinaryInsuredIncome: components[0]! }
                : components.length > 1
                  ? { ordinaryInsuredIncomes: components, ordinaryAggregationConfirmed: true as const }
                  : {}),
        };
        if (components.length) {
            try {
                netEarnings(row);
            } catch {
                throw new FormError(
                    `${label}: az együttes kereset vagy a járulékalap adatai nem megfelelőek.`,
                    r.year <= 2012 ? `insured-capDays-${r.year}` : `insured-gross-${r.year}`,
                );
            }
        }
        earnings.push(row);
    }
    if (!earnings.length) throw new FormError('Legalább egy kereseti évet töltsön ki.', 'regular-1988');
    const required = Math.ceil(
        Math.min(serviceDays, (Date.parse(fields.start) - Date.UTC(FIRST_YEAR, 0, 1)) / DAY) / 2,
    );
    const actualDays = earnings.reduce((n, r) => n + r.days, 0);
    if (actualDays > serviceDays)
        throw new FormError(
            `A megadott ${actualDays} kereseti nap meghaladja a teljes, ${serviceDays} napos szolgálati időt. Ellenőrizze a szolgálati időt és az éves osztónapokat.`,
            'years',
        );
    if (actualDays < required)
        throw new FormError(
            `Legalább ${required} osztónap szükséges. A hiányzó keresetek pótlása ebben a felületben még nem érhető el.`,
            'earnings',
        );
    if (!fields.confirmed) throw new FormError('Erősítse meg a tesztadatok és a számítás feltételeit.', 'confirmed');
    return {
        start: fields.start,
        historyConfirmed: true,
        serviceDays,
        amountServiceDays,
        pensionType: serviceDays >= 20 * 365 ? 'full' : 'partial',
        delayDays: 0,
        earnings,
    };
}
export function calculateForm(fields: FormFields) {
    return calculatePension(toPensionInput(fields));
}
