import type { IsolatedBenefitKind } from '../benefit-netting.js';
import { tableSeparators, verticalBands, columnGrid, type HorizontalRule, type VerticalRule } from './table-borders.js';
// Experimental geometry adapter. Not a legal earnings classifier or an importer into the form.
export interface TextRun {
    text: string;
    x: number;
    y: number;
    width: number;
}
export interface TextPage {
    page: number;
    width: number;
    runs: TextRun[];
    horizontalRules?: HorizontalRule[];
    verticalRules?: VerticalRule[];
}
export type CategoryHint =
    | 'employee'
    | 'self-employed'
    | 'company-member'
    | 'primary-company-member'
    | 'mixed-insured'
    | 'contractor'
    | 'long-term-mandate'
    | 'other-work'
    | 'agricultural-producer'
    | 'agricultural-cooperative'
    | 'casual-employment'
    | 'ekho'
    | 'unpaid'
    | 'passive-sickness'
    | 'conditional-benefit'
    | 'other'
    | 'ambiguous';
function benefitHint(label: string): IsolatedBenefitKind | undefined {
    switch (label) {
        case 'gyes':
        case 'gyermekgondozást segítő ellátás':
        case 'gyermekgondozási segély':
        case 'gyermekgondozási segély (gyes)':
            return 'gyes';
        case 'gyet':
        case 'gyermeknevelési támogatás':
            return 'gyet';
        case 'gyed':
        case 'gyermekgondozási díj':
            return 'gyed';
        case 'álláskeresési járadék':
            return 'jobseekerAllowance';
        case 'adóköteles munkanélküli ellátásban részesülő személy':
            return 'taxableUnemploymentBenefit';
        case 'munkanélküli járadékban, keresetpótló juttatásban részesülő':
            return 'unemploymentAllowanceOrEarningsReplacement';
        case 'munkanélküli ellátásban részesülő':
            return 'historicalUnemploymentBenefit';
        case 'munkanélküli járadék':
        case 'munkanélküli járadékban részesülő':
        case 'munkanélküli-járadék':
        case 'munkanélküli-járadékban részesülő':
            return 'unemploymentAllowance';
    }
}
export const benefitLabels: Record<IsolatedBenefitKind, string> = {
    gyes: 'GYES',
    gyet: 'GYET',
    gyed: 'GYED',
    jobseekerAllowance: 'Álláskeresési járadék',
    unemploymentAllowance: 'Munkanélküli járadék',
    historicalUnemploymentBenefit: 'Munkanélküli ellátás (pontos típus nem ismert)',
    unemploymentAllowanceOrEarningsReplacement: 'Munkanélküli járadék vagy keresetpótló juttatás',
    taxableUnemploymentBenefit: 'Adóköteles munkanélküli ellátás (pontos típus nem ismert)',
};
export type CooperativeSubtypeHint = 'employment' | 'enterprise-like';
export interface SourceRow {
    page: number;
    serial: number;
    start: string;
    end: string;
    category?: CategoryHint;
    benefitKind?: IsolatedBenefitKind;
    sicknessBenefit?: true;
    accidentSicknessBenefit?: true;
    childCareSicknessBenefit?: true;
    passiveSicknessBenefit?: true;
    unpaidLeave?: true;
    ekhoEvidence?: true;
    kataEvidence?: true;
    agriculturalProducerEvidence?: true;
    agriculturalCooperativeEvidence?: true;
    cooperativeEvidence?: true;
    cooperativeSubtype?: CooperativeSubtypeHint;
    casualEmploymentEvidence?: true;
    paidSickLeaveEvidence?: true;
}
export interface InsuranceRow extends SourceRow {
    recognisedDays: number;
    /** Separate historical workday count, not calendar service or divisor days. */ tenHourWorkdays?: number | null;
}
export interface EarningsRow extends SourceRow {
    unpaidDays: number | null;
    regular: number | null;
    bonus: number | null;
    profitShare: number | null;
    exemptRegular: number | null;
    exemptBonus: number | null;
    contributionBase: number | null;
    paidPensionContribution: number | null;
}
export interface ServiceStatement {
    start: string;
    end: string;
    years: number;
    days: number;
}
export interface LayoutResult {
    insurance: InsuranceRow[];
    earnings: EarningsRow[];
    issues: { page: number; code: string }[];
    // A single known layout is never evidence of legal completeness.
    requiresReview: true;
    serviceStatements?: ServiceStatement[];
    borderedRows?: number;
    columnRuledRows?: number;
    continuedRows?: number;
    headerlessPages?: number;
}
type Token = TextRun & { center: number; source: TextRun };
type Header = {
    kind: 'insurance' | 'earnings';
    top: number;
    bottom: number;
    columns: number[];
    end?: number;
    tenHourHeader?: Token[];
};
const folded = (s: string) => s.normalize('NFC').toLocaleLowerCase('hu-HU');
const serialHeader = (w: Token) => ['sorszám', 'sorsz.'].includes(folded(w.text));
const datePattern = /^\d{4}\.\d{2}\.\d{2}\.?$/;
function tokens(runs: TextRun[]): Token[] {
    return runs.flatMap((r) =>
        Array.from(r.text.normalize('NFC').matchAll(/\S+/gu), (m) => {
            const x = r.x + (r.width * m.index) / Math.max(1, r.text.length);
            const width = (r.width * m[0].length) / Math.max(1, r.text.length);
            return { text: m[0], x, y: r.y, width, center: x + width / 2, source: r };
        }),
    );
}
function headerAt(words: Token[], serial: Token, unit: number): Header | undefined {
    const nearby = words.filter((w) => Math.abs(w.y - serial.y) <= 43 * unit);
    const one = (text: string) => {
        const found = nearby.filter((w) => folded(w.text) === folded(text));
        return found.length === 1 ? found[0] : undefined;
    };
    const start = one('kezdete'),
        end = one('vége');
    if (!start || !end || !(serial.center < start.center && start.center < end.center)) return;
    const bottom = Math.max(start.y, end.y);
    const band = nearby.filter((w) => Math.abs(w.y - bottom) <= 2 * unit).sort((a, b) => a.center - b.center);
    const income = band.filter((w) => ['jövedelem', 'jutalom', 'részesedés'].includes(folded(w.text)));
    const base = one('Járulékalapot'),
        paid = one('Befizetett'),
        unpaid = one('Napok');
    const employers = nearby.filter((w) => folded(w.text) === 'foglalkoztató');
    if (
        income.map((w) => folded(w.text)).join(' ') === 'jövedelem jutalom részesedés jövedelem jutalom' &&
        base &&
        paid &&
        unpaid &&
        employers.length === 1
    ) {
        const employer = employers[0]!;
        const role = nearby.filter(
            (w) =>
                folded(w.text) === 'jogviszony' &&
                w.y <= bottom + 2 * unit &&
                w.center > employer.center &&
                w.center < income[0]!.center,
        );
        if (role.length !== 1) return;
        const columns = [serial, start, end, unpaid, employer, role[0]!, ...income, base, paid].map((w) => w.center);
        if (columns.some((c, i) => i > 0 && c <= columns[i - 1]!)) return;
        return { kind: 'earnings', top: serial.y - 43 * unit, bottom, columns };
    }
    const recognised = one('Figyelembe');
    if (recognised && employers.length === 1 && !base) {
        const employer = employers[0]!;
        const role = nearby.filter(
            (w) =>
                folded(w.text) === 'jogviszony' &&
                w.y <= bottom + 2 * unit &&
                w.center > employer.center &&
                w.center < recognised.center,
        );
        if (role.length !== 1) return;
        const columns = [serial, start, end, employer, role[0]!, recognised].map((w) => w.center);
        if (columns.some((c, i) => i > 0 && c <= columns[i - 1]!)) return;
        // The optional historical column lies outside the six calculation columns.
        // Recognise its complete label; never infer its location from a page ratio.
        const workdays = one('munkanapok');
        const tenHourHeader =
            workdays && workdays.center > recognised.center
                ? nearby.filter(
                      (w) =>
                          Math.abs(w.center - workdays.center) <= 35 * unit &&
                          Math.abs(w.y - workdays.y) <= 25 * unit &&
                          w.center > recognised.center,
                  )
                : [];
        return {
            kind: 'insurance',
            top: serial.y - 43 * unit,
            bottom,
            columns,
            ...(roleLabel(tenHourHeader, unit) === '10 órás munkanapok száma' ? { tenHourHeader } : {}),
        };
    }
}
function day(s: string): string | undefined {
    if (!datePattern.test(s)) return;
    const iso = s.slice(0, 10).replaceAll('.', '-');
    const d = new Date(iso + 'T00:00:00Z');
    return Number.isFinite(+d) && d.toISOString().slice(0, 10) === iso ? iso : undefined;
}
function integer(words: Token[]): number | null {
    if (!words.length) return null;
    const value = words
        .sort((a, b) => a.x - b.x)
        .map((w) => w.text)
        .join(' ');
    if (!/^(?:\d+|\d{1,3}(?:[ .]\d{3})+)$/.test(value)) throw Error('invalid-cell');
    const n = Number(value.replace(/[ .]/g, ''));
    if (!Number.isSafeInteger(n)) throw Error('invalid-cell');
    return n;
}
function bucket(w: Token, columns: number[], unit: number): number {
    if (w.center < columns[0]! - 25 * unit || w.center > columns.at(-1)! + 27 * unit) return -1;
    let i = 0;
    while (i + 1 < columns.length && w.center > (columns[i]! + columns[i + 1]!) / 2) i++;
    return i;
}
// Keep reconstructed labels local to this function. Only exact known ordinary
// labels become employee hints. The exact registry employment-group heading
// is recognised too; this is a layout/category hint, not proof of the applicable
// contribution regime. User confirmation is still required.
function roleLabel(words: Token[], unit: number): string {
    const lines: Token[][] = [];
    for (const w of [...words].sort((a, b) => a.y - b.y || a.x - b.x)) {
        const last = lines.at(-1);
        if (last && Math.abs(last[0]!.y - w.y) <= 2.5 * unit) last.push(w);
        else lines.push([w]);
    }
    return folded(
        lines
            .map((line) =>
                line
                    .sort((a, b) => a.x - b.x)
                    .map((w) => w.text)
                    .join(' '),
            )
            .join(' '),
    )
        .replace(/\s+/gu, ' ')
        .trim();
}
const hasEkho = (label: string) =>
    /(?:^|[^\p{L}\p{N}])(?:ekho|egyszerűsített közteherviselési hozzájárulás)(?=$|[^\p{L}\p{N}])/u.test(label);
const hasKata = (label: string) =>
    /(?:^|[^\p{L}\p{N}])(?:kata|katás|kisadózó(?:i|ként|nak|k)?)(?=$|[^\p{L}\p{N}])/u.test(label);
const hasAgriculturalProducer = (label: string) =>
    /(?:^|[^\p{L}\p{N}])őstermelő(?:i|ként|nek|k)?(?=$|[^\p{L}\p{N}])/u.test(label);
const hasAgriculturalCooperative = (label: string) =>
    /(?:^|[^\p{L}\p{N}])mezőgazdasági (?:termelő)?szövetkezeti tag(?=$|[^\p{L}\p{N}])/u.test(label);
// These are lexical hints from the ONYF manuals, not a numeric registry-code
// mapping. Generic cooperative wording does not establish agricultural status.
const hasCooperative = (label: string) =>
    !hasAgriculturalCooperative(label) &&
    /(?:^|[^\p{L}\p{N}])(?:szövetkezeti tag|szöv\.\s*tag)(?=$|[^\p{L}\p{N}])/u.test(label);
function cooperativeSubtypeHint(label: string): CooperativeSubtypeHint | undefined {
    const name = label.replace(/^mezőgazdasági (?:termelő)?/u, '');
    if (['szövetkezeti tag, munkaviszony', 'szöv.tag, mviszony', 'szöv. tag, munkaviszony'].includes(name))
        return 'employment';
    if (
        [
            'szövetkezeti tag, vállalkozási jellegű jogviszony',
            'szöv.tag, váll.jell.jogv.',
            'szöv. tag, váll. jell. jogv.',
            'szövetkezeti tag, vállalk. jellegű jogviszony',
            'szövetkezeti tag, vállalk. jellegû jogviszony',
        ].includes(name)
    )
        return 'enterprise-like';
}
const hasCasualEmployment = (label: string) =>
    /(?:^|[^\p{L}\p{N}])(?:alkalmi (?:munka|foglalkoztatás(?:nak|i)?|munkavállaló(?:i|ként|k)?|munkaviszony)|egyszerűsített foglalkoztatás(?:i|ban)?|am[- ]könyv|efo(?:-s)?|(?:mezőgazdasági|turisztikai) idénymunka|filmipari statiszta)(?=$|[^\p{L}\p{N}])/u.test(
        label,
    );
const hasPaidSickLeave = (label: string) => /(?:^|[^\p{L}\p{N}])betegszabadság(?=$|[^\p{L}\p{N}])/u.test(label);
const hasPassiveSickness = (label: string) => /passzív táppénz/u.test(label);
function categoryHint(label: string, ambiguous = false): CategoryHint {
    // Positive benefit evidence must survive ambiguous layout: never let a
    // wrapped benefit become a manually bypassable unknown ordinary year.
    if (
        /gyes|gyed|gyet|gyermeknevelési támogatás|gyermekgondoz|munkanélküli|álláskeres|vállalkozói járadék|ápolási díj|gyod|gyermekek otthongondozási díja|rehabilitációs (?:ellátás|járadék)|keresetpótló juttatás|prémiumévek/u.test(
            label,
        )
    )
        return 'conditional-benefit';
    // Explicit special-regime evidence is a blocking hint, not proof of the tax rate
    // or meaning of a reported amount. Preserve it even for uncertain row ownership.
    if (hasKata(label)) return 'other';
    if (hasEkho(label)) return 'ekho';
    if (hasPassiveSickness(label)) return 'passive-sickness';
    if (ambiguous || !label) return 'ambiguous';
    if (
        [
            'munkaviszony',
            'munkaviszonyban álló dolgozó',
            'közalkalmazott',
            'közalkalmazotti jogviszony',
            'munkaviszony jellegű jogviszony: munkaviszony, országgyűlési képviselő, közalkalmazotti, közszolgálati, bírósági (ügyészségi) szolgálati jogviszony, igazságügyi alkalmazotti szolgálati viszony',
        ].includes(label)
    )
        return 'employee';
    if (['mezőgazdasági szövetkezeti tag', 'mezőgazdasági termelőszövetkezeti tag'].includes(label))
        return 'agricultural-cooperative';
    if (
        [
            'mezőgazdasági őstermelő',
            'őstermelő',
            'őstermelői jogviszony',
            'mezőgazdasági őstermelői jogviszony',
        ].includes(label)
    )
        return 'agricultural-producer';
    if (
        [
            'alkalmi munka',
            'alkalmi munkaviszony',
            'alkalmi foglalkoztatás',
            'alkalmi munkavállaló',
            'alkalmi munkavállalói könyv',
            'am könyv',
            'am-könyv',
            'egyszerűsített foglalkoztatás',
            'egyszerűsített foglalkoztatási jogviszony',
            'efo',
            'mezőgazdasági idénymunka',
            'turisztikai idénymunka',
            'filmipari statiszta',
        ].includes(label)
    )
        return 'casual-employment';
    if (label === 'egyéni vállalkozó') return 'self-employed';
    if (label === 'társas vállalkozás biztosított (főfoglalkozású) tagja (jel)') return 'primary-company-member';
    if (['társas vállalkozó', 'kft tag', 'kft. tag', 'kft.-tag'].includes(label)) return 'company-member';
    if (label === 'munkaviszony és egyéb biztosítási jogviszony (jenyi)') return 'mixed-insured';
    if (label === 'tartós megbízási jogviszony') return 'long-term-mandate';
    if (label === 'megbízási jogviszony') return 'contractor';
    // Broad legal relationship label, not evidence of an ordinary mandate or EKHO.
    if (label === 'munkavégzésre irányuló egyéb jogviszony') return 'other-work';
    if (['táppénz', 'baleseti táppénz', 'fizetés nélküli szabadság'].includes(label)) return 'unpaid';
    return 'other';
}

// The decision may repeat a full-history statement as well as earlier/subperiod
// statements. Extract only explicitly labelled entitlement candidates; the MÁK
// calculator guide confirms reconciliation decisions do not determine proportional
// amount-service time (see PROPORTIONAL-SERVICE.md, phase 91).
export function serviceStatements(page: TextPage): ServiceStatement[] {
    const text = page.runs
        .map((r) => r.text)
        .join(' ')
        .normalize('NFC')
        .replace(/\s+/gu, ' ');
    const result: ServiceStatement[] = [];
    // Match the explicit date range and entitlement label, not the authority preamble.
    // Do not skip arbitrary intervening prose or associate unrelated dates.
    const pattern =
        /(?<![\p{L}\p{N}.])(\d{4}\.\d{2}\.\d{2}\.?) és (\d{4}\.\d{2}\.\d{2}\.?) (?:(?:dátum )?közötti )?időszakra vonatkozóan (?:Ön )?összesen (\d+) év (\d+) nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel(?![\p{L}\p{N}])/giu;
    for (const match of text.matchAll(pattern)) {
        const start = day(match[1]!),
            end = day(match[2]!);
        const years = Number(match[3]),
            days = Number(match[4]);
        if (
            start &&
            end &&
            start <= end &&
            Number.isSafeInteger(years) &&
            years >= 0 &&
            years <= 82 &&
            days >= 0 &&
            days < 365 &&
            years * 365 + days <= 30000 &&
            years * 365 + days <= (Date.parse(end) - Date.parse(start)) / 86400000 + 1
        )
            result.push({ start, end, years, days });
    }
    return result;
}

// A missing header is not permission to guess a schema. Inherit only the
// immediately preceding table with a complete local grid, and require a
// single contiguous, fully ruled band sequence with consecutive serials.
type PriorGrid = {
    page: number;
    width: number;
    kind: Header['kind'];
    edges: number[];
    serial: number;
    openBottom: boolean;
    closedEnd?: boolean;
};
function inheritedHeader(page: TextPage, words: Token[], prior: PriorGrid, unit: number): Header | undefined {
    if (page.page !== prior.page + 1 || Math.abs(page.width - prior.width) > unit) return;
    const columns = prior.edges.slice(1).map((x, i) => (x + prior.edges[i]!) / 2);
    const bands = verticalBands(page.verticalRules ?? [], unit);
    const separators = tableSeparators(page.horizontalRules ?? [], columns, unit);
    const matches = (grid: number[] | undefined): grid is number[] =>
        !!grid && grid.length === prior.edges.length && grid.every((x, i) => Math.abs(x - prior.edges[i]!) <= 4 * unit);
    const intervals = separators.slice(1).flatMap((bottom, i) => {
        const top = separators[i]!;
        const grid = columnGrid(bands, columns, top, bottom, unit);
        return bottom - top > 4 * unit && matches(grid) ? [{ top, bottom, grid }] : [];
    });
    if (!intervals.length || intervals.some((b, i) => i > 0 && b.top !== intervals[i - 1]!.bottom)) return;
    const first = intervals[0]!,
        last = intervals.at(-1)!;
    const column = (w: Token, grid: number[]) =>
        w.center <= grid[0]! || w.center >= grid.at(-1)! ? -1 : grid.findIndex((x, i) => i > 0 && w.center < x) - 1;
    // Date-like text outside the inferred table in a date column could belong
    // to another, unrecognised row. Do not silently drop it.
    const outside = words.filter((w) => w.y <= first.top + unit || w.y >= last.bottom - unit);
    if (outside.some((w) => datePattern.test(w.text) && [1, 2].includes(column(w, first.grid)))) return;
    if (outside.some((w) => column(w, first.grid) === 0 && /^\d+$/u.test(w.text))) return;
    // Reject a second date-pair row even if its columns are shifted outside
    // the inherited grid. Ordinary page numbers and prose are not row anchors.
    const dates = outside.filter((w) => datePattern.test(w.text));
    if (dates.some((w) => dates.some((v) => v.center > w.center && Math.abs(v.y - w.y) <= 2.5 * unit))) return;
    let serial = prior.serial;
    for (const [i, b] of intervals.entries()) {
        const inside = words.filter((w) => w.y > b.top + unit && w.y < b.bottom - unit && column(w, b.grid) >= 0);
        if (
            words.some(
                (w) => column(w, b.grid) >= 0 && (Math.abs(w.y - b.top) <= unit || Math.abs(w.y - b.bottom) <= unit),
            )
        )
            return;
        if (inside.some((w) => !matches(columnGrid(bands, columns, w.y, w.y, unit)))) return;
        const anchors = inside.filter((w) => column(w, b.grid) === 1 && datePattern.test(w.text));
        if (!anchors.length && i === 0 && prior.openBottom) {
            const role = prior.kind === 'insurance' ? 4 : 5;
            if (
                inside.some((w) => column(w, b.grid) === role) &&
                inside.every((w) => [role - 1, role].includes(column(w, b.grid)))
            )
                continue;
            return;
        }
        if (anchors.length !== 1 || (i === 0 && prior.openBottom)) return;
        const anchor = anchors[0]!;
        const line = inside.filter((w) => Math.abs(w.y - anchor.y) <= 2.5 * unit);
        const cell = (n: number) => line.filter((w) => column(w, b.grid) === n);
        const end = cell(2);
        if (cell(1).length !== 1 || end.length !== 1 || !day(anchor.text) || !day(end[0]!.text)) return;
        try {
            if (integer(cell(0)) !== ++serial) return;
        } catch {
            return;
        }
    }
    if (serial === prior.serial) return;
    // Bound the inferred body to the proven table area, not the page footer.
    return { kind: prior.kind, top: first.top, bottom: first.top - 2.5 * unit, end: last.bottom, columns };
}

// PDF.js may merge the two dates and part of the employer cell into one
// text run. Proportional character widths are then only estimates. Accept
// this specific insurance-row shape only with independent local grid evidence;
// do not relax boundary checks for standalone dates or financial cells.
function mergedInsuranceDates(line: Token[], grid: number[], col: (w: Token) => number, unit: number): Set<Token> {
    const dates = line.filter((w) => datePattern.test(w.text));
    if (dates.length !== 2) return new Set();
    const [a, b] = dates.sort((x, y) => x.x - y.x);
    if (!a || !b || a.source !== b.source || col(a) !== 1 || col(b) !== 2) return new Set();
    const start = day(a.text),
        end = day(b.text);
    if (!start || !end || start > end) return new Set();
    const run = a.source;
    const parts = line.filter((w) => w.source === run).sort((x, y) => x.x - y.x);
    if (
        parts.length < 3 ||
        parts[0] !== a ||
        parts[1] !== b ||
        parts.slice(2).some((w) => col(w) !== 3 || !/^\p{L}[\p{L}.,()/-]*$/u.test(w.text))
    )
        return new Set();
    if (run.x <= grid[1]! + unit || run.x >= grid[2]! - unit || run.x + run.width > grid[4]!) return new Set();
    // Centres must sit comfortably within the respective cells, not on a divider.
    if (
        a.center <= grid[1]! + unit ||
        a.center >= grid[2]! - unit ||
        b.center <= grid[2]! + unit ||
        b.center >= grid[3]! - unit
    )
        return new Set();
    return new Set(dates);
}

// A closed row alone is not the end of a table: vertical borders may
// continue into an anchor-free fragment. Require a fully closed grid band.
function closedEarningsEnd(
    body: Token[],
    columns: number[],
    vertical: ReturnType<typeof verticalBands>,
    separators: number[],
    unit: number,
): { bottom: number; edges: number[] } | undefined {
    const bottom = separators.at(-1),
        top = separators.at(-2);
    if (bottom === undefined || top === undefined) return;
    const grid = columnGrid(vertical, columns, top, bottom, unit);
    if (!grid) return;
    const anchors = body.filter(
        (w) =>
            w.y > top + unit &&
            w.y < bottom - unit &&
            datePattern.test(w.text) &&
            w.center > grid[1]! &&
            w.center < grid[2]!,
    );
    if (anchors.length !== 1) return;
    if (
        vertical.some(
            (b) => grid.some((x) => Math.abs(x - b.x) <= unit) && b.intervals.some((r) => r.bottom > bottom + unit),
        )
    )
        return;
    return { bottom, edges: grid };
}

// No knowledge of the administrative wording is needed. Retain the guard
// for possible unparsed data: headers, date pairs, bare numeric fragments
// (apart from the page number), or a table-sized ruled grid.
function possibleTableText(words: Token[], page: number, unit: number): boolean {
    if (words.some((w) => serialHeader(w) || w.text === 'KIMUTATÁS')) return true;
    const dates = words.filter((w) => datePattern.test(w.text));
    if (dates.some((w) => dates.some((v) => v.center > w.center && Math.abs(v.y - w.y) <= 2.5 * unit))) return true;
    if (dates.some((w) => words.some((v) => v !== w && /^\d+$/.test(v.text) && Math.abs(v.y - w.y) <= 2.5 * unit)))
        return true;
    return words.some(
        (w) =>
            /^[-+−(]?\d[\d.]*\)?$/u.test(w.text) &&
            w.text !== String(page) &&
            !datePattern.test(w.text) &&
            !words.some((v) => v !== w && Math.abs(v.y - w.y) <= 2.5 * unit && /\p{L}/u.test(v.text)),
    );
}
// Remove only a recognizable pagination line below a proven local grid.
// A printed labeled page number need not equal the physical page index
// (administrative sheets may have been inserted or removed).
function paginationTokens(words: Token[], page: number, unit: number): Set<Token> {
    const result = new Set<Token>();
    for (const number of words.filter((w) => /^[1-9]\d{0,2}$/u.test(w.text))) {
        const line = words.filter((w) => Math.abs(w.y - number.y) <= unit).sort((a, b) => a.x - b.x);
        if (
            (line.length === 1 && number.text === String(page)) ||
            (line.length === 3 &&
                /^(?:minta|oldal|page)$/iu.test(line[0]!.text) &&
                line[1]!.text === '/' &&
                line[2] === number)
        )
            for (const w of line) result.add(w);
    }
    return result;
}
function administrativeSuffix(pages: TextPage[], prior: Pick<PriorGrid, 'page' | 'width' | 'edges'>): boolean {
    return pages.every((page, i) => {
        const unit = page.width / 842;
        if (
            !Number.isFinite(unit) ||
            unit <= 0 ||
            page.page !== prior.page + i + 1 ||
            Math.abs(page.width - prior.width) > unit
        )
            return false;
        const columns = prior.edges.slice(1).map((x, j) => (x + prior.edges[j]!) / 2);
        // Even a malformed or headerless table must not be discarded. A wide
        // separator or several vertical borders are sufficient to veto skipping.
        const words = tokens(page.runs);
        return (
            words.length > 0 &&
            !possibleTableText(words, page.page, unit) &&
            !tableSeparators(page.horizontalRules ?? [], columns, unit).length &&
            verticalBands(page.verticalRules ?? [], unit).length < 3
        );
    });
}

export function extractRegistryLayout(pages: TextPage[]): LayoutResult {
    const result: LayoutResult = {
        insurance: [],
        earnings: [],
        issues: [],
        requiresReview: true,
        serviceStatements: [],
        borderedRows: 0,
        columnRuledRows: 0,
        continuedRows: 0,
        headerlessPages: 0,
    };
    const issue = (page: number, code: string) => result.issues.push({ page, code });
    // Transient last-row labels, never returned or persisted.
    const tails = new Map<Header['kind'], { row: SourceRow; label: string; uncertain: boolean; openBottom: boolean }>();
    let prior: PriorGrid | undefined;
    // A row can begin with a descriptive cell before its serial/date anchor
    // appears on the next page. Keep only transient role text and grid evidence.
    let pendingPrefix:
        | { page: number; width: number; kind: Header['kind']; serial: number; edges: number[]; label: string }
        | undefined;
    for (const [pageIndex, page] of pages.entries()) {
        const previousGrid = prior;
        const prefix = pendingPrefix;
        pendingPrefix = undefined;
        prior = undefined;
        const issuesBefore = result.issues.length;
        const unit = page.width / 842;
        if (!Number.isFinite(unit) || unit <= 0) {
            issue(page.page, 'invalid-page');
            continue;
        }
        const words = tokens(page.runs);
        if (!result.insurance.length && !result.earnings.length && !words.some(serialHeader)) {
            for (const statement of serviceStatements(page))
                if (!result.serviceStatements!.some((s) => JSON.stringify(s) === JSON.stringify(statement)))
                    result.serviceStatements!.push(statement);
        }
        const headings = words.filter(serialHeader).sort((a, b) => a.y - b.y);
        const headers: Header[] = [];
        for (const heading of headings) {
            const h = headerAt(words, heading, unit);
            if (h) headers.push(h);
            else issue(page.page, 'unrecognised-header');
        }
        if (!headers.length && !headings.length && previousGrid) {
            const inferred = inheritedHeader(page, words, previousGrid, unit);
            if (inferred) {
                headers.push(inferred);
                result.headerlessPages!++;
            }
        }
        if (!headers.length) {
            if (
                !prefix &&
                !headings.length &&
                previousGrid?.kind === 'earnings' &&
                previousGrid.closedEnd &&
                administrativeSuffix(pages.slice(pageIndex), previousGrid)
            )
                break;
            if (prefix) issue(prefix.page, 'unowned-continuation');
            if (
                words.some((w) => w.text === 'KIMUTATÁS') ||
                words.length === 0 ||
                result.insurance.length > 0 ||
                result.earnings.length > 0
            )
                issue(page.page, 'unrecognised-page');
            continue;
        }
        const vertical = verticalBands(page.verticalRules ?? [], unit);
        for (const [i, h] of headers.entries()) {
            const tableIssuesBefore = result.issues.length;
            let body = words.filter(
                (w) => w.y > h.bottom + 2 * unit && w.y < (h.end ?? headers[i + 1]?.top ?? Infinity),
            );
            // A preceding headerless table followed by a new explicit header on
            // the same page is not yet supported. Preserve a structural warning.
            if (i === 0 && headings.length && previousGrid?.page === page.page - 1) {
                const prefix = words.filter((w) => w.y < h.top && datePattern.test(w.text));
                if (prefix.some((w) => prefix.some((v) => v.center > w.center && Math.abs(v.y - w.y) <= 2.5 * unit)))
                    issue(page.page, 'unrecognised-page');
            }
            // Grid evidence is local to a baseline. Incomplete or contradictory
            // separators do not replace the semantic header-based fallback.
            const grids = new Map<number, number[] | undefined>();
            const gridAt = (y: number) => {
                if (!grids.has(y)) grids.set(y, columnGrid(vertical, h.columns, y, y, unit));
                return grids.get(y);
            };
            const col = (w: Token) => {
                const grid = gridAt(w.y);
                if (!grid) return bucket(w, h.columns, unit);
                if (w.center < grid[0]! || w.center > grid.at(-1)!) return -1;
                return grid.findIndex((x, i) => i > 0 && w.center <= x) - 1;
            };
            const tenHourAnchor = h.tenHourHeader?.find((w) => folded(w.text) === 'munkanapok');
            const tenHourGrid =
                tenHourAnchor && h.tenHourHeader
                    ? columnGrid(
                          vertical,
                          [tenHourAnchor.center],
                          Math.min(...h.tenHourHeader.map((w) => w.y)),
                          Math.max(...h.tenHourHeader.map((w) => w.y)),
                          unit,
                      )
                    : undefined;
            const tenHourCell =
                tenHourGrid &&
                h.tenHourHeader?.every((w) => w.x >= tenHourGrid[0]! - unit && w.x + w.width <= tenHourGrid[1]! + unit)
                    ? tenHourGrid
                    : undefined;
            const separators = tableSeparators(page.horizontalRules ?? [], h.columns, unit).filter(
                (y) => y >= h.bottom && (h.end === undefined ? y < (headers[i + 1]?.top ?? Infinity) : y <= h.end),
            );
            const closedEnd =
                h.kind === 'earnings' && i === headers.length - 1
                    ? closedEarningsEnd(body, h.columns, vertical, separators, unit)
                    : undefined;
            if (closedEnd !== undefined) {
                const after = words.filter((w) => w.y > closedEnd.bottom + unit);
                if (possibleTableText(after, page.page, unit)) issue(page.page, 'unrecognised-page');
                else if (
                    administrativeSuffix(pages.slice(pageIndex + 1), {
                        page: page.page,
                        width: page.width,
                        edges: closedEnd.edges,
                    })
                ) {
                    body = body.filter((w) => w.y <= closedEnd.bottom + unit);
                } else {
                    const pagination = paginationTokens(after, page.page, unit);
                    body = body.filter((w) => !pagination.has(w));
                }
            }
            const starts = body.filter((w) => col(w) === 1 && datePattern.test(w.text)).sort((a, b) => a.y - b.y);
            if (!starts.length) issue(page.page, 'no-rows');
            result.columnRuledRows! += starts.filter((s) => gridAt(s.y)).length;
            // A closed band spanning the semantic columns and containing exactly one
            // date anchor can establish ownership of wrapped role text. Missing borders
            // (including split rows at page ends) retain the previous heuristic.
            const bounds = new Map<Token, { top: number; bottom: number }>();
            for (const start of starts) {
                const top = separators.filter((y) => y < start.y - unit).at(-1);
                const bottom = separators.find((y) => y > start.y + unit);
                if (
                    top !== undefined &&
                    bottom !== undefined &&
                    starts.filter((s) => s.y > top && s.y < bottom).length === 1
                ) {
                    bounds.set(start, { top, bottom });
                }
            }
            result.borderedRows! += bounds.size;
            const lastStart = starts.at(-1);
            const openTop =
                lastStart === undefined ? undefined : separators.filter((y) => y < lastStart.y - unit).at(-1);
            const openBottom =
                i === headers.length - 1 &&
                lastStart !== undefined &&
                openTop !== undefined &&
                starts.filter((s) => s.y > openTop).length === 1 &&
                !separators.some((y) => y > lastStart.y + unit) &&
                !!columnGrid(vertical, h.columns, openTop, lastStart.y, unit);
            const roleCol = h.kind === 'insurance' ? 4 : 5;
            const roles = new Map(starts.map((s) => [s, [] as Token[]]));
            const uncertain = new Set<Token>();
            const possibleBenefit = new Set<Token>();
            const possibleEkho = new Set<Token>();
            const possibleKata = new Set<Token>();
            const possibleAgriculturalProducer = new Set<Token>();
            const possibleAgriculturalCooperative = new Set<Token>();
            const possibleCooperative = new Set<Token>();
            const possibleCasualEmployment = new Set<Token>();
            const possiblePassive = new Set<Token>();
            const possiblePaidSickLeave = new Set<Token>();
            const previous = i === 0 ? tails.get(h.kind) : undefined;
            // Only the last table on the preceding physical page may continue.
            // A table switch or skipped page must not borrow an older record.
            const leading: Token[] = [];
            // A trailing open, anchor-free band after a closed numbered row
            // belongs to the *next* record, not to the preceding one. Require
            // matching full vertical borders and only descriptive cells there.
            const trailingTop = lastStart ? bounds.get(lastStart)?.bottom : undefined;
            const trailing =
                trailingTop !== undefined && i === headers.length - 1 && !separators.some((y) => y > trailingTop + unit)
                    ? body.filter((w) => w.y > trailingTop + unit && gridAt(w.y) && col(w) >= 0)
                    : [];
            const trailingRoles = trailing.filter((w) => col(w) === roleCol);
            const trailingGrid =
                trailing.length && trailingTop !== undefined
                    ? columnGrid(vertical, h.columns, trailingTop, Math.max(...trailing.map((w) => w.y)), unit)
                    : undefined;
            const lastRowGrid = lastStart && gridAt(lastStart.y);
            const matchingGrid = (a: number[] | undefined, b: number[] | undefined) =>
                !!a && !!b && a.length === b.length && a.every((x, j) => Math.abs(x - b[j]!) <= 4 * unit);
            if (
                trailing.length &&
                trailingGrid &&
                matchingGrid(trailingGrid, lastRowGrid) &&
                trailing.every((w) => [roleCol - 1, roleCol].includes(col(w)))
            ) {
                try {
                    const serial = integer(
                        body.filter((w) => col(w) === 0 && Math.abs(w.y - lastStart!.y) <= 2.5 * unit),
                    );
                    if (serial === null || serial < 1) throw Error('invalid-row');
                    pendingPrefix = {
                        page: page.page,
                        width: page.width,
                        kind: h.kind,
                        serial,
                        edges: trailingGrid,
                        label: roleLabel(trailingRoles, unit),
                    };
                } catch {
                    issue(page.page, 'unowned-continuation');
                }
            } else if (trailing.length) issue(page.page, 'unowned-continuation');
            for (const w of body.filter(
                (w) =>
                    col(w) === roleCol ||
                    (gridAt(w.y) &&
                        bucket(w, h.columns, unit) === roleCol &&
                        (categoryHint(folded(w.text)) === 'conditional-benefit' ||
                            hasEkho(folded(w.text)) ||
                            hasKata(folded(w.text)) ||
                            hasAgriculturalProducer(folded(w.text)) ||
                            hasPaidSickLeave(folded(w.text)))),
            )) {
                if (!starts.length) break;
                if (pendingPrefix && trailing.includes(w)) continue;
                // Baselines nearly on a border are not reliable ownership evidence.
                const adjacent = starts.filter((s) => {
                    const b = bounds.get(s);
                    return b && (Math.abs(w.y - b.top) <= unit || Math.abs(w.y - b.bottom) <= unit);
                });
                if (adjacent.length) {
                    for (const s of adjacent) {
                        uncertain.add(s);
                        roles.get(s)!.push(w);
                    }
                    // If a neighbouring row is open/unruled, preserve the old ambiguity
                    // check rather than attaching a possible benefit solely to a ruled row.
                    for (const s of starts.filter((s) => !bounds.has(s) && Math.abs(s.y - w.y) <= 30 * unit)) {
                        uncertain.add(s);
                        roles.get(s)!.push(w);
                    }
                    continue;
                }
                const owners = starts.filter((s) => {
                    const b = bounds.get(s);
                    return b && w.y > b.top && w.y < b.bottom;
                });
                if (owners.length === 1) {
                    roles.get(owners[0]!)!.push(w);
                    continue;
                }
                // An open last row has no lower horizontal rule at the page break.
                // Require continuous column borders to attach its descriptive text.
                if (
                    openBottom &&
                    w.y > openTop! + unit &&
                    columnGrid(vertical, h.columns, openTop!, Math.max(w.y, lastStart!.y), unit)
                ) {
                    roles.get(lastStart!)!.push(w);
                    continue;
                }
                // Leading text on a following page can belong to either row. Resolve
                // only a narrow, recognised split phrase below; otherwise flag both.
                if (previous && previous.row.page === page.page - 1 && w.y < starts[0]!.y - 2.5 * unit) {
                    leading.push(w);
                    continue;
                }
                const near = starts
                    .filter((s) => !bounds.has(s) && Math.abs(s.y - w.y) <= 30 * unit)
                    .sort((a, b) => Math.abs(a.y - w.y) - Math.abs(b.y - w.y));
                if (!near.length) {
                    // Long wrapped text can carry a benefit signal outside the usual
                    // row window. Do not silently discard such a signal.
                    if (
                        categoryHint(folded(w.text)) === 'conditional-benefit' ||
                        hasEkho(folded(w.text)) ||
                        hasKata(folded(w.text)) ||
                        hasAgriculturalProducer(folded(w.text)) ||
                        hasPaidSickLeave(folded(w.text)) ||
                        hasPassiveSickness(folded(w.text))
                    ) {
                        const nearest = starts.reduce((a, b) => (Math.abs(a.y - w.y) <= Math.abs(b.y - w.y) ? a : b));
                        if (hasEkho(folded(w.text))) possibleEkho.add(nearest);
                        if (hasKata(folded(w.text))) possibleKata.add(nearest);
                        if (hasAgriculturalProducer(folded(w.text))) possibleAgriculturalProducer.add(nearest);
                        if (hasCasualEmployment(folded(w.text))) possibleCasualEmployment.add(nearest);
                        if (hasPassiveSickness(folded(w.text))) possiblePassive.add(nearest);
                        if (hasPaidSickLeave(folded(w.text))) possiblePaidSickLeave.add(nearest);
                        if (categoryHint(folded(w.text)) === 'conditional-benefit') possibleBenefit.add(nearest);
                        uncertain.add(nearest);
                    }
                    continue;
                }
                const first = near[0]!;
                roles.get(first)!.push(w);
                if (near.length > 1 && Math.abs(Math.abs(first.y - w.y) - Math.abs(near[1]!.y - w.y)) <= 5 * unit) {
                    // Preserve possible conditional evidence for both rows.
                    uncertain.add(first);
                    uncertain.add(near[1]!);
                    roles.get(near[1]!)!.push(w);
                }
            }
            // A separately ruled, anchor-free band immediately above the first
            // numbered row is evidence of a continuation, not a second data row.
            const first = starts[0];
            const firstTop = first ? bounds.get(first)?.top : undefined;
            const continuationTop =
                firstTop === undefined ? undefined : separators.filter((y) => y < firstTop - unit).at(-1);
            const continuationWords =
                continuationTop === undefined || firstTop === undefined
                    ? []
                    : body.filter((w) => w.y > continuationTop + unit && w.y < firstTop - unit);
            const numericCols = h.kind === 'insurance' ? [0, 1, 2, 5] : [0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 12];
            // Never drop numeric fragments just because there is no date anchor on
            // the continuation page. Financial/date-cell stitching is not supported.
            // A full local grid is necessary to distinguish table cells from prose.
            for (const w of body) {
                if (!gridAt(w.y) || !numericCols.includes(col(w)) || !/^[-+−(]?\d/u.test(w.text)) continue;
                if (!starts.some((s) => Math.abs(s.y - w.y) <= 2.5 * unit)) {
                    issue(page.page, 'unanchored-cell');
                    break;
                }
            }
            const continuationGrid =
                continuationTop !== undefined &&
                firstTop !== undefined &&
                columnGrid(vertical, h.columns, continuationTop, firstTop, unit);
            if (
                continuationGrid &&
                continuationWords.some((w) => numericCols.includes(col(w)) && !/^[-+−(]?\d/u.test(w.text))
            )
                issue(page.page, 'unanchored-cell');
            if (
                continuationGrid &&
                continuationWords.some((w) => col(w) === roleCol) &&
                (!previous || previous.row.page !== page.page - 1)
            )
                issue(page.page, 'unowned-continuation');
            let consecutive = false;
            if (first && previous) {
                try {
                    consecutive =
                        integer(body.filter((w) => col(w) === 0 && Math.abs(w.y - first.y) <= 2.5 * unit)) ===
                        previous.row.serial + 1;
                } catch {
                    /* row validation reports invalid serial */
                }
            }
            let forwardLabel: string | undefined;
            if (i === 0 && prefix) {
                const firstBounds = first && bounds.get(first);
                // The serial must be the next one in the same table; the first
                // numbered row must be ruled, with no intervening continuation.
                if (
                    prefix.page === page.page - 1 &&
                    prefix.kind === h.kind &&
                    Math.abs(prefix.width - page.width) <= unit &&
                    first &&
                    firstBounds &&
                    previous &&
                    consecutive &&
                    previous.row.serial === prefix.serial &&
                    !previous.openBottom &&
                    !leading.length &&
                    matchingGrid(
                        prefix.edges,
                        columnGrid(vertical, h.columns, firstBounds.top, firstBounds.bottom, unit),
                    )
                ) {
                    forwardLabel = prefix.label;
                    if (forwardLabel) result.continuedRows!++;
                } else issue(prefix.page, 'unowned-continuation');
            }
            const ruledContinuation =
                previous?.openBottom &&
                previous.row.page === page.page - 1 &&
                consecutive &&
                continuationTop !== undefined &&
                firstTop !== undefined &&
                !!continuationGrid &&
                leading.length > 0 &&
                leading.every((w) => continuationWords.includes(w) && col(w) === roleCol) &&
                continuationWords.every((w) => col(w) === roleCol || col(w) === roleCol - 1) &&
                !body.some((w) => Math.abs(w.y - continuationTop) <= unit || Math.abs(w.y - firstTop) <= unit);
            if (ruledContinuation && previous) {
                const joined = `${previous.label} ${roleLabel(leading, unit)}`;
                const combined = categoryHint(joined, previous.uncertain);
                if (hasEkho(joined)) previous.row.ekhoEvidence = true;
                if (hasKata(joined)) previous.row.kataEvidence = true;
                if (hasAgriculturalProducer(joined)) previous.row.agriculturalProducerEvidence = true;
                if (hasAgriculturalCooperative(joined)) previous.row.agriculturalCooperativeEvidence = true;
                if (hasCooperative(joined)) previous.row.cooperativeEvidence = true;
                // A continuation revokes any prior exact-label subtype hint.
                delete previous.row.cooperativeSubtype;
                if (hasCasualEmployment(joined)) previous.row.casualEmploymentEvidence = true;
                if (hasPaidSickLeave(joined)) previous.row.paidSickLeaveEvidence = true;
                // Positive benefit evidence and prior ambiguity must survive joining.
                delete previous.row.benefitKind;
                delete previous.row.sicknessBenefit;
                delete previous.row.accidentSicknessBenefit;
                delete previous.row.childCareSicknessBenefit;
                delete previous.row.passiveSicknessBenefit;
                delete previous.row.unpaidLeave;
                previous.row.category =
                    previous.row.category === 'conditional-benefit'
                        ? 'conditional-benefit'
                        : previous.row.category === 'ekho' && combined !== 'conditional-benefit'
                          ? 'ekho'
                          : previous.row.category === 'passive-sickness'
                            ? 'passive-sickness'
                            : combined;
                result.continuedRows!++;
            } else if (leading.length && previous) {
                const prefix = roleLabel(leading, unit),
                    first = starts[0]!;
                const firstLabel = roleLabel(roles.get(first)!, unit);
                const joined = `${previous.label} ${prefix}`;
                // A small exact lexical continuation, not arbitrary reconstruction of
                // text spanning pages. A complete first label is required independently.
                if (
                    consecutive &&
                    !gridAt(first.y) &&
                    !previous.openBottom &&
                    previous.row.category === 'other' &&
                    !previous.uncertain &&
                    previous.label === 'munkaviszonyban' &&
                    prefix === 'álló dolgozó' &&
                    categoryHint(firstLabel) === 'employee' &&
                    !uncertain.has(first)
                ) {
                    previous.row.category = 'employee';
                } else {
                    const combined = categoryHint(joined, true);
                    if (hasEkho(joined)) {
                        previous.row.ekhoEvidence = true;
                        possibleEkho.add(first);
                    }
                    if (hasKata(joined) || previous.row.kataEvidence) {
                        previous.row.kataEvidence = true;
                        possibleKata.add(first);
                    }
                    if (hasAgriculturalProducer(joined) || previous.row.agriculturalProducerEvidence) {
                        previous.row.agriculturalProducerEvidence = true;
                        possibleAgriculturalProducer.add(first);
                    }
                    if (hasAgriculturalCooperative(joined) || previous.row.agriculturalCooperativeEvidence) {
                        previous.row.agriculturalCooperativeEvidence = true;
                        possibleAgriculturalCooperative.add(first);
                    }
                    if (hasCooperative(joined) || previous.row.cooperativeEvidence) {
                        previous.row.cooperativeEvidence = true;
                        possibleCooperative.add(first);
                    }
                    delete previous.row.cooperativeSubtype;
                    if (hasCasualEmployment(joined) || previous.row.casualEmploymentEvidence) {
                        previous.row.casualEmploymentEvidence = true;
                        possibleCasualEmployment.add(first);
                    }
                    if (hasPassiveSickness(joined) || previous.row.category === 'passive-sickness')
                        possiblePassive.add(first);
                    if (hasPaidSickLeave(joined)) {
                        previous.row.paidSickLeaveEvidence = true;
                        possiblePaidSickLeave.add(first);
                    }
                    delete previous.row.benefitKind;
                    delete previous.row.sicknessBenefit;
                    delete previous.row.accidentSicknessBenefit;
                    delete previous.row.childCareSicknessBenefit;
                    delete previous.row.passiveSicknessBenefit;
                    delete previous.row.unpaidLeave;
                    previous.row.category =
                        previous.row.category === 'conditional-benefit' || combined === 'conditional-benefit'
                            ? 'conditional-benefit'
                            : previous.row.category === 'ekho' || combined === 'ekho'
                              ? 'ekho'
                              : previous.row.category === 'passive-sickness' || combined === 'passive-sickness'
                                ? 'passive-sickness'
                                : 'ambiguous';
                    uncertain.add(first);
                    roles.get(first)!.push(...leading);
                    if (combined === 'conditional-benefit') {
                        // Propagate a possible benefit even if its words straddle the page.
                        possibleBenefit.add(first);
                    }
                }
            }
            // Track the exact token identities consumed by successfully validated
            // financial rows. A header-derived column is enough to flag possible
            // money even without a vertical grid; it is not permission to move a
            // displaced token onto a different baseline or stitch a split amount.
            const financial = (w: Token) => h.kind === 'earnings' && col(w) >= 6;
            // Preserve source-run grouping before the per-column integer parser.
            // A printed thousands group must never become two valid monetary cells
            // merely because an inferred boundary bisects its source text. If a
            // real grid exists it still does not license splitting one expression.
            // Do not guess its intended column or concatenate separate source runs.
            if (h.kind === 'earnings') {
                const grouped = new Map<TextRun, Token[]>();
                for (const w of body) {
                    if (!/^\s*\d{1,3}(?:\s+\d{3})+\s*$/u.test(w.source.text)) continue;
                    const parts = grouped.get(w.source) ?? [];
                    parts.push(w);
                    grouped.set(w.source, parts);
                }
                if ([...grouped.values()].some((parts) => parts.some(financial) && new Set(parts.map(col)).size > 1))
                    issue(page.page, 'column-boundary');
            }
            const monetaryOwners = new Map<Token, Token[]>();
            for (const start of starts) {
                const line = body.filter((w) => Math.abs(w.y - start.y) <= 2.5 * unit);
                // A date or number crossing a selected internal border is not a
                // trustworthy cell assignment, even if its centre lies in one cell.
                const dateGrid = gridAt(start.y);
                const mergedDates =
                    h.kind === 'insurance' && dateGrid && bounds.has(start)
                        ? mergedInsuranceDates(line, dateGrid, col, unit)
                        : new Set<Token>();
                for (const w of line) {
                    const grid = gridAt(w.y);
                    if (
                        grid &&
                        !mergedDates.has(w) &&
                        (datePattern.test(w.text) || /^\d[\d.]*$/u.test(w.text)) &&
                        grid.slice(1, -1).some((x) => w.x < x - 2 * unit && w.x + w.width > x + 2 * unit)
                    ) {
                        issue(page.page, 'column-boundary');
                        break;
                    }
                }
                const cell = (n: number) => line.filter((w) => col(w) === n);
                try {
                    const serial = integer(cell(0)),
                        end = cell(2);
                    const a = day(start.text),
                        b = end.length === 1 ? day(end[0]!.text) : undefined;
                    if (serial === null || serial < 1 || !a || !b || a > b || cell(1).length !== 1)
                        throw Error('invalid-row');
                    const label =
                        (start === first && forwardLabel ? `${forwardLabel} ` : '') +
                        roleLabel(roles.get(start)!, unit);
                    const ekho = possibleEkho.has(start) || hasEkho(label);
                    const hint = categoryHint(label, uncertain.has(start));
                    const row: SourceRow = {
                        page: page.page,
                        serial,
                        start: a,
                        end: b,
                        category:
                            possibleBenefit.has(start) || hint === 'conditional-benefit'
                                ? 'conditional-benefit'
                                : ekho
                                  ? 'ekho'
                                  : possiblePassive.has(start)
                                    ? 'passive-sickness'
                                    : hint,
                        ...(ekho ? { ekhoEvidence: true as const } : {}),
                        ...(possibleKata.has(start) || hasKata(label) ? { kataEvidence: true as const } : {}),
                        ...(possibleAgriculturalProducer.has(start) || hasAgriculturalProducer(label)
                            ? { agriculturalProducerEvidence: true as const }
                            : {}),
                        ...(possibleAgriculturalCooperative.has(start) || hasAgriculturalCooperative(label)
                            ? { agriculturalCooperativeEvidence: true as const }
                            : {}),
                        ...(possibleCooperative.has(start) || hasCooperative(label)
                            ? { cooperativeEvidence: true as const }
                            : {}),
                        ...(possibleCasualEmployment.has(start) || hasCasualEmployment(label)
                            ? { casualEmploymentEvidence: true as const }
                            : {}),
                        ...(possiblePaidSickLeave.has(start) || hasPaidSickLeave(label)
                            ? { paidSickLeaveEvidence: true as const }
                            : {}),
                    };
                    // A narrow lexical hint, not a legal classification. Only a closed,
                    // ruled, unambiguous row is eligible; continuation evidence revokes it.
                    if (
                        bounds.has(start) &&
                        !uncertain.has(start) &&
                        !possibleBenefit.has(start) &&
                        !possiblePassive.has(start) &&
                        !(openBottom && start === lastStart) &&
                        !(start === first && forwardLabel)
                    ) {
                        if (
                            row.category === 'other' &&
                            a >= '1997-01-01' &&
                            (row.cooperativeEvidence || row.agriculturalCooperativeEvidence) &&
                            !possibleCooperative.has(start) &&
                            !possibleAgriculturalCooperative.has(start)
                        ) {
                            const subtype = cooperativeSubtypeHint(label);
                            if (subtype) row.cooperativeSubtype = subtype;
                        }
                        if (row.category === 'conditional-benefit') {
                            const hint = benefitHint(label);
                            if (hint) row.benefitKind = hint;
                        } else if (row.category === 'passive-sickness' && label === 'passzív táppénz') {
                            row.passiveSicknessBenefit = true;
                        } else if (
                            h.kind === 'earnings' &&
                            row.category === 'other' &&
                            label === 'gyermekápolási táppénz'
                        ) {
                            row.childCareSicknessBenefit = true;
                            if (a >= '2013-01-01' && b <= '2019-12-31') row.category = 'unpaid';
                        } else if (h.kind === 'earnings' && row.category === 'unpaid') {
                            if (label === 'táppénz') row.sicknessBenefit = true;
                            if (label === 'baleseti táppénz') row.accidentSicknessBenefit = true;
                            if (label === 'fizetés nélküli szabadság') row.unpaidLeave = true;
                        }
                    }
                    const span = Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
                    if (h.kind === 'insurance') {
                        const recognisedDays = integer(cell(5));
                        if (recognisedDays === null || recognisedDays > span) throw Error('invalid-days');
                        let tenHourWorkdays: number | null | undefined;
                        if (tenHourCell && tenHourAnchor) {
                            const grid = columnGrid(vertical, [tenHourAnchor.center], start.y, start.y, unit);
                            if (grid && grid.every((x, j) => Math.abs(x - tenHourCell[j]!) <= 2 * unit)) {
                                const extra = line.filter((w) => w.center > grid[0]! && w.center < grid[1]!);
                                if (extra.every((w) => w.x >= grid[0]! - unit && w.x + w.width <= grid[1]! + unit)) {
                                    // An unsupported optional cell is unknown, never a printed zero.
                                    try {
                                        tenHourWorkdays = integer(extra);
                                    } catch {
                                        /* diagnostic only */
                                    }
                                }
                            }
                        }
                        const record = {
                            ...row,
                            recognisedDays,
                            ...(tenHourWorkdays !== undefined ? { tenHourWorkdays } : {}),
                        };
                        result.insurance.push(record);
                        tails.set(h.kind, {
                            row: record,
                            label,
                            uncertain: uncertain.has(start) || possibleBenefit.has(start),
                            openBottom: openBottom && start === lastStart,
                        });
                    } else {
                        const unpaidDays = integer(cell(3));
                        if (unpaidDays !== null && unpaidDays > span) throw Error('invalid-days');
                        const record = {
                            ...row,
                            unpaidDays,
                            regular: integer(cell(6)),
                            bonus: integer(cell(7)),
                            profitShare: integer(cell(8)),
                            exemptRegular: integer(cell(9)),
                            exemptBonus: integer(cell(10)),
                            contributionBase: integer(cell(11)),
                            paidPensionContribution: integer(cell(12)),
                        };
                        result.earnings.push(record);
                        for (const w of line.filter(financial)) {
                            const owners = monetaryOwners.get(w) ?? [];
                            owners.push(start);
                            monetaryOwners.set(w, owners);
                        }
                        tails.set(h.kind, {
                            row: record,
                            label,
                            uncertain: uncertain.has(start) || possibleBenefit.has(start),
                            openBottom: openBottom && start === lastStart,
                        });
                    }
                } catch {
                    issue(page.page, 'invalid-row');
                }
            }
            // Each numeric-looking fragment in the inferred financial body must
            // have one validated owner. This catches missing whole cells and partial
            // groups alike. Respect proven horizontal row boundaries as well as the
            // existing baseline window. Leave employer/role numbers and proven
            // administrative suffixes outside this check. On an unruled table with
            // no proven end, a possible amount in a financial column is ambiguous.
            if (
                h.kind === 'earnings' &&
                body.some((w) => {
                    // A detached sign or grouping separator can also change the value
                    // of a surviving numeric fragment. Do not treat it as blank.
                    if (!financial(w) || !/^(?:[-+−(]?[.,]?\d|[-+−().,]+$)/u.test(w.text)) return false;
                    const owners = monetaryOwners.get(w);
                    if (owners?.length !== 1) return true;
                    const owner = owners[0]!;
                    if (starts.some((s) => s !== owner && Math.abs(s.y - w.y) <= 2.5 * unit)) return true;
                    const band = bounds.get(owner);
                    return !!band && (w.y <= band.top + unit || w.y >= band.bottom - unit);
                }) &&
                !result.issues.slice(tableIssuesBefore).some((i) => i.code === 'unanchored-cell')
            )
                issue(page.page, 'unanchored-cell');
            const tail = tails.get(h.kind);
            const lastGrid = lastStart && gridAt(lastStart.y);
            if (
                i === headers.length - 1 &&
                lastGrid &&
                tail?.row.page === page.page &&
                result.issues.length === issuesBefore
            ) {
                prior = {
                    page: page.page,
                    width: page.width,
                    kind: h.kind,
                    edges: lastGrid,
                    serial: tail.row.serial,
                    openBottom: tail.openBottom,
                    closedEnd:
                        closedEnd !== undefined &&
                        !pendingPrefix &&
                        !tail.openBottom &&
                        bounds.get(lastStart!)?.bottom === closedEnd.bottom,
                };
            }
            // A numbered row without a date anchor must not vanish silently. Ignore footer page numbers
            // outside the serial column; any ambiguous numbers within the column require review.
            for (const w of body.filter((w) => col(w) === 0 && /^\d+$/.test(w.text))) {
                if (!starts.some((s) => Math.abs(s.y - w.y) <= 2.5 * unit)) issue(page.page, 'unanchored-serial');
            }
        }
        if (result.issues.length !== issuesBefore) {
            prior = undefined;
            if (pendingPrefix) {
                issue(pendingPrefix.page, 'unowned-continuation');
                pendingPrefix = undefined;
            }
        }
        for (const kind of tails.keys()) if (kind !== headers.at(-1)!.kind) tails.delete(kind);
    }
    if (pendingPrefix) issue(pendingPrefix.page, 'unowned-continuation');
    for (const rows of [result.insurance, result.earnings]) {
        if (!rows.length) issue(0, 'missing-table');
        rows.forEach((r, i) => {
            if (r.serial !== i + 1) issue(r.page, 'serial-sequence');
        });
    }
    return result;
}
