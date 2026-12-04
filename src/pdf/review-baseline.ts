import { cooperativeConditionalProjection } from './cooperative-conditional-projection.js';
import {
    confirmPreparationAssumption,
    type AssumptionConfirmation,
    type PreparationAcceptance,
} from './preparation-contracts.js';
import { recentEmploymentWindow } from './recent-employment.js';
import { benefitLabels } from './registry-layout.js';
import {
    baselineAuditRows,
    combinedCooperativeCareerScopes,
    followingYearOtherWorkCareerScopes,
    followingYearOtherWorkCareerReferences,
    estimatePdfComparison,
    type BaselineAssumption,
} from './simplified-estimate.js';
import type { RegistryReview } from './annual-review.js';
import { validStart } from '../form-data.js';
import { messages, baselineAssumptions, baselineBlockers } from './review-copy.js';
import { el, number, observedPercent, button } from './review-dom.js';
import { renderResultQualifications } from './review-qualifications.js';
import {
    cooperativeQualifications,
    cooperativeDisclosure,
    researchAmounts,
    cooperativeModelLabels,
} from './review-research.js';
import { renderRecentEmployment } from './review-recent-employment.js';

import { renderAnnualDetails } from './review-annual-details.js';
import { buildScenarioOffers } from './review-scenario-offers.js';

type BaselinePresentation = 'developer' | 'result-first' | 'hypothetical' | 'accepted';
export function renderPdfResult(review: RegistryReview): HTMLElement {
    return renderBaseline(review, [], 'result-first');
}
export function renderBaseline(
    review: RegistryReview,
    confirmedComponents: readonly AssumptionConfirmation[] = [],
    presentation: BaselinePresentation = 'developer',
    previewDisclosures: readonly string[] = [],
): HTMLElement {
    const resultFirst = presentation !== 'developer',
        hypothetical = presentation === 'hypothetical';
    const section = el('section');
    section.className = 'pdf-baseline result';
    const acceptance: PreparationAcceptance = { confirmations: confirmedComponents };
    const confirmedYears = [...new Set(confirmedComponents.map((c) => c.year))].sort((a, b) => a - b);
    const scenario = confirmedYears.length > 0;
    const assumptionText = (a: BaselineAssumption) =>
        hypothetical
            ? baselineAssumptions[a].replace('Külön megerősített, hiányzó', 'Feltételezett, hiányzó')
            : baselineAssumptions[a];
    const estimate = estimatePdfComparison(review, acceptance);
    const eyebrow = el('p', 'TESZTEREDMÉNY · NEM NYUGDÍJBECSLÉS');
    eyebrow.className = 'eyebrow';
    const heading = el('h3', '2. Számítás eredménye – PDF-alapösszeg');
    heading.tabIndex = -1;
    section.append(eyebrow, heading);
    const coverageInfo = el('div');
    coverageInfo.className = 'pdf-coverage-info';
    const coverageTarget = resultFirst ? coverageInfo : section;
    if (review.coverage) {
        coverageTarget.append(
            el('p', `A PDF időszaka: ${review.coverage.start} – ${review.coverage.end}.`),
            el(
                'p',
                `A dokumentumban elismert szolgálati idő: ${review.coverage.years} év ${review.coverage.days} nap.`,
            ),
        );
        const end = validStart(review.start)
            ? new Date(Date.parse(review.start) - 86400000).toISOString().slice(0, 10)
            : undefined;
        if (end && review.coverage.end < end)
            coverageTarget.append(
                el(
                    'p',
                    `A PDF-alapösszeg a ${review.coverage.end} utáni időszakot nem tartalmazza. ${recentEmploymentWindow(review.coverage.end, review.start) ? 'A későbbi béreket lent adhatja meg, ha a számítás elérhető.' : 'A későbbi keresetek megadása még nem támogatott.'}`,
                ),
            );
    }
    const scenarioTools = el('details');
    scenarioTools.className = 'pdf-scenario-tools';
    scenarioTools.append(
        el('summary', 'Feltételes fejlesztői tesztek'),
        el(
            'p',
            'Nem szükséges hiányzó történeti adatokat megadni. Ezek a tesztek csak külön megerősített feltételezésekkel futnak; az eredmény magasabb vagy alacsonyabb is lehet.',
        ),
    );
    function showScenario(components: readonly AssumptionConfirmation[]) {
        const next = renderBaseline(review, components, resultFirst ? 'accepted' : 'developer', previewDisclosures);
        section.replaceWith(next);
        next.querySelector('h3')?.focus();
    }
    function showHypothetical(components: readonly AssumptionConfirmation[], years: readonly number[]) {
        return renderBaseline(
            review,
            components,
            'hypothetical',
            years.map((y) => `${y}: ${availableOffers.get(y)!.explanation}`),
        );
    }
    if (scenario && !resultFirst) {
        const warning = el(
            'p',
            `Feltételes számítás: ${confirmedYears.join(', ')}. Az eredmény magasabb vagy alacsonyabb is lehet.`,
        );
        warning.className = 'notice';
        section.append(
            warning,
            button('Vissza az automatikus tesztszámításhoz', () => showScenario([])),
        );
    }
    const { scenarioActions, availableOffers, inventories } = buildScenarioOffers(
        review,
        estimate.years,
        confirmedComponents,
        showScenario,
    );
    const calculationDetails = el('details');
    calculationDetails.className = 'pdf-calculation-details';
    calculationDetails.append(el('summary', 'Részletes számítás – éves adatok és feltételezések'));
    const expert = el('details');
    expert.className = 'pdf-expert-details';
    expert.append(el('summary', 'Szakértői nézet – kutatási diagnosztika'));
    if (estimate.status === 'calculated') {
        const result = estimate.result.simplified;
        const amount = el('p', `${number.format(result.final)} Ft`);
        amount.className = 'amount';
        const comparison = el('div');
        comparison.className = 'pdf-estimate-comparison';
        const simplifiedPanel = el('div'),
            detailedPanel = el('div');
        const comparisonDetails = el('details');
        comparisonDetails.className = 'pdf-amount-details';
        comparisonDetails.append(el('summary', 'Részletes összehasonlítás'), detailedPanel);
        if (resultFirst && scenario) {
            const notice = el(
                'p',
                hypothetical
                    ? 'Feltételes előnézet – a feltételezéseket nem tekintjük elfogadottnak vagy igazoltnak.'
                    : 'Feltételes számítás – a feltételezések nem igazolt történeti tények.',
            );
            notice.className = 'notice';
            section.append(notice);
        }
        if (resultFirst) comparison.className += ' pdf-result-first-comparison';
        simplifiedPanel.append(
            el('h4', 'Egyszerűsített számítás'),
            el('p', 'Havi tesztösszeg'),
            amount,
            renderResultQualifications(estimate.qualifications, 'simplified', resultFirst),
        );
        detailedPanel.append(el('h4', scenario ? 'Feltételes részletes összehasonlítás' : 'Részletes számítás'));
        comparison.append(simplifiedPanel, resultFirst ? detailedPanel : comparisonDetails);
        section.append(comparison);
        const amountDays = estimate.amountServiceDays;
        const reduction = estimate.serviceDays - amountDays;
        section.append(
            el(
                'p',
                `A nyugdíj összegéhez számított szolgálati idő: ${Math.floor(amountDays / 365)} év ${amountDays % 365} nap.`,
            ),
        );
        calculationDetails.append(
            el('p', `Feltételezett arányos szolgálatiidő-csökkentés: ${number.format(reduction)} nap.`),
        );
        const audit = el('details');
        audit.append(el('summary', 'Az egyszerűsített számítás pontos bemenete és éves eredményei'));
        const end = new Date(Date.parse(review.start) - 86400000).toISOString().slice(0, 10);
        audit.append(
            el(
                'p',
                `Kereseti időszak vége: ${end}; az összeghez figyelembe vett teljes szolgálati évek: ${result.serviceYears}; szorzó: ${number.format(result.percent)}%.`,
            ),
            el(
                'p',
                `Összes valorizált kereset: ${number.format(result.total)} Ft; osztónap: ${number.format(result.days)}; havi átlag: ${number.format(result.monthly)} Ft; degresszált átlag: ${number.format(result.degressed)} Ft.`,
            ),
            el(
                'p',
                'Csak a számításban ténylegesen szereplő kereseti sorok. A hiányzó vagy kizárt évek nem igazolt nulla keresetű évek. Az adatok helyben maradnak; ne ossza meg a személyes kereseti adatokat.',
            ),
        );
        const rows = baselineAuditRows(estimate)!;
        if (rows.some((r) => r.year === 1992))
            audit.append(
                el(
                    'p',
                    '1992: az itt látható éves összeg nem osztható fel automatikusan a hivatalos kalkulátor január–februári és március–decemberi sorára.',
                ),
            );
        const scroll = el('div');
        scroll.className = 'table-scroll';
        const table = el('table');
        const head = el('thead'),
            headers = el('tr');
        for (const label of [
            'Év',
            'Rendszeres (Ft)',
            'Jutalom (Ft)',
            'Adómentes (Ft)',
            'Osztónap',
            'Beszámított bruttó (Ft)',
            'Nettó (Ft)',
            'Valorizált (Ft)',
        ]) {
            const th = el('th', label);
            th.scope = 'col';
            headers.append(th);
        }
        head.append(headers);
        table.append(head);
        const body = el('tbody');
        for (const r of rows) {
            const tr = el('tr'),
                year = el('th', String(r.year));
            year.scope = 'row';
            tr.append(year);
            for (const value of [r.regular, r.bonus, r.exempt, r.days, r.eligibleGross, r.net, r.valorised])
                tr.append(el('td', number.format(value)));
            body.append(tr);
        }
        table.append(body);
        scroll.append(table);
        audit.append(scroll);
        calculationDetails.append(audit);
        const detailed = estimate.result.detailed;
        if (detailed.status === 'calculated' || detailed.status === 'conditional-calculated') {
            const detailedAmount = el('p', `${number.format(detailed.calculation.final)} Ft`);
            detailedAmount.className = 'amount';
            detailedPanel.append(
                el('p', 'Havi tesztösszeg (feltételezéssel)'),
                detailedAmount,
                renderResultQualifications(estimate.qualifications, 'detailed', resultFirst),
                el(
                    'p',
                    `Eltérés az egyszerűsített tesztszámítástól: ${detailed.difference > 0 ? '+' : ''}${number.format(detailed.difference)} Ft/hó.`,
                ),
            );
            const refinements = el('details');
            refinements.append(el('summary', 'Részletes mód: feltételezések és éves eltérések'));
            const fallbackCount = detailed.years.filter((y) => y.status === 'simplified').length;
            refinements.append(
                el('p', `${fallbackCount} kereseti évben az egyszerűsített adatokat és szabályokat tartjuk meg.`),
            );
            if (detailed.status === 'conditional-calculated') {
                refinements.append(
                    el(
                        'p',
                        'Csak a már támogatott kereseti finomításokkal végzett részleges teszt. A kiválasztott feltételezések, a szolgálati idő és az ellátások kizárása változatlan; ez nem teljes részletes nyugdíjszámítás.',
                    ),
                );
                if (detailed.deferredBenefitYears.length)
                    detailedPanel.append(
                        el('p', 'Részleges teszt: az ellátások kedvezőbb beszámítása még nem teljes.'),
                    );
                if (detailed.deferredBenefitYears.length)
                    refinements.append(
                        el(
                            'p',
                            `Kedvezőbb ellátásszámítás még nem készült: ${detailed.deferredBenefitYears.join(', ')}. Az ellátások összege és napjai továbbra sem szerepelnek az átlagban.`,
                        ),
                    );
                if (detailed.benefitUpperBound) {
                    const bound = detailed.benefitUpperBound,
                        research = el('details');
                    research.append(
                        el('summary', 'Ellátások – matematikai felső korlát (kutatási teszt)'),
                        el(
                            'p',
                            `Ellátások nélkül a havi átlagkereset ${number.format(bound.baselineMonthly)} Ft. Feltételezzük, hogy a közölt alap teljes bruttó összeg és az évhez tartozik; az érintett év teljes keresetét levonás nélkül számítjuk. Ez nem nettó becslés vagy jogi csoportosítás.`,
                        ),
                    );
                    const list = el('ul');
                    for (const row of bound.annual)
                        list.append(
                            el(
                                'li',
                                `${row.year}: ${row.bound ? `havi átlag felső korlátja ${number.format(row.bound.monthlyUpper)} Ft (+${row.additionalDays} osztónap); ${row.bound.status === 'cannot-improve' ? 'az egész éves változat önmagában nem növelheti az átlagot' : 'nem eldönthető'}` : `hiányos alap vagy tisztázatlan plafon (+${row.additionalDays} osztónap); ha az egész éves beszámítható bruttó legfeljebb ${number.format(row.grossThreshold)} Ft, az éves változat önmagában nem növelheti az átlagot (nem igazolt összeg vagy jogszabályi plafon)`}.`,
                            ),
                        );
                    research.append(
                        list,
                        el(
                            'p',
                            bound.all
                                ? `Minden felsorolt év együttes változata: legfeljebb ${number.format(bound.all.monthlyUpper)} Ft havi átlag; ${bound.all.status === 'cannot-improve' ? 'ebben a feltételezett csoportban a beszámítás nem növelheti az átlagot' : 'nem eldönthető'}.`
                                : 'Az együttes változat hiányos adatok miatt nem határolható.',
                        ),
                    );
                    if (bound.unresolved) {
                        if (bound.knownOnly)
                            research.append(
                                el(
                                    'p',
                                    `Csak a teljes felső korlátú évek együttes változata: legfeljebb ${number.format(bound.knownOnly.monthlyUpper)} Ft havi átlag; ${bound.knownOnly.status === 'cannot-improve' ? 'nem növelheti az átlagot' : 'nem eldönthető'}. Ez nem jogi csoportosítás.`,
                                ),
                            );
                        const missing = bound.unresolved;
                        research.append(
                            el(
                                'p',
                                `A hiányos évek (${missing.years.join(', ')}, +${missing.additionalDays} osztónap) teljes beszámított, valorizált éves nettó összegeire együtt: ${missing.maxCombinedIncludedValorised === null ? 'a már ismert felső korlátok mellett nincs nemnegatív elegendő határ' : `legfeljebb ${number.format(missing.maxCombinedIncludedValorised)} Ft esetén a teljes változat biztosan nem növelheti az átlagot`}. Ez matematikai küszöb, nem becsült ellátásösszeg.`,
                            ),
                        );
                    }
                    if (bound.contributionOnly) {
                        const tight = bound.contributionOnly;
                        const stage = el('details');
                        stage.append(
                            el('summary', 'Szorosabb felső korlát – történeti járuléklevonással'),
                            el(
                                'p',
                                'Csak az egyeztetett 1998–2000. évi GYES-változatoknál alkalmazzuk a kutatási járuléklevonást (a kapcsolódó kereset feltételezett járulékaival együtt); képzett adót nem vonunk le. A többi év felső korlátja változatlan. Az eredmény a járulék-, folyósítási év- és plafonfeltételezésektől függ.',
                            ),
                        );
                        const items = el('ul');
                        for (const row of tight.annual)
                            if (row.afterContributionsUpper !== undefined && row.bound)
                                items.append(
                                    el(
                                        'li',
                                        `${row.year}: teljes éves járulékcsökkentett felső korlát ${number.format(row.afterContributionsUpper)} Ft; havi átlag legfeljebb ${number.format(row.bound.monthlyUpper)} Ft; ${row.bound.status === 'cannot-improve' ? 'nem növelheti az átlagot' : 'nem eldönthető'}.`,
                                    ),
                                );
                        stage.append(items);
                        if (tight.knownOnly)
                            stage.append(
                                el(
                                    'p',
                                    `A határolható évek együtt: legfeljebb ${number.format(tight.knownOnly.monthlyUpper)} Ft havi átlag; ${tight.knownOnly.status === 'cannot-improve' ? 'nem növelheti az átlagot' : 'nem eldönthető'}.`,
                                ),
                            );
                        if (tight.unresolved)
                            stage.append(
                                el(
                                    'p',
                                    `A továbbra is hiányos évek (${tight.unresolved.years.join(', ')}) együttes valorizált nettó küszöbe: ${tight.unresolved.maxCombinedIncludedValorised === null ? 'nincs nemnegatív elegendő határ' : `${number.format(tight.unresolved.maxCombinedIncludedValorised)} Ft`}. A hiányzó összegeket továbbra sem becsüljük.`,
                                ),
                            );
                        research.append(stage);
                    }
                    if (bound.familyScenarios.length) {
                        const groups = el('details');
                        groups.append(
                            el('summary', 'Ellátáscsoportok külön – matematikai kutatási változatok'),
                            el(
                                'p',
                                'Külön vizsgáljuk a munkanélküliségi és a gyermekgondozási évek teljes éves változatait, mindig az eredeti, ellátások nélküli átlaghoz képest. Ez nem igazolt jogi csoportosítás, nem választunk kedvezőbb részhalmazt. Az egyik csoport tartaléka itt nem használható fel a másikhoz.',
                            ),
                        );
                        const items = el('ul');
                        for (const group of bound.familyScenarios) {
                            const item = el(
                                'li',
                                `${group.family === 'childcare' ? 'Gyermekgondozási' : 'Munkanélküliségi'} ellátások (${group.years.join(', ')}):`,
                            );
                            for (const [label, b, single] of [
                                ['Bruttó felső korlát', group.gross, group.grossSingleMissing],
                                [
                                    'Járulékcsökkentett felső korlát (feltételes)',
                                    group.contribution,
                                    group.contributionSingleMissing,
                                ],
                            ] as const) {
                                if (!b) continue;
                                item.append(
                                    el(
                                        'p',
                                        `${label}: ${b.all ? `legfeljebb ${number.format(b.all.monthlyUpper)} Ft havi átlag; ${b.all.status === 'cannot-improve' ? 'nem növelheti az átlagot' : 'nem eldönthető'}` : 'a teljes csoport nem határolható'}.`,
                                    ),
                                );
                                if (b.unresolved)
                                    item.append(
                                        el(
                                            'p',
                                            `Hiányos évek (${b.unresolved.years.join(', ')}, +${b.unresolved.additionalDays} osztónap) teljes éves valorizált nettó küszöbe együtt: ${b.unresolved.maxCombinedIncludedValorised === null ? 'nincs nemnegatív elegendő határ' : `${number.format(b.unresolved.maxCombinedIncludedValorised)} Ft`}.`,
                                        ),
                                    );
                                if (single)
                                    item.append(
                                        el(
                                            'p',
                                            `${single.year}: ha a teljes éves beszámítható bruttó legfeljebb ${number.format(single.grossThreshold)} Ft, e csoport beszámítása nem növelheti az átlagot (nem becsült összeg vagy jogszabályi plafon).`,
                                        ),
                                    );
                                if (single?.remaining) {
                                    const r = single.remaining;
                                    item.append(
                                        el(
                                            'p',
                                            `Közölt alap: ${number.format(r.knownGross)} Ft; hiányzó vagy nulla alapú napok: ${r.missingDays}. ${r.grossThreshold === null ? 'A közölt alap már meghaladja a csoport éves küszöbét; nem eldönthető.' : `Ha a közölt alap a lefedett időszak teljes bruttó összege, a fennmaradó bruttó legfeljebb ${number.format(r.grossThreshold)} Ft (${number.format(r.dailyGrossThreshold!)} Ft/hiányzó nap közös határ esetén) lehet ahhoz, hogy e csoport beszámítása ne növelhesse az átlagot.`} A napi határ nem igazolt folyósítási összeg vagy jogszabályi plafon.`,
                                        ),
                                    );
                                }
                                if (single?.taxable1997GrossThreshold !== undefined)
                                    item.append(
                                        el(
                                            'p',
                                            `Feltételes 1997. évi GYED-adóteszt: ha a teljes éves összeg adóköteles, és a beszámítható bruttó legfeljebb ${number.format(single.taxable1997GrossThreshold)} Ft, e csoport beszámítása járuléklevonás nélkül, a legnagyobb képzett adójóváírással sem növelheti az átlagot. Az adóbesorolás és a tényleges bruttó felső határ még nem igazolt.`,
                                        ),
                                    );
                                if (single?.taxable1997Remaining) {
                                    const r = single.taxable1997Remaining;
                                    item.append(
                                        el(
                                            'p',
                                            `Feltételes adóteszt a hiányzó 1997. évi GYED-re: ${r.grossThreshold === null ? 'A közölt alap már meghaladja az adóteszt éves küszöbét; nem eldönthető.' : `a fennmaradó bruttó legfeljebb ${number.format(r.grossThreshold)} Ft (${number.format(r.dailyGrossThreshold!)} Ft/hiányzó nap közös határ esetén).`} Csak ha a közölt alap teljes bruttó a lefedett időszakra, minden összeg az adott évben adóköteles, és a hiányzó napokra esik az összes többi kifizetés. Az éves képzett adót együttesen számítjuk; ez nem becsült összeg vagy jogszabályi plafon.`,
                                        ),
                                    );
                                }
                                if (
                                    single?.taxable1997DailyGrossThreshold !== undefined &&
                                    single.taxable1997DailyBaseThreshold !== undefined
                                )
                                    item.append(
                                        el(
                                            'p',
                                            `Napi matematikai küszöb (csak 365 napi kifizetés, egyéb vagy utólagos összeg nélkül): ${number.format(single.taxable1997DailyGrossThreshold)} Ft bruttó ellátás/nap; 75%-os mértékkel, egész forintra felfelé kerekített napi ellátással ${number.format(single.taxable1997DailyBaseThreshold)} Ft napi kereseti alap. Ezek nem igazolt jogszabályi maximumok.`,
                                        ),
                                    );
                            }
                            items.append(item);
                        }
                        groups.append(items);
                        research.append(groups);
                    }
                    if (bound.financialCoverage.length) {
                        const coverage = el('details');
                        coverage.append(
                            el('summary', 'Ellátások – közölt és hiányzó pénzügyi adatok'),
                            el(
                                'p',
                                'Az egyeztetett történeti ellátási időszakok nyilvántartási adatai. A közölt járulékalap nem feltétlenül a teljes bruttó ellátás; a közölt járulékot nem vonjuk le automatikusan: a Tny. 22. § (6)–(7) a kifizetéskori jogszabályok szerinti számított járulékot írja elő. A napok a sorok időszakát jelzik, nem igazolt folyósítási napokat. Üres vagy nulla alap nem bizonyít nulla ellátást.',
                            ),
                        );
                        const items = el('ul');
                        for (const c of bound.financialCoverage) {
                            const item = el(
                                'li',
                                `${c.year}: ${c.days} elismert nap; pénzügyi sorral lefedett ${c.recordDays}, pozitív alappal lefedett ${c.baseDays}, hiányzó vagy nulla alapú ${c.missingDays} nap. Közölt alap: ${c.baseDays ? number.format(c.knownGross) + ' Ft' : 'nincs pozitív adat'}. Közölt nyugdíjcélú járulék: ${c.recordedContribution === null ? 'nincs adat' : number.format(c.recordedContribution) + ' Ft (' + c.contributionDays + ' nap)'}.`,
                            );
                            if (c.missingDays && c.baseDays)
                                item.append(
                                    el(
                                        'p',
                                        c.remainingGrossThreshold === null
                                            ? 'A közölt alap már meghaladja az éves bruttó küszöböt; nem eldönthető.'
                                            : `Ha a közölt alap a lefedett időszak teljes bruttó összege, a fennmaradó éves bruttó legfeljebb ${number.format(c.remainingGrossThreshold)} Ft lehet (${number.format(c.remainingDailyGrossThreshold!)} Ft/hiányzó nap közös határ esetén) ahhoz, hogy az éves változat levonás nélkül se növelhesse az átlagot.`,
                                    ),
                                );
                            items.append(item);
                        }
                        coverage.append(items);
                        if (bound.financialCoverage.some((c) => c.contributionObservations.length)) {
                            const observations = el('details');
                            observations.append(
                                el('summary', 'Közölt járulék és alap aránya – pénzügyi soronként'),
                                el(
                                    'p',
                                    'Csak az azonos sorban szereplő pozitív alap és számszerű járulék hányadosa. Nem igazolt jogszabályi mérték, nem minősíti át a jogcímet és nem módosítja a levonást. A kerekítés és a történeti adatszolgáltatás eltérést okozhat.',
                                ),
                            );
                            const entries = el('ul');
                            for (const c of bound.financialCoverage)
                                for (const o of c.contributionObservations)
                                    entries.append(
                                        el(
                                            'li',
                                            `${o.start} – ${o.end}: ${benefitLabels[o.kind]}, ${number.format(o.contribution)} / ${number.format(o.base)} Ft ≈ ${observedPercent.format(o.ratio)}.`,
                                        ),
                                    );
                            observations.append(entries);
                            coverage.append(observations);
                        }
                        if (bound.financialCoverage.some((c) => c.missingIntervals.length)) {
                            const gaps = el('details');
                            gaps.append(
                                el('summary', 'Tisztázandó ellátási időszakok – pontos dátumok'),
                                el(
                                    'p',
                                    'Csak az egyeztetett, elismert időszakok pénzügyi sorainak hiányait mutatjuk. A dátumok nem bizonyítják a folyósítás napjait vagy az ellátás összegét. A hiányzó adat adategyeztetéssel, illetve korabeli okirattal tisztázható (Tny. 43. § (3), 96/B. §). A minimálbérrel pótlás nem automatikus (Tny. 22. § (4)–(5)); az ellátások kedvezőbb beszámítását továbbra sem igazoltuk. Nem szükséges a kalkulátorhoz régi béradatokat rekonstruálni.',
                                ),
                            );
                            const periods = el('ul'),
                                reasons = {
                                    'no-financial-row': 'nincs pénzügyi sor',
                                    'empty-base': 'üres járulékalap',
                                    'zero-base': 'nulla közölt járulékalap',
                                };
                            for (const c of bound.financialCoverage)
                                for (const gap of c.missingIntervals)
                                    periods.append(
                                        el(
                                            'li',
                                            `${gap.start} – ${gap.end} (${gap.days} nap): ${reasons[gap.reason]}.`,
                                        ),
                                    );
                            gaps.append(periods);
                            coverage.append(gaps);
                        }
                        const u = bound.earlyUnemploymentRemainingThreshold;
                        if (u)
                            coverage.append(
                                el(
                                    'p',
                                    `Munkanélküliségi csoport (${u.years.join(', ')}), ${u.missingDays} hiányzó vagy nulla alapú nap: ${u.dailyGrossThreshold === null ? 'a közölt alapok mellett már nulla további bruttó sem elegendő a teszthez' : `közös fennmaradó bruttó küszöb ${number.format(u.dailyGrossThreshold)} Ft/nap, ha a közölt alapok teljesek a lefedett időszakokra és az összes többi bruttó ezen a határon belül marad`}. Nem becsült összeg, nem jogszabályi plafon.`,
                                ),
                            );
                        const tax = bound.earlyUnemploymentTaxThreshold;
                        if (tax)
                            coverage.append(
                                el(
                                    'p',
                                    `Feltételes 1991. évi adóteszt (${tax.years.join(', ')}): ${tax.dailyGrossThreshold === null ? 'a közölt alapok mellett már nulla további bruttó sem elegendő' : `közös fennmaradó bruttó küszöb ${number.format(tax.dailyGrossThreshold)} Ft/hiányzó nap`}. Csak ha az 1991. évi teljes ellátás adóköteles, a közölt alapok teljesek a lefedett időszakokra, a folyósítási év és napok megfelelnek a feltételezésnek, és minden további bruttó a küszöbön belül marad, a feltételezett csoport beszámítása nem növelheti az átlagot. Járulékot nem vonunk le; csak 1991-re számítunk óvatos képzett adót (3000 Ft éves kedvezménnyel). Nem jogszabályi plafon, nem becslés.`,
                                ),
                            );
                        const tax1992 = bound.earlyUnemploymentTax1992Threshold;
                        if (tax1992)
                            coverage.append(
                                el(
                                    'p',
                                    `Feltételes ${tax ? '1991–1992.' : '1992.'} évi adóteszt (${tax1992.years.join(', ')}): ${tax1992.dailyGrossThreshold === null ? 'a közölt alapok mellett már nulla további bruttó sem elegendő' : `közös fennmaradó bruttó küszöb ${number.format(tax1992.dailyGrossThreshold)} Ft/hiányzó nap`}. Csak teljes adóköteles ellátás, teljes közölt alapok, megfelelő folyósítási év és napok, valamint a küszöbön belüli további bruttó esetén. 1992-re 366 napos évesítéssel számítunk képzett adót, járuléklevonás nélkül; ${tax ? '1991-re a fenti óvatos adótesztet használjuk.' : 'a többi évben a teljes bruttót használjuk.'} Nem igazolt jogi csoportosítás, jogszabályi plafon vagy becslés.`,
                                ),
                            );
                        research.append(coverage);
                    }
                    if (bound.earlyUnemploymentDailyThreshold) {
                        const u = bound.earlyUnemploymentDailyThreshold;
                        const daily = el('details');
                        daily.append(
                            el('summary', 'Történeti munkanélküli ellátások – közös napi küszöb'),
                            el(
                                'p',
                                `${u.years.join(', ')}: ha az egyes évek teljes beszámítható bruttó összege nem haladja meg az adott év többlet-osztónapjainak és a közös ${number.format(u.dailyGrossThreshold)} Ft/nap határnak a szorzatát, a feltételezett munkanélküliségi csoport levonások nélkül sem növelheti az átlagot.`,
                            ),
                            el(
                                'p',
                                `A napi határ harmincszorosa ${number.format(u.dailyGrossThreshold * 30)} Ft. Ez nem igazolt havi ellátás, jogszabályi plafon vagy munkajogi átlagkereset. A folyósítási napok és év, az esetleges utólagos kifizetések és a jogi csoportosítás ellenőrzendők. A korábbi nyugdíjnyilvántartási keresetből nem állapítjuk meg az ellátás összegét.`,
                            ),
                        );
                        research.append(daily);
                    }
                    research.append(
                        el(
                            'p',
                            bound.wholeYearSubsetStatus === 'cannot-improve'
                                ? 'A teljes éves változatok külön-külön sem növelhetik az átlagot a megadott feltételek mellett, ezért ezek bármely egyesítése sem. Ez nem igazolja az éven belüli bontást vagy a jogi csoportosítást.'
                                : 'Nem igazolt minden teljes éves változat külön-külön. Az együttes teszt sikere önmagában nem zárja ki egy kisebb csoport kedvezőbb eredményét.',
                        ),
                    );
                    if (bound.independentUnemploymentThresholds.length) {
                        const independent = el('details');
                        independent.append(
                            el('summary', 'Munkanélküliségi ellátások – külön éves küszöbök'),
                            el(
                                'p',
                                'Az egyes évek saját keretével számolunk, más évből származó többlet nélkül. Feltételes, teljes éves változatok; a közölt alapok teljessége, a folyósítási év és napok, valamint az adótesztnél a teljes ellátás adókötelessége szükséges. Nem jogszabályi plafon, nem becslés.',
                            ),
                        );
                        const list = el('ul'),
                            format = (n: number | null) =>
                                n === null ? 'nulla további bruttó sem elegendő' : `${number.format(n)} Ft/hiányzó nap`;
                        for (const row of bound.independentUnemploymentThresholds)
                            list.append(
                                el(
                                    'li',
                                    `${row.year} (${row.missingDays} nap): bruttó ${format(row.grossDailyThreshold)}${row.taxableDailyThreshold === undefined ? '' : `; feltételes adóteszt: ${format(row.taxableDailyThreshold)}`}.`,
                                ),
                            );
                        independent.append(list);
                        research.append(independent);
                    }
                    research.append(
                        el(
                            'p',
                            'Az éves és együttes teszt nem dönti el a jogszabály szerinti csoportosítást, és nem módosítja a havi nyugdíj-tesztösszegeket.',
                        ),
                    );
                    expert.append(research);
                }
                if (detailed.historicalGyesReferences.length) {
                    const research = el('details');
                    research.append(
                        el('summary', 'Történeti GYES – éves kutatási változatok (nem beszámítva)'),
                        el(
                            'p',
                            'Csak különálló, teljes közölt alapú 1998–2000. évi GYES-időszakok. Feltételezett folyósítási év, történeti nyugdíjjárulék és az általános képzett adójóváírás; a külön GYES-adócsökkentést nem alkalmazzuk. A jogi csoportosítás, a jóváírás és a plafonelszámolás még nem igazolt. Ezek az éves változatok nem módosítják egyik havi tesztösszeget sem.',
                        ),
                    );
                    const alternatives = el('ul');
                    for (const ref of detailed.historicalGyesReferences)
                        alternatives.append(
                            el(
                                'li',
                                `${ref.year}: GYES-alap ${number.format(ref.benefit.gross)} Ft; ${ref.benefit.pensionContributionRate}% nyugdíjjárulék; ellátás nélkül ${ref.excluded ? `${number.format(ref.excluded.net)} Ft nettó / ${ref.excluded.days} osztónap` : 'nincs beszámított kereset vagy osztónap'}; ellátással ${number.format(ref.included.net)} Ft nettó / ${ref.included.days} osztónap (képzett adó: ${number.format(ref.included.tax)} Ft).`,
                            ),
                        );
                    research.append(alternatives);
                    expert.append(research);
                }
                if (!detailed.years.some((y) => y.status === 'estimated' || y.status === 'pdf-data'))
                    refinements.append(
                        el('p', 'Nincs alkalmazható részletes kereseti finomítás; a két összeg ezért azonos.'),
                    );
            }
            const list = el('ul');
            for (const decision of detailed.years.filter(
                (y) => detailed.status === 'conditional-calculated' || y.status !== 'simplified',
            )) {
                const annual = detailed.calculation.annual.find((a) => a.year === decision.year);
                const trace =
                    annual?.assumedMandateContribution ??
                    annual?.assumedEarlyEntrepreneurContribution ??
                    annual?.assumedHistoricalContribution;
                const sequential = annual?.assumedSequentialHistoricalContributions
                    ?.map(
                        (c) =>
                            `${c.kind === 'standard-entrepreneur' ? 'Társas vállalkozói' : 'Megbízási'} alap: ${number.format(c.gross)} Ft; levonás: ${number.format(c.contributions)} Ft.`,
                    )
                    .join(' ');
                list.append(
                    el(
                        'li',
                        `${decision.year}: ${decision.reason}${sequential ? ` ${sequential}` : trace ? ` Közölt alap: ${number.format(trace.gross)} Ft; levonás: ${number.format(trace.contributions)} Ft.` : ''}`,
                    ),
                );
            }
            refinements.append(list);
            calculationDetails.append(refinements);
        } else if (detailed.status === 'favourable-calculated') {
            const c = detailed.comparison,
                chosen = c.preferred === 'included' ? c.included : c.excluded;
            const amount = el('p', `${number.format(chosen.final)} Ft`);
            amount.className = 'amount';
            detailedPanel.append(
                el('p', 'Havi tesztösszeg (feltételezéssel)'),
                amount,
                renderResultQualifications(estimate.qualifications, 'detailed', resultFirst),
                el(
                    'p',
                    `Eltérés az egyszerűsített tesztszámítástól: ${detailed.difference > 0 ? '+' : ''}${number.format(detailed.difference)} Ft/hó.`,
                ),
                el('p', `Osztónap: ${number.format(chosen.days)}.`),
            );
            const details = el('details');
            details.append(
                el('summary', `Kedvezőbb számítás – ${benefitLabels[c.netting.kind]}`),
                el(
                    'p',
                    `${c.netting.year}: közölt járulékalap ${number.format(c.netting.gross)} Ft; feltételezett nyugdíjjárulék ${number.format(c.netting.pensionContribution)} Ft; ${c.mixedAnnual ? `éves képzett adó ellátással ${number.format(c.mixedAnnual.included.tax)} Ft, nélküle ${number.format(c.mixedAnnual.excluded.tax)} Ft` : `képzett adó ${number.format(c.netting.tax!)} Ft`}.`,
                ),
                el(
                    'p',
                    `Ellátással együtt: ${number.format(c.included.final)} Ft/hó (${number.format(c.included.days)} osztónap); ellátás nélkül: ${number.format(c.excluded.final)} Ft/hó (${number.format(c.excluded.days)} osztónap).`,
                ),
                el(
                    'p',
                    c.preferred === 'included'
                        ? 'Az ellátás beszámítása kedvezőbb.'
                        : c.preferred === 'excluded'
                          ? 'Az ellátás kihagyása kedvezőbb.'
                          : 'A két változat azonos havi összeget ad; a kihagyott változatot jelenítjük meg.',
                ),
            );
            details.append(
                el(
                    'p',
                    `${detailed.years.filter((y) => y.status === 'simplified' && (!c.mixedAnnual || y.year !== c.netting.year)).length} egyéb kereseti évben az egyszerűsített adatokat és szabályokat tartjuk meg.`,
                ),
            );
            for (const decision of detailed.years.filter((y) => y.status === 'estimated'))
                details.append(el('p', `${decision.year}: ${decision.reason} Mindkét változatban alkalmazva.`));
            calculationDetails.append(details);
        } else if (detailed.status === 'favourable-unavailable')
            detailedPanel.append(el('p', `${detailed.reason} Az egyszerűsített eredmény érvényben marad.`));
        else
            detailedPanel.append(
                el(
                    'p',
                    detailed.status === 'unavailable'
                        ? 'A részletes tesztszámítás nem áll rendelkezésre; az egyszerűsített eredmény érvényben marad.'
                        : 'Ehhez a PDF-hez még nincs alkalmazható részletes finomítás.',
                ),
            );
        if (
            detailed.status === 'favourable-unavailable' ||
            (detailed.status === 'conditional-calculated' && detailed.deferredBenefitYears.length)
        ) {
            const favourable = el('div');
            favourable.className = 'pdf-favourable-notice';
            favourable.append(
                el('h4', 'Lehetséges kedvezőbb számítás'),
                el(
                    'p',
                    'Egyes ellátások (például GYES vagy álláskeresési járadék) beszámítása még növelheti az összeget.',
                ),
            );
            section.append(favourable);
        }
    } else {
        const blockerTarget = hypothetical ? calculationDetails : section;
        const blocked = el(
            'h4',
            hypothetical ? 'Feltételezés nélküli számítás nem érhető el' : 'Az automatikus számítás nem végezhető el',
        );
        if (!hypothetical) blocked.className = 'pdf-blocked-heading';
        blockerTarget.append(blocked, el('p', 'Nem szükséges hiányzó történeti adatokat megadni.'));
        const list = el('ul');
        for (const code of estimate.blockers) list.append(el('li', baselineBlockers[code]));
        blockerTarget.append(list);
        const unavailable = estimate.years.filter((year) => year.status === 'unavailable').map((year) => year.year);
        if (unavailable.length)
            blockerTarget.append(
                el(
                    'p',
                    `Nem előkészíthető évek: ${unavailable.join(', ')}. A részletek az alábbi részletes nézetben olvashatók.`,
                ),
            );
        // This is a whole-career research alternative, not an annual proposal or
        // a successful ordinary preparation. Keep both attribution hypotheses visible.
        const researchScopes =
            unavailable.includes(2010) && estimate.blockers.every((b) => b === 'unresolved-years')
                ? followingYearOtherWorkCareerScopes(review)
                : undefined;
        if (researchScopes) {
            const explanation =
                'A 2010-ben közölt egyéb munkavégzés alapját külön, biztosított megbízási díjnak, a 10%-os közölt nyugdíjjárulékot 2011. évi fizetés jelének feltételezzük. Mindkét változatban 16% a feltételezett teljes levonás (10% + 6%), a 2010. évi plafonfeltételezést megtartjuk. A fizetés időpontja, az éves jövedelem-hozzárendelés, a mentességek és a tényleges plafonelszámolás nem igazoltak. A napok változatlanok. Nem választjuk ki a magasabb összeget.';
            const renderResearchAssumptions = (
                result: NonNullable<ReturnType<typeof followingYearOtherWorkCareerReferences>>,
            ) => {
                const details = el('details');
                details.append(el('summary', 'A kutatási számítás további feltételezései'));
                const items = el('ul');
                for (const a of result.assumptions) items.append(el('li', assumptionText(a)));
                details.append(items);
                return details;
            };
            const research = followingYearOtherWorkCareerReferences(review, acceptance);
            if (research) {
                const panel = el('div');
                panel.className = 'pdf-other-work-research-result';
                if (resultFirst) {
                    panel.append(
                        el('h4', 'Feltételes számítás – éven átnyúló megbízási díj'),
                        el(
                            'p',
                            'Két lehetséges éves elszámolást vizsgálunk. Feltételes előnézet, nem teljes nyugdíjbecslés; egyik változatot sem választjuk ki. A tényleges összeg mindkettőtől eltérhet.',
                        ),
                    );
                    panel.append(
                        researchAmounts(
                            [
                                [
                                    'Egyszerűsített számítás',
                                    [
                                        ['2010. évi jövedelemként', research.simplified.reportedYear],
                                        ['2011. évi jövedelemként', research.simplified.paymentYear],
                                    ],
                                    research.simplified.difference,
                                ],
                                [
                                    'Részletes számítás',
                                    [
                                        ['2010. évi jövedelemként', research.detailed.reportedYear],
                                        ['2011. évi jövedelemként', research.detailed.paymentYear],
                                    ],
                                    research.detailed.difference,
                                ],
                            ],
                            'Eltérés (2011 − 2010)',
                        ),
                    );
                    panel.append(
                        renderResultQualifications(research.qualifications, 'simplified', true),
                        el('p', 'A későbbi keresetek megadása ebben a kutatási változatban nem támogatott.'),
                    );
                    const disclosure = el('details');
                    disclosure.append(
                        el('summary', 'Alkalmazott feltételezések és a két változat magyarázata'),
                        el('p', 'Az előnézet nem jelent felhasználói elfogadást vagy történeti igazolást.'),
                        el('p', explanation),
                        el(
                            'p',
                            'A két összeg nem jogi alsó és felső határ. A későbbi keresetek hozzáadása és a MÁK-export ebben a kutatási változatban nem támogatott.',
                        ),
                        el(
                            'p',
                            `Elismert szolgálati idő: ${number.format(research.recognisedServiceDays)} nap; az összeghez számított szolgálati idő: ${number.format(research.amountServiceDays)} nap. Osztónap: ${number.format(research.simplified.divisorDays)}.`,
                        ),
                        renderResearchAssumptions(research),
                    );
                    panel.append(disclosure);
                } else {
                    panel.append(
                        el('h4', 'Éven átnyúló megbízási díj – kutatási számítás, nem teljes nyugdíjbecslés'),
                        el('p', explanation),
                        el(
                            'p',
                            'Csak a nyilvántartott adatok alapján. A két összeg nem jogi alsó és felső határ; a tényleges nyugdíj mindkettőtől eltérhet. A későbbi keresetek hozzáadása és a MÁK-export ebben a kutatási változatban nem támogatott.',
                        ),
                        el(
                            'p',
                            `Elismert szolgálati idő: ${number.format(research.recognisedServiceDays)} nap; az összeghez számított szolgálati idő: ${number.format(research.amountServiceDays)} nap.`,
                        ),
                        renderResultQualifications(research.qualifications, 'simplified'),
                    );
                    for (const [label, values] of [
                        ['Egyszerűsített kutatási változat', research.simplified],
                        ['Részletes kutatási változat', research.detailed],
                    ] as const) {
                        panel.append(
                            el('h5', label),
                            el(
                                'p',
                                `2010. évi jövedelemként: ${number.format(values.reportedYear)} Ft/hó; 2011. évi jövedelemként: ${number.format(values.paymentYear)} Ft/hó. Eltérés (2011 − 2010): ${number.format(values.difference)} Ft/hó. Osztónap: ${number.format(values.divisorDays)}.`,
                            ),
                        );
                    }
                    panel.append(renderResearchAssumptions(research));
                }
                section.append(panel);
            } else if (unavailable.filter((y) => y !== 2010).every((y) => availableOffers.has(y))) {
                const otherYears = unavailable.filter((y) => y !== 2010);
                const selected = () => [
                    ...confirmedComponents,
                    ...[...researchScopes, ...otherYears.flatMap((y) => availableOffers.get(y)!.scopes)].map((s) =>
                        confirmPreparationAssumption(review, s),
                    ),
                ];
                const hypothetical = followingYearOtherWorkCareerReferences(review, { confirmations: selected() });
                if (hypothetical) {
                    if (presentation === 'result-first') return showHypothetical(selected(), otherYears);
                    const offer = el('div');
                    offer.className = 'pdf-other-work-research-offer';
                    offer.append(
                        el('h4', 'Éven átnyúló megbízási díj – feltételes kutatási számítás elérhető'),
                        el('p', explanation),
                    );
                    const items = el('ul');
                    for (const y of otherYears) items.append(el('li', `${y}: ${availableOffers.get(y)!.explanation}`));
                    offer.append(items);
                    if (hypothetical.missingEarningsYears.length)
                        offer.append(
                            el(
                                'p',
                                'A hiányzó kereset nem tekinthető nullának; csak az ismert keresetekkel számolunk.',
                            ),
                        );
                    if (hypothetical.deferredBenefitYears.length)
                        offer.append(el('p', 'Az ellátások kedvezőbb beszámítása mindkét változatban elmarad.'));
                    offer.append(
                        renderResultQualifications(hypothetical.qualifications, 'simplified'),
                        renderResearchAssumptions(hypothetical),
                        el(
                            'p',
                            'A gombra kattintva elfogadja a felsorolt feltételezéseket, beleértve a 2010. és 2011. évi forrássorokat érintő külön megerősítéseket. Csak helyi kutatási eredmény készül.',
                        ),
                        button('Két kutatási változat kiszámítása', () => showScenario(selected())),
                    );
                    section.append(offer);
                }
            }
        }
        // Phase 379: distinct research projection, never an ordinary estimate.
        if (unavailable.length && estimate.blockers.every((b) => b === 'unresolved-years')) {
            const projection = cooperativeConditionalProjection(review, acceptance);
            if (projection) {
                const panel = el('div');
                panel.className = 'pdf-cooperative-research-result';
                if (resultFirst) {
                    panel.append(
                        el('h4', 'Feltételes számítás – mezőgazdasági szövetkezet'),
                        el(
                            'p',
                            'Feltételes előnézet, nem teljes nyugdíjbecslés. A szövetkezeti időszakokra nulla kizárt osztónapot feltételezünk; ez nem igazolt. A tesztelt összegek nem jogi alsó és felső határok; a tényleges nyugdíj a tartományon kívül is lehet. Egyik összeget sem választjuk ki.',
                        ),
                    );
                    panel.append(
                        researchAmounts(
                            [
                                [
                                    'Egyszerűsített számítás',
                                    [
                                        [
                                            'Legkisebb tesztelt összeg',
                                            projection.simplified.lowestTested.monthlyPension,
                                        ],
                                        [
                                            'Legnagyobb tesztelt összeg',
                                            projection.simplified.highestTested.monthlyPension,
                                        ],
                                    ],
                                    projection.simplified.spread,
                                ],
                                [
                                    'Részletes számítás',
                                    [
                                        ['Legkisebb tesztelt összeg', projection.detailed.lowestTested.monthlyPension],
                                        [
                                            'Legnagyobb tesztelt összeg',
                                            projection.detailed.highestTested.monthlyPension,
                                        ],
                                    ],
                                    projection.detailed.spread,
                                ],
                            ],
                            'Eltérés',
                        ),
                    );
                    panel.append(
                        renderResultQualifications(cooperativeQualifications(projection), 'simplified', true),
                        el('p', 'A későbbi keresetek megadása ebben a kutatási változatban nem támogatott.'),
                    );
                    const disclosure = el('details');
                    disclosure.append(
                        el('summary', 'Alkalmazott feltételezések és a tesztelt változatok'),
                        el('p', 'Az előnézet nem jelent felhasználói elfogadást vagy történeti igazolást.'),
                        cooperativeDisclosure(projection, false),
                        el('p', `${projection.evaluatedCount} tesztelt változat.`),
                    );
                    for (const [label, range] of [
                        ['Egyszerűsített számítás', projection.simplified],
                        ['Részletes számítás', projection.detailed],
                    ] as const) {
                        const endpoints = el('details');
                        endpoints.append(el('summary', `${label} – végpontok feltételezései`));
                        for (const [name, endpoint] of [
                            ['Legkisebb', range.lowestTested],
                            ['Legnagyobb', range.highestTested],
                        ] as const) {
                            endpoints.append(el('p', name));
                            const list = el('ul');
                            for (const { year, model } of endpoint.hypotheses)
                                list.append(el('li', `${year}: ${cooperativeModelLabels[model] ?? model}`));
                            endpoints.append(list);
                        }
                        disclosure.append(endpoints);
                    }
                    panel.append(disclosure);
                } else {
                    panel.append(
                        el('h4', 'Mezőgazdasági szövetkezet – kutatási számítás, nem teljes nyugdíjbecslés'),
                        cooperativeDisclosure(projection),
                        el('p', `${projection.evaluatedCount} tesztelt változat.`),
                    );
                    for (const [label, range] of [
                        ['Egyszerűsített kutatási változat', projection.simplified],
                        ['Részletes kutatási változat', projection.detailed],
                    ] as const) {
                        panel.append(
                            el('h5', label),
                            el(
                                'p',
                                `Legkisebb tesztelt összeg: ${number.format(range.lowestTested.monthlyPension)} Ft/hó; legnagyobb tesztelt összeg: ${number.format(range.highestTested.monthlyPension)} Ft/hó. Eltérés: ${number.format(range.spread)} Ft/hó.`,
                            ),
                        );
                        const endpoints = el('details');
                        endpoints.append(el('summary', 'A két tesztelt végpont feltételezései'));
                        for (const [name, endpoint] of [
                            ['Legkisebb', range.lowestTested],
                            ['Legnagyobb', range.highestTested],
                        ] as const) {
                            endpoints.append(el('p', name));
                            const list = el('ul');
                            for (const { year, model } of endpoint.hypotheses)
                                list.append(el('li', `${year}: ${cooperativeModelLabels[model] ?? model}`));
                            endpoints.append(list);
                        }
                        panel.append(endpoints);
                    }
                }
                section.append(panel);
            } else {
                const cooperativeYears = unavailable.filter((y) =>
                    review.years.find((e) => e.year === y)?.issues.includes('agricultural-cooperative-unresolved'),
                );
                const otherYears = unavailable.filter((y) => !cooperativeYears.includes(y));
                if (cooperativeYears.length >= 2 && otherYears.every((y) => availableOffers.has(y))) {
                    // Preflight tokens stay local to the feasibility check. Issue fresh
                    // review-bound tokens for the disclosed scopes only on user click.
                    const otherScopes = otherYears.flatMap((y) => availableOffers.get(y)!.scopes);
                    const selectedOther = () => [
                        ...confirmedComponents,
                        ...otherScopes.map((s) => confirmPreparationAssumption(review, s)),
                    ];
                    const preflight = selectedOther();
                    const scopes = combinedCooperativeCareerScopes(review, { confirmations: preflight });
                    const hypothetical =
                        scopes &&
                        cooperativeConditionalProjection(review, {
                            confirmations: [
                                ...preflight,
                                ...scopes.map((s) => confirmPreparationAssumption(review, s)),
                            ],
                        });
                    if (hypothetical && scopes) {
                        if (presentation === 'result-first')
                            return showHypothetical(
                                [...preflight, ...scopes.map((s) => confirmPreparationAssumption(review, s))],
                                otherYears,
                            );
                        const offer = el('div');
                        offer.className = 'pdf-cooperative-research-offer';
                        offer.append(
                            el('h4', 'Mezőgazdasági szövetkezet – feltételes kutatási számítás elérhető'),
                            cooperativeDisclosure(hypothetical),
                        );
                        const items = el('ul');
                        for (const y of otherYears)
                            items.append(el('li', `${y}: ${availableOffers.get(y)!.explanation}`));
                        offer.append(items);
                        offer.append(
                            el(
                                'p',
                                'A gombra kattintva elfogadja a felsorolt, az érintett forrássorokra vonatkozó kutatási feltételezéseket. A belső érzékenységi teszt a naptári adóidőszakot és a feltételezett 30 kizárt napot is vizsgálja; ezek nem részei a megjelenített eredménynek. Csak helyi kutatási eredmény készül.',
                            ),
                            button('Szövetkezeti kutatási változatok kiszámítása', () =>
                                showScenario([
                                    ...selectedOther(),
                                    ...scopes.map((s) => confirmPreparationAssumption(review, s)),
                                ]),
                            ),
                        );
                        section.append(offer);
                    }
                }
            }
        }
        // Offer only the existing narrowly supported scenarios, and only if their
        // combination actually passes every preparation and calculation gate.
        if (
            unavailable.length &&
            unavailable.every((y) => availableOffers.has(y)) &&
            estimate.blockers.every((b) => b === 'unresolved-years')
        ) {
            // Hypothetical feasibility only; issue fresh confirmations on explicit click.
            const selected = () => [
                ...confirmedComponents,
                ...unavailable.flatMap((y) =>
                    availableOffers.get(y)!.scopes.map((s) => confirmPreparationAssumption(review, s)),
                ),
            ];
            if (estimatePdfComparison(review, { confirmations: selected() }).status === 'calculated') {
                if (presentation === 'result-first') return showHypothetical(selected(), unavailable);
                const offer = el('div');
                offer.className = 'pdf-scenario-offer';
                offer.append(
                    el('h4', 'Feltételes tesztszámítás elérhető'),
                    el(
                        'p',
                        'Az ismert adatokkal folytathatja a számítást. Az összeg magasabb vagy alacsonyabb is lehet.',
                    ),
                );
                const items = el('ul');
                for (const y of unavailable) items.append(el('li', `${y}: ${availableOffers.get(y)!.explanation}`));
                offer.append(items);
                if (unavailable.some((y) => inventories.get(y)?.get('missing') !== undefined))
                    offer.append(
                        el(
                            'p',
                            'Ha a hiányzó adat nem szerezhető be, folytathatja a tesztet. A hiányzó kereset nem tekinthető nullának.',
                        ),
                    );
                offer.append(el('p', 'A gombra kattintva elfogadja a felsorolt feltételezéseket.'));
                const action = button('Feltételes tesztszámítás indítása', () => showScenario(selected()));
                action.className = 'primary pdf-scenario-primary';
                offer.append(action);
                section.append(offer);
            }
        }
    }
    if (estimate.status === 'calculated' && estimate.assumptions.length) {
        const warning = el(
            'p',
            'Számítási bizonytalanság: a hiányzó adatok és a feltételezések miatt a tényleges összeg magasabb vagy alacsonyabb is lehet.',
        );
        warning.className = 'notice';
        section.append(warning);
    }
    if (resultFirst && previewDisclosures.length) {
        const disclosure = el('details');
        disclosure.className = 'pdf-preview-assumptions';
        disclosure.append(el('summary', `Alkalmazott éves feltételezések (${previewDisclosures.length} év)`));
        const items = el('ul');
        for (const text of previewDisclosures) items.append(el('li', text));
        disclosure.append(items);
        section.append(disclosure);
    }
    if (resultFirst && coverageInfo.childElementCount) {
        const details = el('details');
        details.append(
            el('summary', `A PDF időszaka és szolgálati idő (${review.coverage!.start} – ${review.coverage!.end})`),
            coverageInfo,
        );
        section.append(details);
    }
    if (estimate.status === 'calculated' && review.coverage) {
        const window = recentEmploymentWindow(review.coverage.end, review.start);
        if (window && hypothetical) {
            // Do not install an extension or export workflow with preview tokens.
            // Issue fresh scoped confirmations only after a specific user action.
            const next = el('details');
            next.className = 'pdf-preview-continuation';
            next.append(
                el('summary', 'A PDF utáni keresetek megadása'),
                el(
                    'p',
                    'A további számításhoz fogadja el az itt ismertetett történeti feltételezéseket. Az előnézet megtekintése önmagában nem jelent elfogadást.',
                ),
            );
            const items = el('ul');
            for (const text of previewDisclosures) items.append(el('li', text));
            for (const a of estimate.assumptions) items.append(el('li', assumptionText(a)));
            const assumptions = el('details');
            assumptions.append(el('summary', 'Alkalmazott feltételezések'), items);
            next.append(
                assumptions,
                button('Feltételezések elfogadása és a későbbi bérek megadása', () =>
                    showScenario(confirmedComponents.map((s) => confirmPreparationAssumption(review, s))),
                ),
            );
            section.append(next);
        } else if (window)
            section.append(renderRecentEmployment(review, acceptance, window, estimate.result, resultFirst));
    }
    if (scenarioActions.childElementCount && !hypothetical && !resultFirst) {
        scenarioTools.append(scenarioActions);
        section.append(scenarioTools);
    }
    const assumptions = el('details');
    assumptions.append(el('summary', `Feltételezések és a számítás hatóköre (${estimate.assumptions.length})`));
    const list = el('ul');
    for (const assumption of estimate.assumptions) list.append(el('li', assumptionText(assumption)));
    assumptions.append(list);
    calculationDetails.append(assumptions);
    if (review.coverage)
        calculationDetails.append(
            el(
                'p',
                'Az adategyeztetési dokumentum a jogosultsági szolgálati időt közli; az összeghez szükséges arányos szolgálati időt külön becsüljük.',
            ),
        );
    if (
        estimate.status === 'calculated' &&
        (estimate.assumptions.includes('concurrent-ordinary') ||
            estimate.assumptions.includes('confirmed-ekho-overlap-paid') ||
            (estimate.assumptions.includes('confirmed-mandate-pre1997-secondary-exclusion') &&
                review.concurrentService))
    ) {
        section.append(
            el(
                'p',
                `A biztosítási sorok összege (${number.format(review.insuranceDaySum)} nap) átfedéseket tartalmaz. Az egyszer számított ${number.format(review.concurrentService!.uniqueDays)} nap egyezik a közölt szolgálati idővel.`,
            ),
        );
    } else for (const code of review.serviceIssues) section.append(el('p', messages[code]));
    calculationDetails.append(renderAnnualDetails(estimate.years, review, hypothetical));
    section.append(calculationDetails);
    if (expert.childElementCount > 1) section.append(expert);
    return section;
}
