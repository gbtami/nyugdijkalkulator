import { annualProposalInventory, type AnnualProposalInventory } from './preparation-proposals.js';
import { unidentifiedAbsenceRule } from './ordinary-absence.js';
import {
    confirmPreparationAssumption,
    type AssumptionConfirmation,
    type AssumptionScope,
} from './preparation-contracts.js';
import type { RegistryReview } from './annual-review.js';
import {
    sameWindowWageExplanation,
    bonusServiceExplanation,
    recognitionPreservationDisclosure,
    wageAbsenceDisclosure,
    wageGroupDisclosure,
    pooledMandateDisclosure,
    recognitionDeficitDisclosure,
    unidentifiedAbsenceExplanation,
    specialCrossRelationshipExplanation,
    specialAbsenceEnvelopeExplanation,
    monthlyFloorExplanation,
    mixedMonthlyFloorExplanation,
    baselineAssumptions,
} from './review-copy.js';
import { el, number, button } from './review-dom.js';

import type { BaselineYear } from './estimate-types.js';

/** UI offer priority is independent of annual preparation priority. */
export function buildScenarioOffers(
    review: RegistryReview,
    entries: readonly BaselineYear[],
    confirmedComponents: readonly AssumptionConfirmation[],
    showScenario: (components: readonly AssumptionConfirmation[]) => void,
) {
    const scenarioActions = el('div');
    scenarioActions.className = 'pdf-scenario-actions';
    type ScenarioOffer = { explanation: string; scopes: readonly AssumptionScope[] };
    const availableOffers = new Map<number, ScenarioOffer>();
    const inventories = new Map<number, AnnualProposalInventory>();
    function offerComponents(year: number, explanation: string, scopes: readonly AssumptionScope[]) {
        if (!availableOffers.has(year)) availableOffers.set(year, { explanation, scopes });
    }
    for (const entry of entries) {
        const source = review.years.find((y) => y.year === entry.year);
        const inventory = source ? annualProposalInventory(review, source) : undefined;
        if (inventory) inventories.set(entry.year, inventory);
        const monthly = inventory?.get('monthly');
        if (monthly && !entry.monthlyContributionFloor) {
            offerComponents(entry.year, monthlyFloorExplanation, monthly.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${monthlyFloorExplanation}`),
                button(`${entry.year}: havi járulékalap – feltételes számítás`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...monthly.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
            continue;
        }
        if (entry.status !== 'unavailable') continue;
        const mixedRegime = inventory?.get('mixed');
        if (mixedRegime) {
            const explanation =
                'A külön közölt munkabér, megbízási, EFO- és EKHO-alapok nem azonos kifizetések (feltételezés). A munkaviszony napjait egyszer számoljuk.' +
                (mixedRegime.payload.trace.overlapDays
                    ? ' Az egyidejű, külön kategóriájú elismert jogviszonyok mindegyikében keresetet feltételezünk; az átfedő napokat egyszer számoljuk. Az egyező közölt szolgálati idő nem igazolja önmagában a kereseti napokat.'
                    : '') +
                (mixedRegime.payload.trace.independentPeriods?.length
                    ? ' A külön, pontosan egyező, elismert időszakokat keresettel fedezettnek feltételezzük. Az EKHO teljes összegszámítási szolgálati ideje és az EFO osztónapjai feltételezettek; a nem tartós megbízási összegszámítási időt a külön alapból számítjuk. Az EFO külön napjai nem növelik a történeti plafont; a más jogviszony által is fedezett napokat egyszer számoljuk.'
                    : '') +
                (mixedRegime.payload.trace.mandateBase >
                (mixedRegime.payload.trace.longTerm?.reduce((n, t) => n + t.base, 0) ?? 0)
                    ? ' A megbízás biztosítása, külön alapja és kifizetési éve feltételezett; a részletes levonás ' +
                      (entry.year <= 2012
                          ? String(mixedRegime.payload.trace.mandateRateTenths! / 10).replace('.', ',') + '%'
                          : entry.year < 2020
                            ? '17%'
                            : entry.year === 2020
                              ? 'július 1. előtt 17%, attól kezdve 18,5%'
                              : '18,5%') +
                      '.' +
                      (entry.year === 2010 ? ' A kifizetéseket január 10. utáninak feltételezzük.' : '') +
                      (entry.year <= 2012
                          ? ' A szokásos járulékrendet és a heti 36 órás mentesség hiányát feltételezzük.'
                          : '') +
                      (entry.year === 2020
                          ? ' A közölt időszak szerinti kifizetést és a különleges átmeneti szabályok, kedvezmények hiányát külön feltételezzük.'
                          : '') +
                      (entry.year === 2026 ? ' A rendes megbízási alap nem tartós jogviszonynak feltételezett.' : '')
                    : '') +
                (mixedRegime.payload.trace.longTerm?.length
                    ? ' A tartós megbízás közölt alapját teljes nyugdíjalapnak tekintjük, a havi alsó határ esetleges emelését már tartalmazónak feltételezzük. A külön elismert kereseti napjait nem arányosítjuk; a levonás 18,5%.'
                    : '') +
                (mixedRegime.payload.trace.efoBase
                    ? ' Az EFO külön nettósítása nem igazolt; az egyszerűsített levonást használjuk.'
                    : '') +
                (mixedRegime.payload.trace.ekhoOriginalBase
                    ? ' A közölt eredeti EKHO-alapot a 15%-os teljes EKHO alá tartozónak feltételezzük, ' +
                      (entry.year <= 2007
                          ? '50%-át számítjuk be, feltételezett 4%-os'
                          : '61%-át számítjuk be, feltételezett 5,5%-os') +
                      ' levonással.'
                    : '') +
                (mixedRegime.payload.trace.historicalCeiling !== undefined
                    ? ' A közös plafon ellenőrzésénél az EFO-alap nem számít bele; az EKHO eredeti alapjának ' +
                      (entry.year <= 2007 ? '50%-át' : '100%-át') +
                      ' vesszük figyelembe (feltételezett plafonelszámolás).'
                    : '') +
                (mixedRegime.payload.trace.assumedOrdinaryFloor
                    ? ' A havi járulékalap-emelés hiányát is feltételezzük.'
                    : '');
            const disclosedExplanation =
                explanation +
                (mixedRegime.payload.trace.assumedOtherWorkRegime
                    ? ' ' + baselineAssumptions['confirmed-other-work-standard-mandate-regime']
                    : '') +
                (mixedRegime.payload.trace.specialCrossRelationship ? ' ' + specialCrossRelationshipExplanation : '') +
                (mixedRegime.payload.trace.specialAbsenceEnvelope ? ' ' + specialAbsenceEnvelopeExplanation : '') +
                wageGroupDisclosure(mixedRegime.payload.trace) +
                (mixedRegime.payload.trace.sameWindowMandateGroups
                    ? ' ' + baselineAssumptions['confirmed-distinct-mandate-same-window']
                    : '') +
                (mixedRegime.payload.trace.overlappingMandatePayments
                    ? ' ' + baselineAssumptions['confirmed-distinct-overlapping-mandate-payments']
                    : '') +
                (mixedRegime.payload.trace.mandateWindowExcesses?.length
                    ? ' ' + baselineAssumptions['confirmed-mandate-reporting-window-ceiling']
                    : '') +
                (mixedRegime.payload.trace.monthlyFloor ? ' ' + mixedMonthlyFloorExplanation : '');
            offerComponents(entry.year, disclosedExplanation, mixedRegime.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${disclosedExplanation}`),
                button(`${entry.year}: vegyes keresetek feltételes számítása`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...mixedRegime.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
            continue;
        }
        const composedEkho = inventory?.get('ekho');
        if (composedEkho) {
            const early = entry.year <= 2007;
            const explanation =
                `A közölt összeget külön, eredeti 15%-os EKHO-alapnak feltételezzük; ${early ? '50%-át' : '61%-át'} számítjuk be, feltételezett ${early ? '4' : '5,5'}%-os levonással és közös adószámítással. Az átfedő napokat egyszer számoljuk, a szolgálati idő változatlan.` +
                (composedEkho.payload.trace.historicalCeiling !== undefined
                    ? ` A ${early ? 'közölt eredeti alap felét' : 'teljes eredeti alapot'} és a munkabért a csökkentett közös járulékplafonhoz mérjük; rendes fizetési évet és teljes járulékrészt feltételezünk, a magánnyugdíjpénztári megoszlás és a tényleges plafonelszámolás nem igazolt.`
                    : '') +
                (composedEkho.payload.trace.independentService?.length
                    ? ' A külön, teljesen elismert EKHO-időszak minden napjára keresetet és teljes összegszámítási szolgálati időt feltételezünk; az átszámított alap eléri az időszaki minimálbért.'
                    : '') +
                (composedEkho.payload.trace.independentService?.some((t) => t.overlapDays > 0)
                    ? ' Az átfedés minden napján mindkét jogviszonyban keresetet feltételezünk; csak a munkabérrel nem fedett EKHO-napok növelik az osztószámot.'
                    : '') +
                (composedEkho.payload.trace.overlapDays
                    ? ' Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.'
                    : '') +
                (composedEkho.payload.trace.assumedOrdinaryFloor
                    ? ' A munkaviszony havi járulékalap-emelésének hiánya külön feltételezés.'
                    : '');
            const disclosed =
                explanation +
                (composedEkho.payload.trace.bonusService ? ' ' + bonusServiceExplanation : '') +
                (composedEkho.payload.trace.specialCrossRelationship ? ' ' + specialCrossRelationshipExplanation : '') +
                (composedEkho.payload.trace.specialAbsenceEnvelope ? ' ' + specialAbsenceEnvelopeExplanation : '') +
                (composedEkho.payload.trace.sameWindowGroups
                    ? ' ' +
                      (composedEkho.payload.trace.recognitionPreservedLeaveDays
                          ? sameWindowWageExplanation.replace(
                                'csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk',
                                'az elismert teljes időszak minimálbérét is vizsgáljuk',
                            )
                          : sameWindowWageExplanation)
                    : '') +
                wageAbsenceDisclosure(composedEkho.payload.trace) +
                recognitionPreservationDisclosure(composedEkho.payload.trace.recognitionPreservedLeaveDays) +
                (composedEkho.payload.trace.assumedUnidentifiedAbsenceDays
                    ? ' ' + unidentifiedAbsenceExplanation
                    : '') +
                (composedEkho.payload.trace.monthlyFloor ? ' ' + mixedMonthlyFloorExplanation : '');
            offerComponents(entry.year, disclosed, composedEkho.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${disclosed}`),
                button(`${entry.year}: EKHO feltételes számítása`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...composedEkho.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const taxableEfo = inventory?.get('taxableUnemploymentEfo');
        if (taxableEfo) {
            const explanation =
                baselineAssumptions['confirmed-taxable-unemployment-efo-research'] +
                (taxableEfo.payload.trace.monthlyFloorAssumed
                    ? ' A havi járulékalap-emelés hiánya külön feltételezés.'
                    : '');
            offerComponents(entry.year, explanation, taxableEfo.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${explanation}`),
                button(`${entry.year}: EFO és munkanélküli ellátás – kutatási számítás`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...taxableEfo.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
            continue;
        }
        const composedEfo = inventory?.get('efo');
        if (composedEfo) {
            const explanation =
                'A közölt EFO-alapokat külön kifizetéseknek tekintjük és beszámítjuk; az átfedő napokat egyszer számoljuk. Az EFO külön nettósítása nem igazolt, ezért az egyszerűsített éves levonást használjuk.' +
                (composedEfo.payload.trace.additionalEfoDays
                    ? ' A munkaviszonyon kívüli, külön elismert EFO-napokat külön feltételezésként osztónapnak tekintjük; a szolgálati időt nem növeljük és nem arányosítjuk.'
                    : '') +
                (composedEfo.payload.trace.historicalCeiling
                    ? ' Az EFO-alap és a külön EFO-napok nem részei a munkaviszony feltételezett történeti járulékplafonjának.'
                    : '') +
                (composedEfo.payload.trace.assumedOrdinaryFloor
                    ? ' A munkaviszony havi járulékalapjának emelését külön feltételezésként kizárjuk.'
                    : '');
            const disclosed =
                explanation +
                wageGroupDisclosure(composedEfo.payload.trace) +
                (composedEfo.payload.trace.monthlyFloor ? ' ' + mixedMonthlyFloorExplanation : '');
            offerComponents(entry.year, disclosed, composedEfo.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${disclosed}`),
                button(`${entry.year}: EFO feltételes számítása`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...composedEfo.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const wageGroup = inventory?.get('wage');
        if (wageGroup) {
            const explanation =
                'Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek; az egyező biztosítási időszakok napjait egyszer számoljuk. A levonások és a teljes összegszámítási szolgálati idő feltételezettek.' +
                (wageGroup.payload.trace.annualLimit !== null
                    ? ' A történeti közös plafon elszámolása feltételezett.'
                    : '') +
                (wageGroup.payload.trace.assumedOrdinaryFloor
                    ? ' A havi járulékalap-emelés hiánya külön feltételezés.'
                    : '') +
                (wageGroup.payload.trace.sameWindowGroups ? ' ' + sameWindowWageExplanation : '') +
                wageAbsenceDisclosure(wageGroup.payload.trace) +
                (wageGroup.payload.trace.assumedUnidentifiedAbsenceDays ? ' ' + unidentifiedAbsenceExplanation : '');
            offerComponents(entry.year, explanation, wageGroup.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${explanation}`),
                button(`${entry.year}: átfedő munkabérek – külön kifizetések`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...wageGroup.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const composedMandate = inventory?.get('mandate');
        if (composedMandate) {
            const explanation =
                composedMandate.payload.trace.excludedSecondaryBase !== undefined
                    ? `A munkaviszonyt teljes törvényes munkaidős főfoglalkozásnak feltételezzük; az átfedő megbízás ${number.format(composedMandate.payload.trace.excludedSecondaryBase)} Ft alapját nem számítjuk be. A munkaidő és a jogviszony besorolása nem igazolt. Az átfedő napokat egyszer számoljuk. A beszámított kereset történeti levonása és plafonelszámolása feltételezett.${composedMandate.payload.trace.mandateBase ? ' A külön, nem átfedő megbízás alapját főfoglalkozásként beszámítjuk, feltételezett 10%-os levonással.' : ''}`
                    : 'A közölt megbízási alapot külön biztosított kifizetésnek feltételezzük. A biztosítás, a kifizetés éve és a mentességek hiánya nem igazolt. Az átfedő napokat egyszer számoljuk.' +
                      (composedMandate.payload.trace.pre1997Primary
                          ? ' A külön, nem átfedő jogviszonyokat főfoglalkozásnak feltételezzük; az elismert napokat nem arányosítjuk.'
                          : composedMandate.payload.trace.independentService
                            ? ' A külön elismert megbízás osztónapjait és minimálbér-arányos szolgálati idejét külön feltételezéssel számítjuk.'
                            : '') +
                      (entry.year <= 2012
                          ? (composedMandate.payload.trace.historicalCeiling === undefined
                                ? ' Az érintett időszakban nincs általános járulékplafon.'
                                : ` A közös plafon ${number.format(composedMandate.payload.trace.historicalCeiling)} Ft; a plafonelszámolás nem igazolt.`) +
                            ` A részletes megbízási levonás feltételezetten ${composedMandate.payload.trace.rateTenths / 10}%.` +
                            (composedMandate.payload.trace.pre1997Primary
                                ? ''
                                : ' A heti 36 órás mentesség nem igazolt.') +
                            (entry.year === 2010 ? ' A megbízási kifizetéseket január 10. utáninak feltételezzük.' : '')
                          : entry.year < 2020
                            ? ' A részletes levonás 17%.'
                            : entry.year === 2020
                              ? ' A július előtti külön alapra 17%, a többi alapra 18,5%; az időbeli besorolás feltételezett.'
                              : ' A szokásos levonás 18,5%.') +
                      (composedMandate.payload.trace.longTerm
                          ? ' A külön tartós megbízás közölt alapját teljes nyugdíjalapnak feltételezzük, az alsó határral együtt. Havi bontást és kivételeket nem igazolunk; a tartós megbízás elismert kereseti napjait nem arányosítjuk.' +
                            (composedMandate.payload.trace.mandateBase >
                            composedMandate.payload.trace.longTerm.reduce((n, t) => n + t.base, 0)
                                ? ' A többi megbízási címkét szokásos jogviszonynak feltételezzük.'
                                : '')
                          : entry.year === 2026
                            ? ' A megbízási címkét nem tartós jogviszonynak feltételezzük.'
                            : '') +
                      (composedMandate.payload.trace.wageOverlapDays
                          ? ' Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.'
                          : '') +
                      (composedMandate.payload.trace.assumedOrdinaryFloor
                          ? ' A munkaviszony havi alsó határ miatti többletalap hiánya külön feltételezés.'
                          : '');
            const disclosedExplanation =
                explanation +
                (composedMandate.payload.trace.assumedOtherWorkRegime
                    ? ' ' + baselineAssumptions['confirmed-other-work-standard-mandate-regime']
                    : '') +
                (composedMandate.payload.trace.specialCrossRelationship
                    ? ' ' + specialCrossRelationshipExplanation
                    : '') +
                (composedMandate.payload.trace.specialAbsenceEnvelope ? ' ' + specialAbsenceEnvelopeExplanation : '') +
                (composedMandate.payload.trace.sameWindowGroups ? ' ' + sameWindowWageExplanation : '') +
                wageAbsenceDisclosure(composedMandate.payload.trace) +
                recognitionDeficitDisclosure(composedMandate.payload.trace.unexplainedExcludedDays) +
                pooledMandateDisclosure(composedMandate.payload.trace.pooledService) +
                (composedMandate.payload.trace.assumedUnidentifiedAbsenceDays
                    ? ' ' + unidentifiedAbsenceExplanation
                    : '') +
                (composedMandate.payload.trace.sameWindowMandateGroups
                    ? ' ' + baselineAssumptions['confirmed-distinct-mandate-same-window']
                    : '') +
                (composedMandate.payload.trace.overlappingMandatePayments
                    ? ' ' + baselineAssumptions['confirmed-distinct-overlapping-mandate-payments']
                    : '') +
                (composedMandate.payload.trace.mandateWindowExcesses?.length
                    ? ' ' + baselineAssumptions['confirmed-mandate-reporting-window-ceiling']
                    : '') +
                (composedMandate.payload.trace.monthlyFloor ? ' ' + mixedMonthlyFloorExplanation : '');
            offerComponents(entry.year, disclosedExplanation, composedMandate.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${disclosedExplanation}`),
                button(`${entry.year}: megbízás feltételes számítása`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...composedMandate.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const absence = inventory?.get('absence');
        const cappedScope = absence?.scopes[0];
        if (cappedScope) {
            const explanation =
                cappedScope.rule === unidentifiedAbsenceRule
                    ? unidentifiedAbsenceExplanation +
                      ' A közölt munkabért és jutalmat teljes beszámítható alapnak feltételezzük, a csökkentett közös plafont ellenőrizzük.'
                    : cappedScope.rule === 'modern-ordinary-absence'
                      ? 'A közölt kereset teljes beszámítható alap. A távolléti napokat az osztónapokból levonjuk. Ha a havi adatok hiányoznak, feltételezzük, hogy a járulékfizetési alsó határ nem növeli a közölt alapot; a havi elszámolás nem igazolt.'
                      : cappedScope.rule === 'transition-ordinary-absence'
                        ? 'A közölt munkabér és jutalom beszámítható alap; a távollét járulékalap nélküli idő. Az egyes plafonrészekhez tartozó lehetséges legnagyobb összeg belefér az adott határba; a havi kifizetések nem igazoltak. A szolgálati idő változatlan.'
                        : 'A közölt munkabér és jutalom teljes beszámítható alap; a távollét járulékalap nélküli idő. Az összesített kereset nem haladja meg az együttes járulékfizetési napok alapján csökkentett éves plafont. Az elismert szolgálati idő változatlan; a történeti kivételek nem igazoltak.';
            offerComponents(entry.year, explanation, [cappedScope]);
            scenarioActions.append(
                el('p', `${entry.year}: ${explanation}`),
                button(
                    cappedScope.rule === unidentifiedAbsenceRule
                        ? `${entry.year}: nem azonosított távollét – feltételes számítás`
                        : cappedScope.rule === 'modern-ordinary-absence'
                          ? `${entry.year}: távollét és járulékalap – feltételes számítás`
                          : `${entry.year}: távollét és történeti plafon – feltételes számítás`,
                    () => showScenario([...confirmedComponents, confirmPreparationAssumption(review, cappedScope)]),
                ),
            );
        }
        const jenyi = inventory?.get('jenyi');
        if (jenyi) {
            const explanation =
                'A JENYI keresetet és jutalmat főfoglalkozású munkabérnek, a táppénzes napokat kereset nélkülinek tekintjük. Az elismert szolgálati idő nem változik; a csökkentett történeti plafon feltételezett. Részleges januári vagy februári hónapnál szigorúbb összesített plafonellenőrzést használunk; a havi elszámolás nem ismert. A közölt befizetett járulék csak ellenőrző adat; a számított levonás mindkét módban feltételesen 12%. Plafont meghaladó keresetnél nincs automatikus csökkentés.';
            offerComponents(entry.year, explanation, jenyi.scopes);
            scenarioActions.append(
                el('p', `1993: ${explanation}`),
                button('1993: JENYI és táppénz feltételes számítása', () =>
                    showScenario([
                        ...confirmedComponents,
                        ...jenyi.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const cooperative = inventory?.get('cooperative');
        if (cooperative) {
            const explanation =
                'Az egyező szövetkezeti keresetet és járulékalapot egyszer számoljuk; a közölt 6%-os nyugdíjjárulék csak ellenőrző adat, nem a számított levonás. Az elismert napokat osztónapnak tekintjük, a szolgálati idő változatlan. A 11,5%-os egyszerűsített levonás, a kifizetés éve, a beszámíthatóság és a plafonelszámolás feltételezett; a jogviszony pontos típusa ismeretlen.';
            offerComponents(entry.year, explanation, cooperative.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${explanation}`),
                button(`${entry.year}: szövetkezeti kereset – feltételes teszt`, () =>
                    showScenario([
                        ...confirmedComponents,
                        ...cooperative.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const sequential = inventory?.get('sequential');
        if (sequential) {
            const explanation =
                'A közölt JENYI és JEL kereseteket főfoglalkozású jövedelemnek feltételezzük, külön kereseti időszakokkal és plafonokkal. Az egyszerűsített levonás 11,5%, a részletes módban a JEL alapra feltételesen 10%. A nem lefedett elismert napok keresete ismeretlen: nincs hozzájuk számított kereset, osztónap vagy plafonkeret. A közölt befizetett járulék nem igazolja a számított levonást.';
            offerComponents(entry.year, explanation, sequential.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${explanation}`),
                button('1996: JENYI / JEL – feltételes teszt', () =>
                    showScenario([
                        ...confirmedComponents,
                        ...sequential.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const mixed1998 = inventory?.get('mixed1998');
        if (mixed1998) {
            const explanation =
                'A közölt megbízási alapot külön biztosítási sor hiányában beszámíthatónak feltételezzük. A GYES összegét és napjait kihagyjuk az átlagból, az elismert szolgálati idő megmarad. A munkabér és a megbízás közös plafonját a munkabéres napok alapján számítjuk. Plafon miatti csökkentés esetén annak megoszlása ismeretlen, ezért a részletes levonás és a GYES beszámítási kutatási változata nem alkalmazható. A tényleges biztosítás és plafonelszámolás nem igazolt.';
            offerComponents(entry.year, explanation, mixed1998.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${explanation}`),
                button('1998: munkabér / megbízás / GYES – feltételes teszt', () =>
                    showScenario([
                        ...confirmedComponents,
                        ...mixed1998.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]),
                ),
            );
        }
        const historicalUnemployment = inventory?.get('historicalUnemployment');
        if (historicalUnemployment) {
            const payload = historicalUnemployment.payload;
            const explanation = payload.continuationHypothesis
                ? `${baselineAssumptions['confirmed-historical-unemployment-continuity']} A megerősítés a ${entry.year} és ${entry.year + 1}. év érintett forrássoraira vonatkozik.${payload.jenyiResearch?.missingBenefitDays ? ' Hiányzó pénzügyi sor: az ellátási összeg ismeretlen, nem nulla.' : ''}`
                : baselineAssumptions['confirmed-historical-unemployment-exclusion'];
            offerComponents(entry.year, explanation, historicalUnemployment.scopes);
            scenarioActions.append(
                el('p', `${entry.year}: ${explanation}`),
                button(
                    `${entry.year}: ${payload.continuationHypothesis ? 'JENYI és éven átnyúló ellátás – kutatási számítás' : 'munkabér és munkanélküli ellátás – feltételes számítás'}`,
                    () =>
                        showScenario([
                            ...confirmedComponents,
                            ...historicalUnemployment.scopes.map((s) => confirmPreparationAssumption(review, s)),
                        ]),
                ),
            );
        }
        const missing = inventory?.get('missing');
        if (!missing) continue;
        offerComponents(
            entry.year,
            'A hiányzó kereset összege ismeretlen; csak az ismert keresetekkel és osztónapokkal számolunk. Az elismert szolgálati idő megmarad.',
            missing.scopes,
        );
        scenarioActions.append(
            button(`${entry.year}: igazolhatatlan kereset – feltételes teszt`, () => {
                if (
                    window.confirm(
                        `${entry.year}: a kereseti adatok nem állnak rendelkezésre, és a beszerzésük sem lehetséges? A feltételes teszt csak az ismert kereseteket és azok osztónapjait használja. Ez nem igazolt nulla kereset és nem hivatalos számítás; az eredmény magasabb vagy alacsonyabb is lehet.`,
                    )
                )
                    showScenario([
                        ...confirmedComponents,
                        ...missing.scopes.map((s) => confirmPreparationAssumption(review, s)),
                    ]);
            }),
        );
    }
    return { scenarioActions, availableOffers, inventories };
}
