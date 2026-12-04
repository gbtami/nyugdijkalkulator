import {
    ordinaryRegimeForYear,
    ordinaryRegimesForYear,
    type OrdinaryIncomeKind,
} from './ordinary-insured-contributions.js';
import { favourableDemo } from './favourable.js';
import { installPdfReview } from './pdf/review-ui.js';
import { helpButton, installHelp } from './help.js';
import type { HelpKey } from './help-content.js';
import {
    availableDays,
    calculateForm,
    demoFields,
    earlyFieldId,
    earlyPeriodDefinitions,
    emptyRows,
    FormError,
    parseInteger,
    ordinaryFieldsPresent,
    type OrdinaryIncomeFields,
    type FormFields,
    type RowFields,
} from './form-data.js';

function byId<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing UI element: ${id}`);
    return el as T;
}
const input = (id: string) => byId<HTMLInputElement>(id);
const form = byId<HTMLFormElement>('calculator');
const rows = byId<HTMLTableSectionElement>('rows');
const result = byId('result');
const error = byId('error');
const status = byId('status');
const number = new Intl.NumberFormat('hu-HU');
const decimal = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 3 });
const money = (n: number) => `${number.format(n)} Ft`;
const moneyDecimal = (n: number) => `${new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 2 }).format(n)} Ft`;
const keys = ['regular', 'bonus', 'exempt', 'days'] as const;
const labels = {
    regular: 'kereset jutalom nélkül, forint',
    bonus: 'jutalom, forint',
    exempt: 'adómentes járulékköteles kereset, forint',
    days: 'osztónapok',
};
function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = ''): HTMLElementTagNameMap[K] {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
}
function earlyYear(year: number): year is 1992 | 1993 {
    return year === 1992 || year === 1993;
}
const mode = (year: number) => byId<HTMLSelectElement>(`mode-${year}`);
function appendRow(year: number, title: string, suffix: string, maxDays?: number, group?: string, capHint?: string) {
    const tr = make('tr');
    if (group) tr.dataset.earlyGroup = group;
    const heading = make('th', title);
    heading.scope = 'row';
    tr.append(heading);
    if (capHint) {
        const hint = make('small', capHint);
        hint.className = 'period-cap';
        heading.append(hint);
    }
    for (const key of keys) {
        const cell = make('td');
        tr.append(cell);
        if (key === 'exempt' && year > 1990) {
            const dash = make('span', '—');
            dash.className = 'dash';
            dash.setAttribute('aria-label', 'Nem alkalmazható');
            cell.append(dash);
            continue;
        }
        const field = make('input');
        field.type = 'text';
        field.inputMode = 'numeric';
        field.id = `${key}-${suffix}`;
        field.maxLength = key === 'days' ? 3 : 17;
        field.placeholder = '0';
        field.setAttribute('aria-label', `${title}: ${labels[key]}`);
        field.spellcheck = false;
        cell.append(field);
        if (key === 'days') {
            cell.className = 'day-cell';
            const hint = make('small');
            hint.id = `limit-${suffix}`;
            cell.append(hint);
            field.setAttribute('aria-describedby', hint.id);
            if (maxDays !== undefined) hint.textContent = `max. ${maxDays} nap`;
        }
    }
    rows.append(tr);
}
const regimeLabels: Record<OrdinaryIncomeKind, string> = {
    'primary-sole-proprietor': 'Főfoglalkozású egyéni vállalkozó',
    'primary-company-member': 'Főfoglalkozású társas vállalkozó',
    'standard-entrepreneur': 'Vállalkozó, általános járulékszabály',
    'standard-insured-mandate': 'Biztosított megbízott, csak egészségbiztosítási és nyugdíjjárulék',
    'standard-unified-insured': 'Biztosított, egységes társadalombiztosítási járulék',
};
const hasOrdinary = (year: number) => ordinaryRegimesForYear(year).length > 0;
const hasExtraOrdinary = (year: number) => ordinaryRegimesForYear(year).length > 1;
const slotSuffix = (year: number, extra = false) => (extra ? `extra-${year}` : String(year));
const regimeSelect = (year: number, extra = false) =>
    byId<HTMLSelectElement>(`insured-kind-${slotSuffix(year, extra)}`);
function syncOrdinaryRegime(year: number, extra = false) {
    const suffix = slotSuffix(year, extra),
        selected = regimeSelect(year, extra).value as OrdinaryIncomeKind | '';
    const regime = ordinaryRegimeForYear(year, selected || undefined);
    byId(`insured-window-${suffix}`).textContent = regime
        ? `Támogatott fizetési időszak: ${regime.from} – ${regime.to}; alkalmazott levonás: ${decimal.format(regime.rateTenths / 10)}%.`
        : 'Válassza ki az ellenőrzött járulékszabályt.';
    for (const key of ['paymentFrom', 'paymentTo']) {
        const field = input(`insured-${key}-${suffix}`);
        field.min = regime?.from ?? `${year}-01-01`;
        field.max = regime?.to ?? `${year}-12-31`;
    }
}
function appendOrdinarySlot(details: HTMLElement, year: number, extra = false) {
    const regimes = ordinaryRegimesForYear(year),
        suffix = slotSuffix(year, extra);
    const group = make('div');
    group.className = 'ordinary-fields';
    const regimeLabel = make('label', 'Járulékszabály'),
        select = make('select');
    select.id = `insured-kind-${suffix}`;
    regimeLabel.htmlFor = select.id;
    const placeholder = make('option', 'Válasszon…');
    placeholder.value = '';
    select.append(placeholder);
    for (const regime of regimes) {
        const option = make('option', regimeLabels[regime.kind]);
        option.value = regime.kind;
        select.append(option);
    }
    if (regimes.length === 1) {
        select.value = regimes[0]!.kind;
        select.disabled = true;
    }
    regimeLabel.append(select);
    group.append(regimeLabel);
    const hint = make('p');
    hint.id = `insured-window-${suffix}`;
    details.append(hint);
    for (const [key, title, type] of [
        ['gross', 'Ellenőrzött jövedelemalap (Ft)', 'text'],
        ['paymentFrom', 'Fizetési időszak kezdete', 'date'],
        ['paymentTo', 'Fizetési időszak vége', 'date'],
        ['capDays', 'Együttes plafon napjai', 'text'],
    ] as const) {
        const label = make('label', title),
            field = make('input');
        field.type = type;
        field.id = `insured-${key}-${suffix}`;
        label.htmlFor = field.id;
        if (type === 'text') field.inputMode = 'numeric';
        if (key === 'capDays' && (year > 2012 || extra)) {
            label.hidden = true;
            field.disabled = true;
        }
        label.append(field);
        group.append(label);
    }
    const confirm = make(
        'label',
        'Független forrásból ellenőriztem a jogviszonyt és a biztosítottságot (vállalkozónál a főfoglalkozást), a fizetési dátumokat, az adóköteles nyugdíjalapot, a kiválasztott levonási szabály alkalmazhatóságát azonos alapra, az összes éves jövedelem együttes plafonját (ha van) és az egyszer figyelembe vett osztónapokat. Megbízásnál az igazolt járulékalapot adtam meg, nem a teljes megbízási díjat. Nincs átfedő foglalkozás, ellátás, KATA, eltérő járulékalap, adómentes alap vagy eltérő, átmeneti járulékszabály.',
    );
    confirm.className = 'check';
    const checkbox = make('input');
    checkbox.type = 'checkbox';
    checkbox.id = `insured-confirmed-${suffix}`;
    confirm.prepend(checkbox);
    details.append(group, confirm);
}
function appendOrdinaryFields(year: number) {
    const tr = make('tr'),
        cell = make('td');
    cell.colSpan = 5;
    tr.className = 'ordinary-extra';
    const details = make('details');
    details.id = `insured-panel-${year}`;
    details.append(
        make('summary', 'Egyéb biztosított jövedelem (kísérleti)'),
        make(
            'p',
            'Csak külön ellenőrzött, adóköteles, szükség esetén plafonozott alap. A fenti kereset mezőbe ezeket az összegeket ne írja be. A fenti osztónapok az összes figyelembe vehető kereseti napot egyszer tartalmazzák. Járulékszabályonként egy ellenőrzött összeg adható meg. Az átfedő foglalkozások eltérő szabályai még nem támogatottak.',
        ),
    );
    appendOrdinarySlot(details, year);
    if (hasExtraOrdinary(year)) {
        const extra = make('details');
        extra.id = `insured-panel-extra-${year}`;
        extra.append(make('summary', 'Második, eltérő járulékszabály (kísérleti)'));
        appendOrdinarySlot(extra, year, true);
        details.append(extra);
    }
    cell.append(details);
    tr.append(cell);
    rows.append(tr);
    syncOrdinaryRegime(year);
    if (hasExtraOrdinary(year)) syncOrdinaryRegime(year, true);
}
function readOrdinarySlot(year: number, extra = false): OrdinaryIncomeFields {
    const suffix = slotSuffix(year, extra);
    return {
        ...(hasExtraOrdinary(year) ? { kind: regimeSelect(year, extra).value as OrdinaryIncomeKind | '' } : {}),
        gross: input(`insured-gross-${suffix}`).value,
        paymentFrom: input(`insured-paymentFrom-${suffix}`).value,
        paymentTo: input(`insured-paymentTo-${suffix}`).value,
        capDays: input(`insured-capDays-${suffix}`).value,
        confirmed: input(`insured-confirmed-${suffix}`).checked,
    };
}
function writeOrdinary(row: RowFields) {
    if (!hasOrdinary(row.year)) return;
    for (const extra of [false, true]) {
        if (extra && !hasExtraOrdinary(row.year)) continue;
        const o = extra ? row.additionalOrdinaryIncome : row.ordinaryIncome,
            suffix = slotSuffix(row.year, extra),
            select = regimeSelect(row.year, extra);
        select.value = o?.kind || ordinaryRegimeForYear(row.year)?.kind || '';
        syncOrdinaryRegime(row.year, extra);
        for (const key of ['gross', 'paymentFrom', 'paymentTo', 'capDays'] as const)
            input(`insured-${key}-${suffix}`).value = o?.[key] ?? '';
        input(`insured-confirmed-${suffix}`).checked = o?.confirmed ?? false;
    }
    byId<HTMLDetailsElement>(`insured-panel-${row.year}`).open =
        ordinaryFieldsPresent(row.ordinaryIncome) || ordinaryFieldsPresent(row.additionalOrdinaryIncome);
    if (hasExtraOrdinary(row.year))
        byId<HTMLDetailsElement>(`insured-panel-extra-${row.year}`).open = ordinaryFieldsPresent(
            row.additionalOrdinaryIncome,
        );
}
function buildRows() {
    for (const { year } of emptyRows()) {
        if (earlyYear(year)) {
            const tr = make('tr');
            tr.className = 'early-heading';
            const cell = make('td');
            cell.colSpan = 5;
            const label = make('label', `${year}. – Adatbevitel módja`);
            label.htmlFor = `mode-${year}`;
            const select = make('select');
            select.id = label.htmlFor;
            for (const [value, text] of [
                ['periods', 'Időszakonként (ajánlott)'],
                ['verified', 'Már ellenőrzött éves összeg'],
            ]) {
                const option = make('option', text);
                option.value = value!;
                select.append(option);
            }
            const hint = make('small');
            hint.id = `mode-hint-${year}`;
            select.setAttribute('aria-describedby', hint.id);
            cell.append(label, helpButton('ceiling'), select, hint);
            tr.append(cell);
            rows.append(tr);
            for (const p of earlyPeriodDefinitions(year))
                appendRow(
                    year,
                    `${year}. ${p.label}`,
                    `${year}-${p.period}`,
                    p.maxDays,
                    `${year}-periods`,
                    p.ceiling === null
                        ? 'Nincs felső határ'
                        : p.period === 'march-december'
                          ? '2 500 Ft/nap'
                          : '75 000 Ft/hó',
                );
            appendRow(year, `${year}. éves`, String(year), undefined, `${year}-verified`);
        } else {
            appendRow(year, String(year), String(year));
            if (hasOrdinary(year)) appendOrdinaryFields(year);
        }
    }
}
function readRows(): RowFields[] {
    return emptyRows().map((r) => {
        if (earlyYear(r.year) && mode(r.year).value === 'periods')
            return {
                ...r,
                earlyPeriods: earlyPeriodDefinitions(r.year).map((p) => ({
                    period: p.period,
                    regular: input(earlyFieldId(r.year, p.period, 'regular')).value,
                    bonus: input(earlyFieldId(r.year, p.period, 'bonus')).value,
                    days: input(earlyFieldId(r.year, p.period, 'days')).value,
                })),
            };
        return {
            year: r.year,
            regular: input(`regular-${r.year}`).value,
            bonus: input(`bonus-${r.year}`).value,
            exempt: r.year <= 1990 ? input(`exempt-${r.year}`).value : '',
            days: input(`days-${r.year}`).value,
            capConfirmed: earlyYear(r.year),
            ...(hasOrdinary(r.year) ? { ordinaryIncome: readOrdinarySlot(r.year) } : {}),
            ...(hasExtraOrdinary(r.year) ? { additionalOrdinaryIncome: readOrdinarySlot(r.year, true) } : {}),
        };
    });
}
function readFields(): FormFields {
    return {
        start: input('start').value,
        years: input('years').value,
        days: input('days').value,
        reduced: input('reduced').checked,
        amountYears: input('amount-years').value,
        amountDays: input('amount-days').value,
        rows: readRows(),
        confirmed: input('confirmed').checked,
    };
}
function syncFields() {
    const reduced = input('reduced').checked;
    const advanced = byId<HTMLFieldSetElement>('amount-fields');
    advanced.hidden = !reduced;
    advanced.disabled = !reduced;
    for (const year of [1992, 1993]) {
        const selected = mode(year).value;
        mode(year).dataset.previousMode = selected;
        for (const tr of rows.querySelectorAll<HTMLTableRowElement>(`[data-early-group^="${year}-"]`)) {
            tr.hidden = tr.dataset.earlyGroup !== `${year}-${selected}`;
            for (const field of tr.querySelectorAll('input')) field.disabled = tr.hidden;
        }
        byId(`mode-hint-${year}`).textContent =
            selected === 'periods'
                ? 'Havi plafonnál teljes hónapok; 1993 márciusától összevont időszak. Csak a kiválasztott mód adatai számítanak.'
                : 'Csak függetlenül ellenőrzött, már plafonozott összegek! A nyers éves bruttó kereset nem elegendő.';
    }
    let total = 0,
        invalid = false;
    for (const r of readRows()) {
        const max = availableDays(r.year, input('start').value);
        byId(`limit-${r.year}`).textContent = `max. ${max} nap`;
        if (earlyYear(r.year) && r.earlyPeriods) {
            for (const p of r.earlyPeriods) {
                const def = earlyPeriodDefinitions(r.year).find((d) => d.period === p.period)!;
                try {
                    total += parseInteger(p.days, '', '', 0, def.maxDays, true);
                } catch {
                    invalid = true;
                }
            }
            continue;
        }
        try {
            total += parseInteger(r.days, '', '', 0, max, true);
        } catch {
            invalid = true;
        }
    }
    byId('day-summary').textContent = invalid
        ? 'Az osztónapok között hibás érték van.'
        : `Megadott osztónapok: ${number.format(total)}`;
}
function clearResult() {
    result.hidden = true;
    for (const id of ['pension', 'result-context', 'breakdown', 'annual']) byId(id).replaceChildren();
    byId<HTMLDetailsElement>('annual-details').open = false;
}
function clearError() {
    error.hidden = true;
    error.textContent = '';
    for (const el of document.querySelectorAll(
        '#calculator [aria-invalid], #start[aria-invalid], #pdf-file[aria-invalid], #pdf-review[aria-invalid]',
    )) {
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-errormessage');
    }
}
function writeFields(fields: FormFields) {
    input('start').value = fields.start;
    input('years').value = fields.years;
    input('days').value = fields.days;
    input('reduced').checked = fields.reduced;
    input('amount-years').value = fields.amountYears;
    input('amount-days').value = fields.amountDays;
    input('confirmed').checked = fields.confirmed;
    for (const r of fields.rows) {
        writeOrdinary(r);
        for (const key of keys) if (key !== 'exempt' || r.year <= 1990) input(`${key}-${r.year}`).value = r[key];
        if (earlyYear(r.year)) {
            mode(r.year).value = r.capConfirmed ? 'verified' : 'periods';
            for (const def of earlyPeriodDefinitions(r.year)) {
                const period = r.earlyPeriods?.find((p) => p.period === def.period);
                for (const key of ['regular', 'bonus', 'days'] as const)
                    input(earlyFieldId(r.year, def.period, key)).value = period?.[key] ?? '';
            }
        }
    }
    clearResult();
    clearError();
    syncFields();
    byId('earnings').scrollTo(0, 0);
}
function showResult(calc: ReturnType<typeof calculateForm>, fields: FormFields) {
    byId('pension').textContent = money(calc.final);
    byId('result-context').textContent =
        `${fields.start.replaceAll('-', '. ')}. · ${Number(fields.years) >= 20 ? 'Teljes nyugdíj' : 'Résznyugdíj'} (a megadott szolgálati idő alapján)`;
    if (calc.annual.some((r) => r.ordinaryInsuredContributions.length))
        byId('result-context').append(
            make('br'),
            make(
                'span',
                'Kísérleti nem munkaviszonyból származó jövedelem nettósítása: független hatósági számpéldával még nem igazolt.',
            ),
        );
    const incomplete = pdfReview.incompleteYears(fields);
    if (incomplete.length)
        byId('result-context').append(
            make('br'),
            make(
                'span',
                `HIÁNYOS TESZTSZÁMÍTÁS – nem nyugdíjbecslés. Nem teljesen figyelembe vett évek: ${incomplete.join(', ')}. A tényleges összeg magasabb vagy alacsonyabb is lehet.`,
            ),
        );
    const items: [string, string][] = [
        ['Minimálisan szükséges osztónapok', number.format(calc.requiredDays)],
        ['Figyelembe vett osztónapok', number.format(calc.days)],
        ['Összes valorizált nettó kereset', money(calc.total)],
        ['Napi átlagkereset', moneyDecimal(calc.daily)],
        ['Havi átlagkereset', money(calc.monthly)],
        ['Degresszió utáni havi átlag', money(calc.degressed)],
        ['Összeghez figyelembe vett teljes évek', number.format(calc.serviceYears)],
        ['Szolgálati idő szerinti szorzó', `${decimal.format(calc.percent)}%`],
        ['Szorzó alkalmazása után', moneyDecimal(calc.scaled)],
        ['Minimumszabály alkalmazható', calc.minimumEligible ? 'Igen' : 'Nem'],
        ['Minimumszabály utáni, kerekített alap', money(calc.base)],
        ['Felfelé kerekítés 5 Ft-ra', money(calc.final)],
    ];
    const dl = byId('breakdown');
    const helpByLabel: Record<string, HelpKey> = {
        'Összes valorizált nettó kereset': 'valorisation',
        'Degresszió utáni havi átlag': 'degression',
        'Minimumszabály alkalmazható': 'minimum',
        'Figyelembe vett osztónapok': 'days',
    };
    for (const [label, value] of items) {
        const dt = make('dt', label);
        const key = helpByLabel[label];
        if (key) dt.append(' ', helpButton(key));
        dl.append(dt, make('dd', value));
    }
    const annual = byId('annual');
    for (const r of calc.annual) {
        const tr = make('tr');
        const th = make('th', String(r.year));
        th.scope = 'row';
        for (const c of r.ordinaryInsuredContributions)
            th.append(make('small', `${regimeLabels[c.kind]}: ${money(c.gross)}, levonás: ${money(c.contributions)}`));
        tr.append(th);
        const values = [
            r.days,
            r.eligibleGross,
            r.regularAfterContributions + r.bonusAfterContributions + r.exemptAfterContributions,
            r.tax,
            r.net,
        ];
        for (const v of values) tr.append(make('td', number.format(v)));
        tr.append(make('td', decimal.format(r.factorThousandths / 1000)), make('td', number.format(r.valorised)));
        annual.append(tr);
    }
    result.hidden = false;
    status.textContent = 'A tesztszámítás elkészült.';
    byId('result-title').focus();
}
buildRows();
installHelp();
syncFields();
const pdfReview = installPdfReview({
    readFields,
    writeRows(proposed) {
        for (const r of proposed) {
            writeOrdinary(r);
            for (const key of keys) if (key !== 'exempt' || r.year <= 1990) input(`${key}-${r.year}`).value = r[key];
        }
        invalidateCalculation();
        syncFields();
    },
    invalidate: invalidateCalculation,
    focusOrdinary(year) {
        byId<HTMLDetailsElement>(`insured-panel-${year}`).open = true;
        input(`insured-gross-${year}`).focus();
    },
    focusYear(year) {
        const target = earlyYear(year) ? mode(year) : input(`regular-${year}`);
        target.focus();
    },
    resetAll: () => byId('clear').click(),
});
function invalidateCalculation() {
    clearResult();
    clearError();
    status.textContent = '';
    input('confirmed').checked = false;
}
function invalidateOrdinary(year: number) {
    if (!hasOrdinary(year)) return;
    input(`insured-confirmed-${year}`).checked = false;
    if (hasExtraOrdinary(year)) input(`insured-confirmed-extra-${year}`).checked = false;
}
function handleFormInput(event: Event) {
    if (event.target instanceof HTMLInputElement) {
        const m = event.target.id.match(/^(?:insured-(?!confirmed)[A-Za-z]+(?:-extra)?|regular|bonus|days)-(\d{4})$/);
        if (m) invalidateOrdinary(Number(m[1]));
        if (event.target.id === 'start') for (const { year } of emptyRows()) invalidateOrdinary(year);
    }
    if (event.target instanceof HTMLSelectElement && /^insured-kind-(?:extra-)?\d{4}$/.test(event.target.id)) {
        const year = Number(event.target.id.slice(-4));
        invalidateOrdinary(year);
        syncOrdinaryRegime(year, event.target.id.includes('-extra-'));
    }
    if (event.target instanceof HTMLSelectElement && /^mode-199[23]$/.test(event.target.id)) {
        const select = event.target;
        const year = select.id.slice(5);
        const previous = select.dataset.previousMode;
        if (previous && previous !== select.value) {
            const previousFields = [
                ...rows.querySelectorAll<HTMLInputElement>(`[data-early-group="${year}-${previous}"] input`),
            ];
            if (
                previousFields.some((field) => field.value.trim()) &&
                !window.confirm(
                    'Az adatbeviteli mód váltása törli az adott év eddig megadott kereseti adatait. Folytatja?',
                )
            ) {
                select.value = previous;
                return;
            }
            for (const field of previousFields) field.value = '';
        }
    }
    clearResult();
    clearError();
    status.textContent = '';
    if (event.target !== input('confirmed')) input('confirmed').checked = false;
    syncFields();
    pdfReview.refresh();
}
form.addEventListener('input', handleFormInput);
// The shared commencement date is outside the manual form, so listen separately.
input('start').addEventListener('input', handleFormInput);
form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearError();
    clearResult();
    status.textContent = '';
    try {
        const fields = readFields();
        pdfReview.assertReady(fields);
        showResult(calculateForm(fields), fields);
    } catch (e) {
        // Do not expose raw engine errors, values or stack traces in the UI or console.
        error.textContent =
            e instanceof FormError
                ? e.message
                : 'A megadott adatokkal a számítás nem végezhető el. Ellenőrizze a kereseteket, a történeti felsőhatárokat és az előnézet korlátait.';
        error.hidden = false;
        const target = e instanceof FormError ? document.getElementById(e.field) : null;
        if (target) {
            for (let panel = target.closest('details'); panel; panel = panel.parentElement?.closest('details') ?? null)
                panel.open = true;
            target.setAttribute('aria-invalid', 'true');
            target.setAttribute('aria-errormessage', 'error');
            target.focus();
        } else {
            error.tabIndex = -1;
            error.focus();
        }
    }
});
byId('demo').addEventListener('click', () => {
    if (
        [...rows.querySelectorAll('input')].some((field) =>
            field.type === 'checkbox' ? field.checked : field.value.trim(),
        ) ||
        input('years').value ||
        input('amount-years').value ||
        input('days').value ||
        input('amount-days').value
    ) {
        if (!window.confirm('A mintaadatok felülírják a jelenlegi adatokat. Folytatja?')) return;
    }
    pdfReview.reset();
    writeFields(demoFields());
    status.textContent = 'A kitalált mintaadatok betöltve. Erősítse meg a feltételeket, majd indítsa el a számítást.';
    const region = byId('earnings');
    const firstDemoRow = byId('regular-2006').closest('tr')!;
    region.scrollTop = Math.max(
        0,
        firstDemoRow.getBoundingClientRect().top -
            region.getBoundingClientRect().top -
            region.querySelector('thead')!.getBoundingClientRect().height,
    );
});
byId('clear').addEventListener('click', () => {
    pdfReview.reset();
    writeFields({
        start: '',
        years: '',
        days: '',
        reduced: false,
        amountYears: '',
        amountDays: '',
        rows: emptyRows(),
        confirmed: false,
    });
    status.textContent = 'A megadott adatok és az eredmény törölve.';
    input('start').focus();
});
// Disabled in static HTML until all event listeners are installed.
for (const id of ['demo', 'clear', 'calculate']) byId<HTMLButtonElement>(id).disabled = false;

// Fixed invented example: entirely independent of uploaded and manual data.
const favourable = favourableDemo();
for (const [label, value] of [
    ['Ellátás beszámításával', `${number.format(favourable.included.final)} Ft/hó`],
    ['Ellátás nélkül', `${number.format(favourable.excluded.final)} Ft/hó`],
    ['Havi különbség', `${number.format(favourable.difference)} Ft`],
    [
        'Kedvezőbb változat',
        favourable.preferred === 'included'
            ? 'Beszámítással'
            : favourable.preferred === 'excluded'
              ? 'Beszámítás nélkül'
              : 'Azonos összeg',
    ],
] as const) {
    const term = document.createElement('dt'),
        description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    byId('favourable-demo').append(term, description);
}
