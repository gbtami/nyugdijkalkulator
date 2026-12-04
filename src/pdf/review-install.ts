import { divisorDraft, planDivisorDraft } from './divisor-draft.js';
import { ordinaryBaseDraft, planOrdinaryDraft, jenyiSalaryDraft, planJenyiSalaryDraft } from './ordinary-draft.js';
import { installSourceDialog } from './source-dialog.js';
import { readPdfReview } from './browser-reader.js';
import type { RegistryReview } from './annual-review.js';
import { FormError, validStart, type FormFields, type RowFields } from '../form-data.js';
import { hasEnteredValues, PrefillSession, type YearStatus } from './prefill.js';
import { messages } from './review-copy.js';
import { el, number, button } from './review-dom.js';

import { renderPdfResult } from './review-baseline.js';

interface ReviewForm {
    readFields(): FormFields;
    writeRows(rows: readonly RowFields[]): void;
    invalidate(): void;
    focusYear(year: number): void;
    focusOrdinary(year: number): void;
    resetAll(): void;
}
const stateLabels: Record<YearStatus, string> = {
    pending: 'Ellenőrzésre vár',
    changed: 'Módosítva – újra ellenőrizendő',
    unsupported: 'Nem támogatott eset',
    imported: 'Átvéve és ellenőrizve',
    manual: 'Kézzel ellenőrizve',
    'no-earnings': 'Kereset nélküli évként ellenőrizve',
    partial: 'Részleges javaslat átvéve',
    'simplified-manual': 'Részleges kézi adat elfogadva',
    omitted: 'Kihagyva a hiányos tesztszámításból',
};
export function installPdfReview(form: ReviewForm, readReview = readPdfReview) {
    const file = document.querySelector<HTMLInputElement>('#pdf-file')!;
    const start = document.querySelector<HTMLInputElement>('#start')!;
    const pdfStatus = document.querySelector<HTMLElement>('#pdf-status')!;
    const baselineOutput = document.querySelector<HTMLElement>('#pdf-estimate')!;
    const status = el('p');
    status.setAttribute('role', 'status');
    const output = document.querySelector<HTMLElement>('#pdf-review')!;
    const clear = document.querySelector<HTMLButtonElement>('#pdf-clear')!;
    const sourceDialog = installSourceDialog();
    let current: AbortController | undefined, session: PrefillSession | undefined;
    const controls = new Map<
        number,
        { state: HTMLElement; select?: HTMLInputElement; manual: HTMLButtonElement; empty: HTMLButtonElement }
    >();
    let summary: HTMLElement | undefined, transfer: HTMLButtonElement | undefined, batch: HTMLButtonElement | undefined;
    function reset() {
        sourceDialog.reset();
        current?.abort();
        current = undefined;
        session = undefined;
        controls.clear();
        summary = undefined;
        transfer = undefined;
        batch = undefined;
        file.value = '';
        file.disabled = false;
        start.disabled = false;
        output.replaceChildren();
        output.hidden = true;
        baselineOutput.replaceChildren();
        baselineOutput.hidden = true;
        status.textContent = '';
        pdfStatus.textContent = '';
        clear.disabled = true;
    }
    function refresh() {
        if (!session) return;
        const fields = form.readFields();
        for (const [year, c] of controls) {
            const state = session.status(fields, year),
                row = fields.rows.find((r) => r.year === year)!;
            const filled = hasEnteredValues(row);
            c.state.textContent = stateLabels[state];
            c.state.className = [
                'pending',
                'changed',
                'unsupported',
                'partial',
                'simplified-manual',
                'omitted',
            ].includes(state)
                ? 'pdf-warning'
                : 'pdf-candidate';
            c.manual.disabled = state === 'unsupported' || !filled;
            c.empty.disabled = state === 'unsupported' || filled;
            const entry = session.review.years.find((y) => y.year === year)!;
            const incomplete =
                session.simplified &&
                entry.issues.length > 0 &&
                (entry.sources.length > 0 || entry.insuranceSources.length > 0);
            c.manual.textContent = incomplete ? 'Részleges kézi adat elfogadása' : 'Megadott adat ellenőrizve';
            c.empty.textContent = incomplete ? 'Év kihagyása (részleges)' : 'Nincs kereset';
            c.manual.setAttribute('aria-label', `${year}: ${c.manual.textContent}`);
            c.empty.setAttribute('aria-label', `${year}: ${c.empty.textContent}`);
            if (c.select) {
                c.select.disabled = filled || state === 'unsupported' || (!entry.candidate && !session.simplified);
                if (c.select.disabled) c.select.checked = false;
            }
        }
        const pending = session.pending(fields).length;
        summary!.textContent = pending
            ? `${pending} év ellenőrzése még szükséges. A kézi tesztszámítás addig nem indítható.`
            : (session.simplified
                  ? 'Minden évhez rögzített döntés tartozik. A hiányos tesztszámítás nem nyugdíjbecslés. '
                  : 'Minden év ellenőrzött. ') +
              'Ellenőrizze a teljes szolgálati időt és erősítse meg a számítás feltételeit.';
        batch!.disabled = !session.blankReviewYears(fields).length;
        transfer!.disabled = ![...controls.values()].some((c) => c.select?.checked && !c.select.disabled);
    }
    function apply() {
        if (!session) return;
        const selected = [...controls].filter(([, c]) => c.select?.checked && !c.select.disabled).map(([year]) => year);
        if (!selected.length) return;
        const partial = selected.filter((year) => !session!.review.years.find((y) => y.year === year)!.candidate);
        if (
            partial.length &&
            !window.confirm(
                `Részleges javaslatok: ${partial.join(', ')}. A ki nem választott forrássorok jövedelme és esetleges további osztónapjai kimaradnak. Ez nem kedvezőbb vagy teljes jogszabály szerinti számítás; az összeg magasabb vagy alacsonyabb is lehet. Átveszi a forrással ellenőrzött részleges adatokat?`,
            )
        )
            return;
        if (
            !window.confirm(
                'A kijelölt éves javaslatokat összevetette a forrásdokumentummal, és a normál keresetként való besorolásukat, valamint az osztónapokat is ellenőrizte? Csak üres sorokba kerülnek adatok.',
            )
        )
            return;
        try {
            const proposed = session.planTransfer(form.readFields(), selected);
            form.writeRows(proposed);
            session.confirmTransfer(form.readFields(), selected);
            status.textContent = `${proposed.length} év átvéve (${partial.length} részleges). A többi évet és a szolgálati időt külön ellenőrizze.`;
        } catch {
            status.textContent =
                'Az átvétel nem igazolható. Ellenőrizze a kalkulátor mezőit; meglévő adatokat nem írunk felül.';
        }
        refresh();
    }
    function manual(year: number, kind: 'manual' | 'no-earnings') {
        if (!session) return;
        const entry = session.review.years.find((y) => y.year === year)!;
        const incomplete =
            session.simplified &&
            entry.issues.length > 0 &&
            (entry.sources.length > 0 || entry.insuranceSources.length > 0);
        const message = incomplete
            ? `${year}: ${kind === 'manual' ? 'Csak az önállóan ellenőrzött, normál számításhoz alkalmas keresetet és hozzá tartozó osztónapokat használja?' : 'Kihagyja az egész év keresetét és osztónapjait?'} A fennmaradó tételek nem tekinthetők nulla keresetnek vagy jogszerűen kizárt ellátásnak. Az eredmény hiányos, magasabb vagy alacsonyabb is lehet.`
            : kind === 'manual'
              ? `${year}: a kalkulátorban szereplő keresetet, osztónapokat és a történeti felső határt (ha szükséges) független forrásból ellenőrizte? Az adott év teljes, és nem igényel a felület által nem támogatott különleges számítást?`
              : `${year}: függetlenül ellenőrizte, hogy erre az évre nincs figyelembe veendő kereset vagy osztónap, és nincs megoldatlan különleges eset? Az üres PDF-mező önmagában nem elegendő.`;
        if (!window.confirm(message)) return;
        try {
            if (incomplete)
                session.resolveSimplified(form.readFields(), year, kind === 'manual' ? 'simplified-manual' : 'omitted');
            else session.resolveManually(form.readFields(), year, kind);
            form.invalidate();
            status.textContent = `${year}. év ellenőrzése rögzítve.`;
        } catch {
            status.textContent =
                'Az év nem jelölhető ellenőrzöttnek. Ellenőrizze az adatokat és a támogatott eseteket.';
        }
        refresh();
    }
    function render(review: RegistryReview) {
        const count = review.years.filter((y) => y.candidate !== null).length,
            partialCount = review.years.filter((y) => y.partialCandidate).length;
        baselineOutput.replaceChildren(renderPdfResult(review));
        baselineOutput.hidden = false;
        output.replaceChildren(
            el('h3', 'Éves adatok ellenőrzése – kézi fejlesztői teszt'),
            el(
                'p',
                `Kiolvasott forrássorok a számítás időszakából: ${review.sourceRecords.insurance.length} jogviszony, ${review.sourceRecords.earnings.length} jövedelmi vagy bér nélküli sor.`,
            ),
            el(
                'p',
                `${count} teljes és ${partialCount} részleges javaslat készült; ${review.years.length - count - partialCount} évhez nincs átvehető javaslat. A részleges és hiányzó adatok külön ellenőrzést igényelnek. Jelölje ki a forrással összevetett javaslatokat. Már kitöltött sorokat nem írunk felül.`,
            ),
        );
        if (review.coverage)
            output.append(
                el(
                    'p',
                    `A határozatban talált időszak: ${review.coverage.start} – ${review.coverage.end}; jogosultsági szolgálati idő: ${review.coverage.years} év ${review.coverage.days} nap. A nyugdíj kezdőnapjáig és az összeghez elismert időt kézzel adja meg; ezt nem másoljuk át.`,
                ),
            );
        for (const code of review.serviceIssues) output.append(el('p', messages[code]));
        if (review.layoutIssues.length) {
            const details = el('details');
            details.append(el('summary', 'Szerkezeti hibák helye és típusa'));
            const list = el('ul');
            const descriptions: Record<string, string> = {
                'invalid-page': 'Érvénytelen oldalméret',
                'unrecognised-header': 'Ismeretlen táblázatfejléc',
                'unrecognised-page': 'Nem azonosítható oldal',
                'no-rows': 'Nincs azonosítható adatsor',
                'invalid-row': 'Érvénytelen adatsor vagy számmező',
                'column-boundary': 'Dátum vagy szám átnyúlik egy oszlophatáron',
                'unowned-continuation': 'Nem azonosítható sorhoz tartozó folytatás',
                'unanchored-cell': 'Nem egyértelmű sorhoz tartozó dátum vagy számmező',
                'unanchored-serial': 'Dátum nélküli sorszám',
                'missing-table': 'Hiányzó táblázat',
                'serial-sequence': 'Hiányzó vagy ismétlődő sorszám',
            };
            for (const { page, code } of review.layoutIssues)
                list.append(
                    el(
                        'li',
                        `${page ? `${page}. oldal` : 'Dokumentum'}: ${descriptions[code] ?? 'Ismeretlen szerkezeti hiba'}`,
                    ),
                );
            details.append(list);
            output.append(details);
        }
        if (review.years.some((y) => y.conditionalSources.length))
            output.append(
                el(
                    'p',
                    'Kedvezőbb számítás: az ellátások és az alattuk szerzett keresetek jogi ellenőrzést igényelnek. A teljes jogszabály szerinti kedvezőbb számítás még nem támogatott.',
                ),
            );
        const enable = button('Hiányos tesztszámítás engedélyezése', () => {
            if (
                !session ||
                !window.confirm(
                    'A részleges számítás nem nyugdíjbecslés. A nem támogatott tételek kihagyása felfelé vagy lefelé torzíthatja az eredményt. Az éves hiányokat egyenként kell elfogadni. A mód a PDF törléséig aktív. Folytatja?',
                )
            )
                return;
            session.enableSimplified();
            enable.disabled = true;
            enable.textContent = 'Hiányos tesztmód aktív';
            form.invalidate();
            refresh();
        });
        output.append(
            enable,
            el(
                'p',
                'Alapértelmezésben csak teljes javaslat vehető át. A részleges javaslatok külön engedélyezéssel vehetők át. A szerkezeti hibák és a nem azonosítható dokumentumidőszak továbbra is kizárják a számítást.',
            ),
        );
        output.append(
            el(
                'p',
                'A hiányzó vagy eltérő adatokat a lenti kézi kereseti táblázatban adja meg. Utána itt jelölje az évet ellenőrzöttnek. Kereset nélküli év csak külön megerősítéssel fogadható el. A kezdőnap módosításához törölje az adatokat, majd importálja újra a PDF-et.',
            ),
        );
        summary = el('p');
        summary.setAttribute('role', 'status');
        output.append(summary, status);
        output.append(
            el(
                'p',
                'Az éves javaslat hiánya önmagában nem jelenti, hogy a kiolvasás sikertelen volt vagy nincs kereset. A Forrássorok gombbal a nem átvehető évek kiolvasott adatai is megtekinthetők.',
            ),
        );
        const toolbar = el('div');
        toolbar.className = 'toolbar';
        const selectAll = button('Minden átvehető javaslat kijelölése', () => {
            for (const c of controls.values()) if (c.select && !c.select.disabled) c.select.checked = true;
            refresh();
        });
        transfer = button('Kijelölt adatok átvétele', apply);
        transfer.disabled = true;
        batch = button('Üres, forrássor nélküli évek ellenőrzése', () => {
            if (!session) return;
            const years = session.blankReviewYears(form.readFields());
            if (
                !years.length ||
                !window.confirm(
                    `Ezekben az években nincs azonosított forrássor: ${years.join(', ')}. Ez önmagában NEM igazolja a kereset hiányát. Független forrásból mindegyik évre ellenőrizte, hogy nincs figyelembe veendő kereset vagy osztónap, illetve különleges eset?`,
                )
            )
                return;
            try {
                session.resolveBlankYears(form.readFields(), years);
                form.invalidate();
                status.textContent = `${years.length} kereset nélküli év ellenőrzése rögzítve.`;
            } catch {
                status.textContent = 'A csoportos ellenőrzés nem rögzíthető.';
            }
            refresh();
        });
        toolbar.append(selectAll, transfer, batch);
        output.append(toolbar);
        const wrapper = el('div');
        wrapper.className = 'table-wrap pdf-table';
        wrapper.tabIndex = 0;
        wrapper.setAttribute('role', 'region');
        wrapper.setAttribute('aria-label', 'PDF éves adatok ellenőrzése');
        const table = el('table');
        const thead = el('thead'),
            tr = el('tr');
        for (const label of [
            'Év',
            'Javasolt kereset (Ft)',
            'Javasolt jutalom (Ft)',
            'Javasolt adómentes (Ft)',
            'Javasolt osztónap',
            'Ellenőrzés és átvétel',
        ]) {
            const th = el('th', label);
            th.scope = 'col';
            tr.append(th);
        }
        thead.append(tr);
        const body = el('tbody');
        for (const y of review.years) {
            const tr = el('tr'),
                th = el('th', String(y.year));
            th.scope = 'row';
            tr.append(th);
            const c = y.candidate ?? y.partialCandidate;
            for (const value of c ? [c.regular, c.bonus, c.exempt, c.days] : [null, null, null, null])
                tr.append(el('td', value === null ? '—' : number.format(value)));
            const cell = el('td');
            cell.append(
                el(
                    'span',
                    y.candidate
                        ? 'Teljes javaslat (ellenőrizendő)'
                        : `${c ? 'Részleges javaslat.' : 'Nincs átvehető javaslat.'} ${y.issues.map((i) => messages[i]).join(' ')}`,
                ),
            );
            cell.append(
                el(
                    'small',
                    `Kiolvasott forrássorok: ${y.insuranceSources.length} jogviszony, ${y.sources.length} jövedelem vagy bér nélküli időszak.`,
                ),
            );
            if (y.insuranceSources.length)
                cell.append(
                    el(
                        'small',
                        `Jogviszony (oldal/sorszám): ${y.insuranceSources.map((s) => `${s.page}/${s.serial}`).join(', ')}`,
                    ),
                );
            if (y.sources.length)
                cell.append(
                    el(
                        'small',
                        `Jövedelem (oldal/sorszám): ${y.sources.map((s) => `${s.page}/${s.serial}`).join(', ')}`,
                    ),
                );
            if (y.conditionalSources.length)
                cell.append(
                    el(
                        'small',
                        `Ellátásra utaló sorok (tábla, oldal/sorszám): ${y.conditionalSources.map((s) => `${s.table === 'insurance' ? 'jogviszony' : 'jövedelem'} ${s.page}/${s.serial}`).join(', ')}`,
                    ),
                );
            const state = el('small');
            cell.append(state);
            const actions = el('div');
            actions.className = 'pdf-row-actions';
            let select: HTMLInputElement | undefined;
            if (c) {
                select = el('input');
                select.type = 'checkbox';
                select.addEventListener('change', refresh);
                const label = el('label', 'Átveszem');
                label.className = 'check';
                select.setAttribute('aria-label', `${y.year}. évi javaslat átvétele`);
                label.prepend(select);
                actions.append(label);
            }
            const inspect = button(`Forrássorok (${y.insuranceSources.length + y.sources.length})`, () =>
                sourceDialog.show(
                    review,
                    y.year,
                    y.issues.map((i) => messages[i]),
                ),
            );
            inspect.setAttribute('aria-haspopup', 'dialog');
            inspect.setAttribute('aria-controls', 'pdf-source-dialog');
            const edit = button('Kereseti sorhoz', () => form.focusYear(y.year));
            const checked = button('Megadott adat ellenőrizve', () => manual(y.year, 'manual'));
            const empty = button('Nincs kereset', () => manual(y.year, 'no-earnings'));
            for (const b of [inspect, edit, checked, empty])
                b.setAttribute('aria-label', `${y.year}: ${b.textContent}`);
            const draft = ordinaryBaseDraft(review, y.year);
            if (draft) {
                const stage = button('Jövedelemalap előtöltése (ellenőrizendő)', () => {
                    if (!session) return;
                    const fields = form.readFields(),
                        row = fields.rows.find((r) => r.year === y.year)!;
                    if (
                        !window.confirm(
                            'Csak a kiolvasott járulékalapot és szükség esetén a lehetséges járulékszabályt töltjük elő. A jogosult alapot, fizetési időszakot, jogcímet, plafont és osztónapokat külön ellenőrizze; ez nem az év jóváhagyása. Folytatja?',
                        )
                    )
                        return;
                    try {
                        form.writeRows([planOrdinaryDraft(session.review, fields.start, row)]);
                        form.focusOrdinary(y.year);
                        status.textContent =
                            'A jövedelemalap előtöltve; a többi mező és az év ellenőrzése még szükséges.';
                    } catch {
                        status.textContent =
                            'Az előtöltés nem lehetséges. A már kitöltött jövedelemalap mezőket nem írjuk felül.';
                    }
                    refresh();
                });
                cell.append(
                    el(
                        'small',
                        `Ellenőrizendő forrásalap: ${number.format(draft.gross)} Ft (${draft.page}/${draft.serial}).`,
                    ),
                );
                actions.append(stage);
            }
            const jenyi = jenyiSalaryDraft(review, y.year);
            if (jenyi) {
                cell.append(
                    el(
                        'small',
                        'A JENYI történeti adatszolgáltatási lap, nem önálló járulékszabály. A kereset csak a tényleges jogviszony ellenőrzése után kezelhető munkabérként.',
                    ),
                );
                const stage = button('JENYI kereset előtöltése (ellenőrizendő)', () => {
                    if (!session) return;
                    const fields = form.readFields(),
                        row = fields.rows.find((r) => r.year === y.year)!;
                    if (
                        !window.confirm(
                            'Független forrásból ellenőrizte, hogy ez a JENYI sor főfoglalkozású munkaviszonyból származó, a normál munkavállalói levonással számítható kereset? Csak a kereset és jutalom mezőt másoljuk át; az osztónapokat, a plafont és az év többi jövedelmét külön ellenőrizze.',
                        )
                    )
                        return;
                    try {
                        form.writeRows([planJenyiSalaryDraft(session.review, fields.start, row)]);
                        form.focusYear(y.year);
                        status.textContent =
                            'A JENYI kereset előtöltve; az éves adatok ellenőrzése továbbra is szükséges.';
                    } catch {
                        status.textContent =
                            'A JENYI előtöltés nem lehetséges. Meglévő kereseti mezőket nem írunk felül.';
                    }
                    refresh();
                });
                actions.append(stage);
            }
            const divisor = divisorDraft(review, y.year);
            if (divisor) {
                cell.append(
                    el(
                        'small',
                        `Ellenőrizendő osztónap: ${divisor.days}; biztosítási naptári nap: ${divisor.insuredDays}, párhuzamos: ${divisor.concurrentDays}, kereset hiánya miatt kizárt: ${divisor.excludedDays}. Nem szolgálati idő és nem járulékplafon.`,
                    ),
                );
                actions.append(
                    button('Osztónap előtöltése (ellenőrizendő)', () => {
                        if (!session) return;
                        const fields = form.readFields(),
                            row = fields.rows.find((r) => r.year === y.year)!;
                        if (
                            !window.confirm(
                                'Ellenőrizte a jogviszonyok és a kereseti, bér nélküli időszakok összerendelését? Minden párhuzamos jogviszonyban keresettel ellátott napok számítanak. Ez az összes figyelembe veendő keresethez tartozó javaslat, részleges kereseti adatokhoz nem használható ellenőrzés nélkül. Csak az osztónap mezőt töltjük elő; a keresetet, járulékszabályt és plafont külön ellenőrizze. Ez nem az év jóváhagyása.',
                            )
                        )
                            return;
                        try {
                            form.writeRows([planDivisorDraft(session.review, fields.start, row)]);
                            form.focusYear(y.year);
                            status.textContent =
                                'Az osztónap előtöltve; az éves jövedelem és a számítási feltételek ellenőrzése még szükséges.';
                        } catch {
                            status.textContent =
                                'Az osztónap előtöltése nem lehetséges. Meglévő értéket nem írunk felül.';
                        }
                        refresh();
                    }),
                );
            }
            actions.append(inspect, edit, checked, empty);
            cell.append(actions);
            controls.set(y.year, { state, select, manual: checked, empty });
            tr.append(cell);
            body.append(tr);
        }
        table.append(thead, body);
        wrapper.append(table);
        output.append(wrapper);
        output.hidden = false;
        refresh();
    }
    file.addEventListener('change', async () => {
        if (session) return;
        const selected = file.files?.[0];
        reset();
        if (!selected) return;
        if (!validStart(start.value)) {
            pdfStatus.textContent = 'Előbb adjon meg egy 2026. évi nyugdíjkezdő napot.';
            return;
        }
        const controller = new AbortController();
        current = controller;
        clear.disabled = false;
        form.invalidate();
        pdfStatus.textContent = 'A helyi PDF ellenőrzése folyamatban…';
        try {
            const review = await readReview(selected, start.value, controller.signal);
            if (current !== controller) return;
            session = new PrefillSession(review);
            start.disabled = true;
            file.disabled = true;
            render(review);
            pdfStatus.textContent =
                'A helyi PDF-feldolgozás elkészült. Az automatikus tesztszámítás eredménye vagy a korlátai alább láthatók.';
        } catch {
            if (current === controller) {
                reset();
                pdfStatus.textContent =
                    'A PDF nem olvasható biztonságosan vagy nem támogatott. Ellenőrizze, hogy a fájl támogatott PDF-kimutatás-e.';
            }
        } finally {
            if (current === controller) current = undefined;
        }
    });
    clear.addEventListener('click', () => {
        if (!session) {
            reset();
            return;
        }
        if (
            window.confirm(
                'A PDF ellenőrzésének törlése a kalkulátor összes adatát is törli, hogy ne maradjon hiányos kereseti előzmény. Folytatja?',
            )
        )
            form.resetAll();
    });
    start.addEventListener('input', () => {
        if (!session) reset();
    });
    window.addEventListener('pagehide', () => form.resetAll());
    file.disabled = false;
    return {
        reset,
        refresh,
        incompleteYears(fields: FormFields) {
            return session?.incompleteYears(fields) ?? [];
        },
        assertReady(fields: FormFields) {
            if (current)
                throw new FormError('Várja meg a PDF ellenőrzésének végét, vagy törölje a PDF-et.', 'pdf-file');
            if (!session) return;
            if (fields.start !== session.review.start)
                throw new FormError(
                    'A kezdőnap eltér a PDF ellenőrzésétől. Törölje az adatokat és importálja újra.',
                    'pdf-review',
                );
            const pending = session.pending(fields);
            if (pending.length)
                throw new FormError(
                    `A PDF alapján ${pending.length} év még ellenőrizendő vagy nem támogatott a kézi tesztben. A kézi tesztszámítás nem végezhető el.`,
                    'pdf-review',
                );
        },
    };
}
