import { el, number, button } from './review-dom.js';
import { renderResultQualifications } from './review-qualifications.js';
import { forecastEmploymentWindow, type RecentEmploymentPeriod } from './recent-employment.js';
import { estimateSupplementedPdf, forecastPdf2027Sensitivity } from './simplified-estimate.js';
import type { RegistryReview } from './annual-review.js';
import type { PreparationAcceptance } from './preparation-contracts.js';

/** Separate in-memory scenario; never changes the PDF-only audit or export. */
export function renderRecentEmployment(
    review: RegistryReview,
    years: PreparationAcceptance,
    window: { from: string; to: string },
    baseline: ReturnType<typeof estimateSupplementedPdf>['result'],
    resultFirst: boolean,
): HTMLElement {
    const panel = el('section');
    panel.className = 'pdf-recent-employment';
    const forecastWindow = review.coverage && forecastEmploymentWindow(review.coverage.end);
    panel.append(
        el('h3', '3. A PDF utáni keresetek megadása'),
        el(
            'p',
            `Adja meg havi bruttó bérét. Bér- vagy munkaidőváltozáskor vegyen fel új sort. Teljes hónapok: ${window.from} – ${forecastWindow?.to ?? window.to}.`,
        ),
    );
    const employmentScope = el('details');
    employmentScope.className = 'scope';
    employmentScope.append(
        el('summary', 'Milyen keresetet adhat meg?'),
        el(
            'p',
            'Egyetlen folyamatos munkaviszony, teljes hónapokkal. A PDF-ben részben szereplő év, tört hónap, más jogviszony vagy ellátás még nem adható meg.',
        ),
        el(
            'p',
            'Csak rendszeres, teljes havi bruttó munkabér (egyben a teljes járulékalap), fizetés nélküli nap, külön jutalom, egyéb jövedelem vagy eltérő járulékszabály nélkül. A szokásos levonásokkal számolunk.',
        ),
    );
    panel.append(
        employmentScope,
        el(
            'p',
            'Egy folyamatos munkaviszony, jutalom, egyéb jövedelem és fizetés nélküli napok nélkül. A meg nem adott hónapokra nem számolunk bért vagy szolgálati időt.',
        ),
    );
    const rows = el('div'),
        result = el('div');
    result.setAttribute('aria-live', 'polite');
    const forecastResult = el('div');
    forecastResult.setAttribute('aria-live', 'polite');
    type Entry = {
        node: HTMLElement;
        from: HTMLInputElement;
        to: HTMLInputElement;
        gross: HTMLInputElement;
        hours: HTMLInputElement;
    };
    const entries: Entry[] = [];
    const testHint = el('p');
    testHint.className = 'muted';
    testHint.setAttribute('role', 'status');
    const testAction = button(
        resultFirst ? 'Újraszámítás a megadott bérekkel (2026)' : 'Kiegészített tesztszámítás',
        () => apply(),
    );
    if (resultFirst) testAction.className = 'primary';
    const updateTestAvailability = () => {
        const beyond = entries.some((e) => e.from.value > window.to || e.to.value > window.to);
        testAction.disabled = beyond;
        testHint.textContent = beyond
            ? `A 2026. évi teszt csak ${window.to}-ig számolhat. A későbbi bérsorokat a 2027. évi előrejelzés használja; a 2026. évi teszthez módosítsa az időszakot.`
            : `2026. évi összehasonlító teszt: legfeljebb ${window.to}-ig.`;
    };
    const invalidate = () => {
        result.replaceChildren();
        forecastResult.replaceChildren();
        updateTestAvailability();
    };
    const forecastFields = el('div');
    forecastFields.className = 'pdf-forecast-fields';
    const field = (node: HTMLElement, title: string, type: string, value: string) => {
        const label = el('label', title),
            input = el('input');
        input.type = type;
        input.value = value;
        if (type === 'month') {
            input.min = window.from;
            input.max = forecastWindow?.to ?? window.to;
            input.placeholder = 'ÉÉÉÉ-HH';
        } else if (type === 'number') {
            input.inputMode = 'numeric';
            input.min = '1';
            input.step = '1';
        }
        label.append(input);
        node.append(label);
        input.addEventListener('input', node === forecastFields ? () => forecastResult.replaceChildren() : invalidate);
        return input;
    };
    const add = () => {
        if (entries.length >= 24) return;
        invalidate();
        const last = entries.at(-1)?.to.value;
        const next =
            last && /^202[56]-(0[1-9]|1[0-2])$/.test(last)
                ? new Date(Date.UTC(Number(last.slice(0, 4)), Number(last.slice(5)), 1)).toISOString().slice(0, 7)
                : window.from;
        const from = next <= (forecastWindow?.to ?? window.to) ? next : '',
            end = from
                ? from > window.to
                    ? from
                    : from.slice(0, 4) === window.to.slice(0, 4)
                      ? window.to
                      : `${from.slice(0, 4)}-12`
                : '';
        const node = el('div');
        node.className = 'pdf-recent-row';
        const entry: Entry = {
            node,
            from: field(node, 'Kezdő hónap', 'month', from),
            to: field(node, 'Utolsó hónap', 'month', end),
            gross: field(node, 'Havi bruttó (Ft)', 'number', ''),
            hours: field(node, 'Napi munkaóra', 'number', '8'),
        };
        entry.hours.max = '8';
        entry.gross.max = '1000000000';
        node.append(
            button('Sor törlése', () => {
                entries.splice(entries.indexOf(entry), 1);
                node.remove();
                invalidate();
            }),
        );
        entries.push(entry);
        rows.append(node);
        updateTestAvailability();
    };
    const detailedAmount = (r: typeof baseline): number | undefined => {
        const d = r.detailed;
        if (d.status === 'calculated' || d.status === 'conditional-calculated') return d.calculation.final;
        if (d.status === 'favourable-calculated')
            return (d.comparison.preferred === 'included' ? d.comparison.included : d.comparison.excluded).final;
    };
    const apply = () => {
        result.replaceChildren();
        updateTestAvailability();
        if (testAction.disabled) return;
        try {
            const periods: RecentEmploymentPeriod[] = entries.map((e) => ({
                from: e.from.value,
                to: e.to.value,
                monthlyGross: Number(e.gross.value),
                dailyHours: Number(e.hours.value),
            }));
            const { supplement, result: r, qualifications } = estimateSupplementedPdf(review, periods, years);
            const diff = (n: number) => `${n > 0 ? '+' : ''}${number.format(n)} Ft/hó`;
            const format = (n: number) => `${number.format(n)} Ft`;
            const amount = el('p', format(r.simplified.final));
            amount.className = 'amount';
            const cards = el('div');
            cards.className = 'pdf-estimate-comparison';
            const simple = el('div'),
                detail = el('div');
            simple.append(
                el('h4', 'Kiegészített egyszerűsített teszt'),
                amount,
                renderResultQualifications(qualifications, 'simplified'),
                el(
                    'p',
                    `Változás a PDF-alapösszeghez képest: ${diff(r.simplified.final - baseline.simplified.final)}.`,
                ),
            );
            const d = detailedAmount(r),
                before = detailedAmount(baseline);
            detail.append(el('h4', 'Kiegészített részletes teszt'));
            if (d !== undefined) {
                const a = el('p', format(d));
                a.className = 'amount';
                detail.append(a, renderResultQualifications(qualifications, 'detailed'));
                if (before !== undefined)
                    detail.append(el('p', `Változás a PDF-alapösszeghez képest: ${diff(d - before)}.`));
            } else detail.append(el('p', 'A részletes változat nem érhető el.'));
            const comparisonDetails = el('details');
            comparisonDetails.className = 'pdf-amount-details';
            comparisonDetails.append(el('summary', 'Részletes összehasonlítás'), detail);
            cards.append(simple, comparisonDetails);
            result.append(
                cards,
                el(
                    'p',
                    `További szolgálati idő: ${supplement.addedServiceDays} nap; az összeghez ${supplement.addedAmountDays} nap. Az összeghez figyelembe vett teljes szolgálati évek: ${r.simplified.serviceYears}; szorzó: ${number.format(r.simplified.percent)}%; osztónap: ${number.format(r.simplified.days)}.`,
                ),
            );
            const annual = el('ul');
            for (const a of supplement.annual) {
                const net = r.simplified.annual.find((n) => n.year === a.row.year)!;
                annual.append(
                    el(
                        'li',
                        `${a.row.year}: ${format(a.row.regular)} bruttó, ${format(net.net)} számított nettó, ${a.row.days} osztónap, ${a.service.amountDays} összeghez figyelembe vett szolgálati nap.`,
                    ),
                );
            }
            result.append(annual);
            if (supplement.uncoveredDays)
                result.append(
                    el(
                        'p',
                        `A PDF vége után még ${supplement.uncoveredDays} nap nincs lefedve; erre nem számolunk további keresetet vagy szolgálati időt.`,
                    ),
                );
            const notice = el(
                'p',
                'Feltételes, 2026. évi teszteredmény, nem nyugdíjbecslés. Az előző eredmények és szakértői részletek továbbra is csak a PDF-re vonatkoznak. Ez a teszt nem 2027. évi előrejelzés.',
            );
            notice.className = 'notice';
            result.append(notice);
        } catch (error) {
            const message = el(
                'p',
                error instanceof RangeError ? error.message : 'A kiegészített tesztszámítás nem végezhető el.',
            );
            message.className = 'pdf-blocked-heading';
            message.setAttribute('role', 'alert');
            result.append(message);
        }
    };
    const actions = el('div');
    actions.className = 'pdf-scenario-actions';
    actions.append(button('Új béridőszak', add));
    const legacyDetails = resultFirst ? undefined : el('details');
    const testSection = legacyDetails ?? el('section');
    testSection.className = 'pdf-recent-test';
    if (legacyDetails) {
        legacyDetails.open = !forecastWindow;
        legacyDetails.append(el('summary', '2026. évi összehasonlító teszt (nem előrejelzés)'));
    }
    testSection.append(testHint, testAction, result);
    add();
    panel.append(rows, actions);
    if (resultFirst) panel.append(testSection);
    if (forecastWindow) {
        const forecast = el('section');
        forecast.className = 'pdf-retirement-forecast';
        forecast.append(
            el('h3', '4. Tervezett nyugdíj 2027-ben – feltételes előrejelzés'),
            el('p', 'A fenti bérekkel számolunk. 2027-re csak szolgálati idő adható meg, kereset és ellátás nem.'),
        );
        const date = field(forecastFields, 'Tervezett kezdőnap', 'date', '2027-01-01');
        date.min = '2027-01-01';
        date.max = '2027-12-31';
        const growth = field(forecastFields, 'Várható országos nettó bérnövekedés 2026-ban (%)', 'number', '10');
        growth.min = '-50';
        growth.max = '100';
        growth.step = '0.1';
        growth.inputMode = 'decimal';
        const extra = field(forecastFields, 'Várható szolgálati napok 2027-ben (kereset nélkül)', 'number', '0');
        extra.min = '0';
        extra.max = '364';
        forecast.append(
            forecastFields,
            el(
                'p',
                'A 2027-es hivatalos szorzók helyett a megadott bérnövekedéssel, a 2026-os szabályok szerint számolunk.',
            ),
        );
        const forecastScope = el('details');
        forecastScope.className = 'scope';
        forecastScope.append(
            el('summary', 'Hogyan számolunk 2027-re?'),
            el(
                'p',
                'A 10% csak módosítható példafeltevés, nem hivatalos adat. A 2025-ig terjedő valorizációs szorzókat ezzel módosítjuk; a 2026. évi keresetet nem valorizáljuk. A 2026. évi számítási szabályokat használjuk szemléltetésként, a 2027. évi minimumot, jogszabályváltozásokat és új szorzókat még nem alkalmazzuk.',
            ),
        );
        forecast.append(forecastScope);
        const forecastAction = button('2027. évi előrejelzés', () => {
            forecastResult.replaceChildren();
            try {
                if (!/^-?\d+(?:\.\d)?$/.test(growth.value) || !extra.value.trim())
                    throw new RangeError('Adja meg a feltételezett növekedést és szolgálati napokat.');
                const periods = entries.map((e) => ({
                    from: e.from.value,
                    to: e.to.value,
                    monthlyGross: Number(e.gross.value),
                    dailyHours: Number(e.hours.value),
                }));
                const sensitivity = forecastPdf2027Sensitivity(
                    review,
                    periods,
                    {
                        start: date.value,
                        growthTenths: Math.round(Number(growth.value) * 10),
                        extraServiceDays: Number(extra.value),
                    },
                    years,
                );
                const r = sensitivity.central;
                forecastResult.append(el('h4', `Havi előrejelzés – ${date.value}`));
                const format = (n: number) => `${number.format(n)} Ft`;
                const signed = (n: number) => `${n > 0 ? '+' : ''}${format(n)}`;
                const first = r.supplement.annual[0]!,
                    last = r.supplement.annual.at(-1)!;
                forecastResult.append(
                    el('p', `Megadott béridőszak: ${first.from.slice(0, 7)} – ${last.to.slice(0, 7)}.`),
                );
                if (r.supplement.uncoveredDays) {
                    const gap = el(
                        'p',
                        `${r.supplement.uncoveredDays} nap nincs lefedve a PDF vége és 2026 vége között. Ezekre nem számolunk bért vagy szolgálati időt. Ha dolgozott, adja meg a hiányzó hónapokat.`,
                    );
                    gap.className = 'notice';
                    forecastResult.append(gap);
                }
                const cards = el('div');
                cards.className = 'pdf-estimate-comparison';
                const card = el('div');
                card.append(el('h4', 'Egyszerűsített előrejelzés'));
                const amount = el('p', `${number.format(r.simplified.final)} Ft/hó`);
                amount.className = 'amount';
                card.append(amount, renderResultQualifications(r.qualifications, 'simplified'));
                const range = el(
                    'p',
                    `${number.format(sensitivity.rates.lower / 10)}–${number.format(sensitivity.rates.upper / 10)}% bérnövekedéssel: ${number.format(sensitivity.lower.simplified.final)} – ${number.format(sensitivity.upper.simplified.final)} Ft/hó.`,
                );
                range.className = 'pdf-forecast-range';
                card.append(range);
                cards.append(card);
                forecastResult.append(cards);
                const warning = el(
                    'p',
                    'Ez előrejelzés, nem hivatalos nyugdíjszámítás. A hiányzó adatok, a feltételezések és a még nem vizsgált ellátások miatt az összeg eltérhet. A jogosultságot nem vizsgáljuk.',
                );
                warning.className = 'notice';
                forecastResult.append(warning);
                const section = el('details');
                section.className = 'pdf-forecast-sensitivity';
                section.append(
                    el('summary', 'Részletes összehasonlítás és további változatok'),
                    el(
                        'p',
                        `Részletes előrejelzés: ${r.detailed ? format(r.detailed.final) + '/hó' : 'nem érhető el'}.`,
                    ),
                    el(
                        'p',
                        'A megadott bérnövekedés mellett alacsonyabb és magasabb értékkel is számolunk (legfeljebb 2 százalékpont eltéréssel). Csak a bérnövekedés változik; a hiányzó adatok és a jövőbeli szabályok hatását ez nem mutatja.',
                    ),
                    el(
                        'p',
                        `Teljes szolgálati évek az összeghez: ${r.simplified.serviceYears}; szorzó: ${number.format(r.simplified.percent)}%; osztónap: ${number.format(r.simplified.days)}. 2027-ben feltételezett szolgálati idő: ${r.simplified.extraServiceDays} nap.`,
                    ),
                );
                const scroll = el('div');
                scroll.className = 'table-scroll';
                scroll.tabIndex = 0;
                scroll.setAttribute('role', 'region');
                scroll.setAttribute('aria-label', 'Keresetnövekedési forgatókönyvek, görgethető táblázat');
                const table = el('table'),
                    head = el('thead'),
                    headers = el('tr');
                for (const label of [
                    'Forgatókönyv',
                    'Keresetnövekedés',
                    'Egyszerűsített (Ft/hó)',
                    'Részletes (Ft/hó)',
                ]) {
                    const th = el('th', label);
                    th.scope = 'col';
                    headers.append(th);
                }
                head.append(headers);
                table.append(head);
                const body = el('tbody');
                for (const [title, key] of [
                    ['Alacsonyabb növekedés', 'lower'],
                    ['Megadott növekedés', 'central'],
                    ['Magasabb növekedés', 'upper'],
                ] as const) {
                    const tr = el('tr'),
                        th = el('th', title);
                    th.scope = 'row';
                    tr.append(
                        th,
                        el('td', `${number.format(sensitivity.rates[key] / 10)}%`),
                        el('td', number.format(sensitivity[key].simplified.final)),
                        el(
                            'td',
                            sensitivity[key].detailed
                                ? number.format(sensitivity[key].detailed.final)
                                : 'Nem érhető el',
                        ),
                    );
                    body.append(tr);
                }
                table.append(body);
                scroll.append(table);
                section.append(scroll);
                forecastResult.append(section);
                const b = sensitivity.breakdown,
                    explanation = el('details');
                explanation.className = 'pdf-forecast-breakdown';
                explanation.append(
                    el('summary', 'Miből áll össze az összeg?'),
                    el(
                        'p',
                        'Először a béreket, majd a szolgálati időt, végül a bérnövekedést vesszük figyelembe. Más sorrendben az egyes hatások eltérhetnek.',
                    ),
                );
                const parts = el('dl');
                for (const [label, value] of [
                    ['PDF-alapösszeg (2026)', format(b.baseline)],
                    ['További keresetek hatása', signed(b.earnings)],
                    ['További szolgálati idő hatása', signed(b.service)],
                    ['Bérnövekedés hatása', signed(b.valorisation)],
                    ['Egyszerűsített előrejelzés', format(b.final)],
                ])
                    parts.append(el('dt', label!), el('dd', value!));
                explanation.append(parts);
                forecastResult.append(explanation);
            } catch (error) {
                const message = el(
                    'p',
                    error instanceof RangeError ? error.message : 'Az előrejelzés nem végezhető el.',
                );
                message.className = 'pdf-blocked-heading';
                message.setAttribute('role', 'alert');
                forecastResult.append(message);
            }
        });
        forecastAction.className = 'primary';
        forecast.append(forecastAction, forecastResult);
        panel.append(forecast);
    }
    if (!resultFirst) panel.append(testSection);
    return panel;
}
