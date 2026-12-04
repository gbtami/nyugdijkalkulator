import { benefitLabels } from './registry-layout.js';
import type { RegistryReview } from './annual-review.js';
import type { CategoryHint, SourceRow, EarningsRow, InsuranceRow } from './registry-layout.js';
import { sourceNumber, sourceRecordsForYear } from './source-records.js';

const categories: Record<CategoryHint, string> = {
    'passive-sickness': 'Passzív táppénz – önálló szolgálati idő lehet',
    employee: 'Munkaviszony / munkaviszony jellegű jogviszony',
    unpaid: 'Bér nélküli időszak',
    'conditional-benefit': 'Feltételesen beszámítható ellátás lehet',
    'casual-employment': 'Alkalmi / egyszerűsített foglalkoztatás',
    'agricultural-producer': 'Mezőgazdasági őstermelő',
    'agricultural-cooperative': 'Mezőgazdasági szövetkezeti tag',
    'self-employed': 'Egyéni vállalkozó',
    'company-member': 'Társas vállalkozó / Kft. tag',
    'primary-company-member': 'Társas vállalkozás biztosított (főfoglalkozású) tagja (JEL)',
    'mixed-insured': 'Munkaviszony és egyéb biztosítási jogviszony (JENYI)',
    contractor: 'Megbízási jogviszony',
    'long-term-mandate': 'Tartós megbízási jogviszony (2026-tól)',
    'other-work': 'Munkavégzésre irányuló egyéb jogviszony (nem igazolt járulékrendszer)',
    ekho: 'EKHO megjelölés (nem igazolt számítási alap)',
    other: 'Egyéb jogcím',
    ambiguous: 'Nem egyértelmű jogcím',
};
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = ''): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
}
const date = (iso: string) => iso.replaceAll('-', '.') + '.';
function field(list: HTMLDListElement, label: string, value: string) {
    list.append(el('dt', label), el('dd', value));
}
function record(row: SourceRow, expanded: boolean) {
    const detail = el('details');
    detail.className = 'pdf-source-record';
    detail.open = expanded;
    detail.append(el('summary', `${row.page}. oldal / ${row.serial}. sorszám · ${date(row.start)} – ${date(row.end)}`));
    const list = el('dl');
    list.className = 'pdf-source-fields';
    field(
        list,
        'Felismert jogcím (nem jogi minősítés)',
        row.childCareSicknessBenefit
            ? 'Gyermekápolási táppénz'
            : row.accidentSicknessBenefit
              ? 'Baleseti táppénz – bér nélküli időszak'
              : row.sicknessBenefit
                ? 'Táppénz – bér nélküli időszak'
                : row.unpaidLeave
                  ? 'Fizetés nélküli szabadság'
                  : row.benefitKind
                    ? `${benefitLabels[row.benefitKind]} – feltételesen beszámítható ellátás`
                    : categories[row.category ?? 'ambiguous'],
    );
    if (row.paidSickLeaveEvidence) field(list, 'További megjelölés', 'Betegszabadság – fizetett időszak, nem táppénz');
    if (row.casualEmploymentEvidence)
        field(list, 'További megjelölés', 'Alkalmi / egyszerűsített foglalkoztatás – nem igazolt ellátási alap');
    if (row.cooperativeEvidence) field(list, 'További megjelölés', 'Szövetkezeti tag – külön ellenőrzendő');
    if (row.cooperativeSubtype)
        field(
            list,
            'Jogviszony megnevezése',
            row.cooperativeSubtype === 'employment' ? 'Munkaviszony jellegű' : 'Vállalkozási jellegű',
        );
    if (row.agriculturalCooperativeEvidence && row.category !== 'agricultural-cooperative')
        field(list, 'További megjelölés', 'Mezőgazdasági szövetkezeti tag – külön ellenőrzendő');
    if (row.agriculturalProducerEvidence) field(list, 'További megjelölés', 'Őstermelő – nem igazolt számítási alap');
    if (row.kataEvidence) field(list, 'További megjelölés', 'KATA – nem igazolt ellátási alap');
    if (row.ekhoEvidence && row.category !== 'ekho') field(list, 'További megjelölés', categories.ekho);
    detail.append(list);
    return { detail, list };
}
function insuranceRecord(row: InsuranceRow, expanded: boolean) {
    const { detail, list } = record(row, expanded);
    field(list, 'Figyelembe vehető napok száma', sourceNumber(row.recognisedDays, 'nap'));
    if (row.tenHourWorkdays !== undefined)
        field(list, '10 órás munkanapok száma', sourceNumber(row.tenHourWorkdays, 'nap'));
    return detail;
}
function earningsRecord(row: EarningsRow, expanded: boolean) {
    const { detail, list } = record(row, expanded);
    field(list, 'Munkabérrel ellátatlan napok', sourceNumber(row.unpaidDays, 'nap'));
    field(list, 'Járulékköteles jövedelem', sourceNumber(row.regular, 'Ft'));
    field(list, 'Járulékköteles jutalom', sourceNumber(row.bonus, 'Ft'));
    field(list, 'Járulékköteles részesedés', sourceNumber(row.profitShare, 'Ft'));
    field(list, 'Járulékköteles adómentes jövedelem', sourceNumber(row.exemptRegular, 'Ft'));
    field(list, 'Járulékköteles adómentes jutalom', sourceNumber(row.exemptBonus, 'Ft'));
    field(list, 'Járulékalapot képező összeg', sourceNumber(row.contributionBase, 'Ft'));
    field(list, 'Befizetett nyugdíjcélú járulék', sourceNumber(row.paidPensionContribution, 'Ft'));
    return detail;
}

/** One native, read-only dialog. No raw PDF text, rendering, URLs or edits. */
export function installSourceDialog() {
    const dialog = document.querySelector<HTMLDialogElement>('#pdf-source-dialog')!;
    const title = document.querySelector<HTMLElement>('#pdf-source-title')!;
    const body = document.querySelector<HTMLElement>('#pdf-source-body')!;
    const close = document.querySelector<HTMLButtonElement>('#pdf-source-close')!;
    const clear = () => {
        title.textContent = '';
        body.replaceChildren();
    };
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        if (!dialog.open) clear();
    });
    return {
        reset() {
            if (dialog.open) dialog.close();
            clear();
        },
        show(review: RegistryReview, year: number, warnings: readonly string[]) {
            if (dialog.open) return;
            const entry = review.years.find((y) => y.year === year);
            if (!entry) return;
            const { insurance, earnings } = sourceRecordsForYear(review, year);
            title.textContent = `${year}. év – forrássorok`;
            body.replaceChildren(
                el(
                    'p',
                    'A PDF-ből kiolvasott mezők, nem ellenőrzött adatok. A jogcím a felismert kategória, nem a dokumentum teljes szövege. Az üres mező nem azonos a nullával. A sor teljes időszakát mutatjuk, nem csak a kiválasztott évet.',
                ),
            );
            const c = entry.candidate ?? entry.partialCandidate;
            if (c) {
                const list = el('dl');
                list.className = 'pdf-source-fields';
                field(list, 'Kereset', sourceNumber(c.regular, 'Ft'));
                field(list, 'Jutalom', sourceNumber(c.bonus, 'Ft'));
                field(list, 'Adómentes kereset', sourceNumber(c.exempt, 'Ft'));
                field(list, 'Osztónapok', sourceNumber(c.days, 'nap'));
                body.append(
                    el(
                        'h3',
                        entry.candidate
                            ? 'Ellenőrizendő éves javaslat'
                            : 'Részleges éves javaslat (nem teljes kereset)',
                    ),
                    list,
                    el(
                        'p',
                        'A javaslat a felismert munkaviszony kereseti mezőit összegzi. Az osztónapok a megfelelő kereseti időszakok naptári napjai, az azonosított bér nélküli napok egyszeri levonásával. A biztosítási napok és a befizetett járulék nem közvetlen számítási bemenetek.',
                    ),
                );
                if (year >= 1988 && year <= 1990 && c.exempt > 0)
                    body.append(
                        el(
                            'p',
                            'Az éves adómentes kereset a figyelembe vett adómentes jövedelem és adómentes jutalom együttes bruttó összege. A számítás járulékot von le, képzett személyi jövedelemadót nem.',
                        ),
                    );
            } else
                body.append(
                    el(
                        'p',
                        'Ehhez az évhez nincs átvehető éves javaslat. Az éves táblázatban jelzett problémákat külön kell ellenőrizni.',
                    ),
                );
            if (warnings.length) {
                const list = el('ul');
                for (const warning of warnings) list.append(el('li', warning));
                body.append(el('h3', 'Ellenőrzendő problémák'), list);
            }
            const expanded = insurance.length + earnings.length <= 4;
            body.append(el('h3', `Biztosítási jogviszonyok (${insurance.length})`));
            if (insurance.length) for (const row of insurance) body.append(insuranceRecord(row, expanded));
            else body.append(el('p', 'Nincs azonosított biztosítási forrássor.'));
            body.append(el('h3', `Jövedelmi adatok / bér nélküli időszakok (${earnings.length})`));
            if (earnings.length)
                for (const row of earnings) {
                    const detail = earningsRecord(row, expanded);
                    if (entry.partialCandidate) {
                        const used = entry.partialSources?.some((r) => r.page === row.page && r.serial === row.serial);
                        detail.append(
                            el(
                                'p',
                                used
                                    ? 'A részleges javaslatban figyelembe vett sor (kereset vagy bér nélküli időszak).'
                                    : 'A részleges javaslatból kihagyott sor; jogi ellenőrzés szükséges.',
                            ),
                        );
                    }
                    body.append(detail);
                }
            else body.append(el('p', 'Nincs azonosított jövedelmi forrássor. Ez nem bizonyítja a kereset hiányát.'));
            dialog.showModal();
            body.scrollTop = 0;
            close.focus();
        },
    };
}
