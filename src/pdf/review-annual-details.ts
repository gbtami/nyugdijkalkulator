import { benefitLabels } from './registry-layout.js';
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
    messages,
    baselineAssumptions,
} from './review-copy.js';
import { el, number } from './review-dom.js';

import type { BaselineYear } from './estimate-types.js';

export function renderAnnualDetails(entries: readonly BaselineYear[], review: RegistryReview, hypothetical: boolean) {
    const details = el('details');
    details.append(el('summary', 'Az automatikus éves előkészítés részletei'));
    const years = el('ul');
    for (const year of entries) {
        let text: string;
        if (year.status === 'missing-earnings-scenario') {
            text = `${hypothetical ? 'Feltételezett' : 'Külön megerősített'} hiányzó kereseti adat: ${year.recognisedDays} elismert nap megmarad. A feltételes teszt nem használ erre az évre kereseti összeget vagy osztónapot; a tényleges kereset ismeretlen.`;
        } else if (year.status === 'composed-mandate-scenario') {
            const t = year.trace;
            text = `Megbízás (feltételes): ${number.format(t.salary)} Ft munkabér, ${number.format(t.bonus)} Ft jutalom, ${number.format(t.mandateBase)} Ft beszámított megbízási alap; ${t.days} osztónap.${t.assumedUnidentifiedAbsenceDays ? ` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}` : ''}${recognitionDeficitDisclosure(t.unexplainedExcludedDays)}${pooledMandateDisclosure(t.pooledService)}${t.wageOverlapDays ? ` ${t.wageOverlapDays} átfedő munkabérnap; a munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.` : ''}${t.excludedSecondaryBase !== undefined ? ` Kizárt mellékfoglalkozás: ${number.format(t.excludedSecondaryBase)} Ft (feltételezés).` : ''}${t.historicalCeiling !== undefined ? ` Közös plafon: ${number.format(t.historicalCeiling)} Ft.` : ''} Az elismert szolgálati idő változatlan.${t.longTerm ? ` Tartós megbízás: ${number.format(t.longTerm.reduce((n, s) => n + s.base, 0))} Ft közölt alap; ${t.longTerm.reduce((n, s) => n + s.additionalDays, 0)} további osztónap, arányosítás nélkül (feltételezés).` : ''}${t.independentService ? ` Külön megbízás: ${t.independentService.reduce((n, s) => n + s.insuredDays, 0)} osztónap, az összeghez ${t.independentService.reduce((n, s) => n + s.amountDays, 0)} szolgálati nap (feltételezés).` : ''}`;
            if (t.sameWindowMandateGroups) text += ' ' + baselineAssumptions['confirmed-distinct-mandate-same-window'];
            if (t.sameWindowGroups) text += ' ' + sameWindowWageExplanation;
            text += wageAbsenceDisclosure(t);
        } else if (year.status === 'concurrent-efo-scenario') {
            const t = year.trace;
            text = `EFO (feltételes): ${number.format(t.salary)} Ft munkabér, ${number.format(t.bonus)} Ft jutalom, ${number.format(t.efoBase)} Ft EFO-alap (${t.efoDays} nap). Összesen ${t.days} osztónap; az elismert szolgálati idő nem változik. Az EFO külön nettósítása nem igazolt.${t.additionalEfoDays ? ` Ebből ${t.additionalEfoDays} külön elismert EFO-nap feltételezett osztónap; az EFO szolgálati idejét nem arányosítjuk.` : ''}${t.historicalCeiling ? ` A munkaviszony ${t.historicalCeiling.ordinaryDays} járulékplafon-napja, plafonja ${number.format(t.historicalCeiling.ordinaryLimit)} Ft; az EFO-alap külön feltételezéssel a plafonon kívül marad.` : ''}${t.assumedOrdinaryFloor ? ' A havi járulékalap-emelés hiánya feltételezett.' : ''}`;
            text += wageGroupDisclosure(t);
        } else if (year.status === 'overlapping-wage-scenario') {
            const t = year.trace;
            text = `Átfedő munkabér (feltételes): ${t.records} külön kifizetésnek tekintett sor, ${number.format(t.regular)} Ft rendszeres kereset${t.bonus ? `, ${number.format(t.bonus)} Ft jutalom` : ''}; ${t.days} osztónap, ebből ${t.overlapDays} átfedő nap egyszer számolva. ${t.annualLimit === null ? 'Nincs járulékfizetési felső határ.' : `Éves közös plafon: ${number.format(t.annualLimit)} Ft.`} A szolgálati idő változatlan.${t.assumedOrdinaryFloor ? ' A havi járulékalap-emelés hiánya feltételezett.' : ''}`;
            if (t.sameWindowGroups) text += ' ' + sameWindowWageExplanation;
            text += wageAbsenceDisclosure(t);
            if (t.assumedUnidentifiedAbsenceDays)
                text += ` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}`;
        } else if (year.status === 'mixed-regime-scenario') {
            const t = year.trace;
            text = `Feltételes vegyes keresetek: ${number.format(t.salary)} Ft munkabér, ${number.format(t.mandateBase)} Ft megbízási alap, ${number.format(t.efoBase)} Ft EFO-alap, ${number.format(t.ekhoOriginalBase)} Ft eredeti EKHO-alap (${number.format(t.ekhoGross)} Ft átszámítva); ${year.row.days} osztónap. Az elismert szolgálati idő változatlan.${t.independentPeriods?.length ? ` Ebből ${t.independentPeriods.reduce((n, p) => n + p.additionalDays, 0)} további elismert nap; ${t.independentPeriods.reduce((n, p) => n + p.days - p.amountDays, 0)} nap feltételezett összegszámítási csökkentés.` : ''}${t.overlapDays ? ` ${t.overlapDays} átfedő nap egyszer számolva.` : ''}${t.longTerm?.length ? ` Tartós megbízás (a megbízási alapon belül): ${number.format(t.longTerm.reduce((n, p) => n + p.base, 0))} Ft, ${t.longTerm.reduce((n, p) => n + p.days, 0)} elismert jogviszonynap (átfedés esetén nem adódik hozzá újra); a közölt alap alsóhatár-ellenőrzése feltételes.` : ''}${t.historicalCeiling !== undefined ? ` Közös járulékplafon: ${number.format(t.historicalCeiling)} Ft.` : ''}${t.oldLawBase !== undefined ? ` A július 1. előtti megbízási alap ${number.format(t.oldLawBase)} Ft (feltételezett 17%-os részletes levonás), a későbbi alap ${number.format(t.mandateBase - t.oldLawBase)} Ft (18,5%).` : ''}`;
            if (t.sameWindowMandateGroups) text += ' ' + baselineAssumptions['confirmed-distinct-mandate-same-window'];
            text += wageGroupDisclosure(t);
        } else if (year.status === 'ekho-scenario') {
            const t = year.trace;
            text = `EKHO (feltételes): ${number.format(t.originalBase)} Ft alap, ${number.format(t.gross)} Ft beszámított bruttó, ${number.format(t.afterContributions)} Ft járuléktalanított kereset; ${t.days} osztónap a munkabérrel együtt.${t.assumedUnidentifiedAbsenceDays ? ` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}` : ''}${t.independentService?.length ? ` Ebből ${t.independentService.reduce((n, r) => n + r.additionalDays, 0)} nap külön EKHO-időszak; teljes kereseti és összegszámítási szolgálati napokat feltételezünk.${t.independentService.some((r) => r.overlapDays > 0) ? ` ${t.independentService.reduce((n, r) => n + r.overlapDays, 0)} átfedő nap egyszer számolva.` : ''}` : ''}${t.overlapDays ? ` Ebből ${t.overlapDays} átfedő munkabérnap egyszer számolva, a sorok külön kifizetésnek tekintve.` : ''}${t.historicalCeiling !== undefined ? ` Közös járulékplafon: ${number.format(t.historicalCeiling)} Ft (${year.year <= 2007 ? 'az eredeti EKHO-alap 50%-ával' : 'az eredeti EKHO-alappal'} ellenőrizve).` : ''} A szolgálati idő változatlan.`;
            if (t.sameWindowGroups)
                text +=
                    ' ' +
                    (t.recognitionPreservedLeaveDays
                        ? sameWindowWageExplanation.replace(
                              'csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk',
                              'az elismert teljes időszak minimálbérét is vizsgáljuk',
                          )
                        : sameWindowWageExplanation);
            text += wageAbsenceDisclosure(t) + recognitionPreservationDisclosure(t.recognitionPreservedLeaveDays);
            if (t.bonusService) text += ' ' + bonusServiceExplanation;
        } else if (year.status === 'mixed-1998-scenario') {
            const t = year.trace;
            text = `Feltételes munkabér / megbízás: ${number.format(t.salary)} + ${number.format(t.mandateBase)} Ft közölt kereset; közös plafon ${number.format(t.combinedLimit)} Ft, feltételezetten kizárt ${number.format(t.excludedByCeiling)} Ft; ${number.format(year.row.regular)} Ft beszámított kereset, ${year.row.days} osztónap (ebből ${t.mandateDays} megbízási nap). GYES: ${number.format(t.benefitBase)} Ft és ${t.benefitDays} nap kizárva az átlagból; ${t.recognisedDays} elismert nap megmarad. Nem igazolt plafonelszámolás.`;
        } else if (year.status === 'cooperative-scenario') {
            text = `Szövetkezeti kereset (feltételes): ${number.format(year.row.regular)} Ft egyező kereset és járulékalap egyszer számolva, ${year.row.days} osztónap; összesített határ ${number.format(year.trace.ceiling)} Ft. Egyszerűsített levonás: ${year.trace.rate}%; a tényleges jogviszonyt és levonást nem igazoljuk. A szolgálati idő változatlan.`;
        } else if (year.status === 'sequential-1996-scenario') {
            const t = year.trace;
            text = `Feltételes JENYI / JEL: ${number.format(t.salary)} Ft kereset, ${number.format(t.bonus)} Ft jutalom, ${number.format(t.reportedBase)} Ft járulékalap; ${t.salaryDays} + ${t.baseDays} = ${year.row.days} osztónap; ${t.recognisedDays} elismert nap megmarad, ebből ${t.uncoveredDays} naphoz nincs közölt kereset. Nem igazolt nulla kereset.`;
        } else if (year.status === 'taxable-unemployment-efo-scenario') {
            const t = year.trace;
            text = `EFO és adóköteles munkanélküli ellátás (kutatási változat): ${number.format(t.ordinaryGross)} Ft munkabér és jutalom, ${number.format(t.efoBase)} Ft EFO-alap; ${number.format(t.excludedBenefitBase)} Ft ellátási alap kizárva. ${t.ordinaryDays} + ${t.benefitEfoDays} = ${year.row.days} feltételezett osztónap; ${t.recognisedDays} elismert szolgálati nap megmarad. A kedvezőbb ellátásszámítás nem igazolt.${t.monthlyFloorAssumed ? ' A havi járulékalap-emelés hiánya feltételezett.' : ''}`;
        } else if (year.status === 'historical-unemployment-scenario') {
            text = `Feltételes történeti munkabér: ${number.format(year.row.regular)} Ft és ${number.format(year.row.bonus)} Ft jutalom, ${year.row.days} osztónap. ${benefitLabels[year.trace.kind]}: ${number.format(year.trace.gross)} Ft közölt járulékalap és ${year.trace.days} nap kizárva; ${year.recognisedDays} elismert nap megmarad. A kedvezőbb ellátásszámítás nem igazolt.${year.continuationHypothesis ? ' A folytonosság és a JENYI bérbesorolás nem igazolt.' : ''}${year.trace.reportedBaseIncomplete ? ` A közölt alap nem teljes összeg; ${year.jenyiResearch?.missingBenefitDays ?? 0} naphoz nincs pénzügyi sor, az összeg ismeretlen.` : ''}`;
        } else if (year.status === 'mixed-benefit-baseline') {
            text = `${number.format(year.row.regular)} Ft munkabér, ${year.row.days} osztónap; ${benefitLabels[year.trace.kind]} ${number.format(year.trace.gross)} Ft közölt járulékalap és ${year.trace.days} nap ${year.trace.exclusionOnly ? 'nem szerepel az egyszerűsített átlagban; a történeti részletes összehasonlítás még nem érhető el.' : 'csak a részletes összehasonlításban.'} A szolgálati időt nem csökkentjük.`;
        } else if (year.status === 'benefit-baseline') {
            text = `${(year.trace.kinds ?? [year.trace.kind]).map((k) => benefitLabels[k]).join(' / ')}: ${year.trace.reportedBaseIncomplete && year.trace.gross === 0 ? 'nincs közölt pozitív járulékalap (a teljes összeg nem ismert)' : `közölt járulékalap ${number.format(year.trace.gross)} Ft${year.trace.reportedBaseIncomplete ? ' (hiányos közlés, nem igazolt teljes összeg)' : ''}`}, ${year.trace.days} elismert nap; az egyszerűsített átlagban 0 Ft és 0 osztónap. A szolgálati időt nem csökkentjük.`;
        } else if (year.status === 'concurrent-baseline' || year.status === 'sequential-wage-mandate-baseline') {
            const t = year.trace;
            text = `${year.status === 'concurrent-baseline' ? 'Párhuzamos jogviszonyok' : 'Egymást követő munkaviszony és megbízás'}: közölt munkabér ${number.format(t.reportedRegular)} Ft, járulékalap ${number.format(t.reportedBase)} Ft; ${t.insuredDays} egyedi biztosítási nap, ebből ${t.concurrentDays} átfedő, ${t.excludedDays} kizárt nap; ${year.row.days} osztónap. Egyszerűsített levonás: ${t.rate}%.${t.ceiling ? ` Közös plafon: ${number.format(t.ceiling.dailyLimit)} Ft × ${t.ceiling.days} nap = ${number.format(t.ceiling.amount)} Ft; a közölt összegeket változatlanul vesszük figyelembe.` : ''}`;
        } else if (year.status === 'jenyi-baseline') {
            const t = year.trace;
            text = `${t.assumedSicknessDays !== undefined ? `Feltételes 1993: ${t.assumedSicknessDays} táppénzes napot kizárunk az osztó- és plafonnapokból, a szolgálati idő változatlan. ` : ''}JENYI: ${t.sources.length} kereseti forrássor, egyező munkaviszony-időszakok; ${number.format(year.row.regular)} Ft kereset, ${number.format(year.row.bonus)} Ft jutalom, ${year.row.days} osztónap. Összesített határ: ${t.earlyLimit ? `${t.earlyLimit.cappedPeriodMonths} teljes hónap${t.earlyLimit.partialMonthDays ? `, ${t.earlyLimit.partialMonthDays} részleges havi kereseti nap (${number.format(t.earlyLimit.partialMonthCeiling!)} Ft feltételezett határ)` : ''} és ${t.earlyLimit.dailyPeriodDays} napi határú nap; plafon ${number.format(t.ceiling)} Ft, plafon nélküli kereset és jutalom ${number.format(t.earlyLimit.uncappedEarnings)} Ft` : `${number.format(t.dailyLimit!)} Ft × ${year.row.days} nap = ${number.format(t.ceiling)} Ft`}. A közölt kereseti összegeket nem módosítjuk. Feltételezett főfoglalkozású munkabér, egyszerűsített levonás: ${t.rate}%.`;
        } else if (year.status === 'reported-base-baseline') {
            const t = year.trace;
            text = `${t.sources.some((s) => s.category === 'self-employed') ? 'Egyéni vállalkozó – feltételezett beszámítható alap. ' : ''}Közölt járulékalap: ${number.format(t.reportedBase)} Ft (${t.sources.length} forrássor); egyszerűsített járulékkulcs: ${t.rate}%, ${year.row.days} osztónap. Nem munkabérként azonosított forrásadat, hanem egyszerűsített adóköteles számítási alap.${t.sources.some((s) => s.standardRate !== null && s.standardRate !== t.rate) ? ` Az eltérő általános történeti kulcs (${[...new Set(t.sources.filter((s) => s.standardRate !== null && s.standardRate !== t.rate).map((s) => s.standardRate))].join(', ')}%) az egyszerűsített módban nincs alkalmazva.` : ''}${t.sources.some((s) => s.standardRate === null) ? (year.year === 2020 ? ' A július 1-jén átnyúló megbízási alap felosztása nem ismert; a teljes éves egyszerűsített adatot megtartjuk.' : ' A jogviszony teljes évre érvényes általános történeti kulcsa nincs tisztázva; az egyszerűsített kulcsot alkalmazzuk.') : ''}${t.ceiling ? ` A közölt alap nem haladja meg az összesített határt: ${number.format(t.ceiling.dailyLimit)} Ft × ${t.ceiling.days} nap = ${number.format(t.ceiling.amount)} Ft. Az alapot nem módosítjuk.` : ''}${t.earlyCeiling ? ` Összesített történeti határ: ${number.format(t.earlyCeiling.amount)} Ft (${t.earlyCeiling.periods.map((p) => `${p.label}: ${number.format(p.amount)} Ft${p.reportedBase !== undefined ? `, közölt alap ${number.format(p.reportedBase)} Ft` : ''}`).join('; ')}). Az alapot nem módosítjuk.` : ''}`;
        } else if (year.status === 'daily-ceiling-baseline') {
            const t = year.trace;
            text = `Egyszerűsített plafonszámítás: közölt kereset ${number.format(t.reportedRegular)} Ft; napi határ ${number.format(t.dailyLimit)} Ft × ${t.ceilingDays} nap = ${number.format(t.ceiling)} Ft. Beszámított kereset ${number.format(year.row.regular)} Ft, ${year.row.days} osztónap.`;
        } else if (year.status === 'early-ceiling-baseline') {
            const t = year.trace;
            text = `Egyszerűsített plafonszámítás: közölt kereset ${number.format(t.reportedRegular)} Ft, jutalom ${number.format(t.reportedBonus)} Ft; a korlátozott időszak határa ${t.ceiling === null ? 'nincs' : number.format(t.ceiling) + ' Ft'} (${t.cappedPeriodMonths} teljes hónap, ${t.dailyPeriodDays} napi határú nap). Beszámított kereset ${number.format(year.row.regular)} Ft, jutalom ${number.format(year.row.bonus)} Ft, ${year.row.days} osztónap.${t.unsplit1992 ? ' A március 1-jén átnyúló adat a teljes összeggel sem lépi túl a korlátozott időszak határát; felosztást nem feltételezünk.' : ''}`;
        } else if (year.status === 'passive-sickness' || year.status === 'mixed-passive-sickness') {
            text = `Passzív táppénz: ${year.trace.passiveDays} elismert szolgálati nap, 0 Ft beszámított kereset és 0 osztónap az ellátásra. ${year.status === 'mixed-passive-sickness' ? `${number.format(year.row.regular)} Ft külön munkabér, ${year.row.days} osztónap.` : 'Nincs külön munkabérsor.'}`;
        } else if (year.status === 'full-year-sickness') {
            text = `Teljes éves táppénz / baleseti táppénz: ${year.trace.sicknessDays} táppénzes nap (${year.trace.absenceRows} forrássor), ${year.trace.recognisedDays} elismert szolgálati nap; 0 Ft beszámított kereset, 0 osztónap. ${year.trace.explicitZeroWage ? 'Közölt nulla munkabér.' : 'Nincs külön munkabérsor; a teljes táppénzes (vagy baleseti táppénzes) időszak alapján nem számolunk további keresetet.'}`;
        } else if (year.status === 'partial-insurance-baseline') {
            const t = year.trace;
            text = `Egyeztetett távollét: ${t.calendarDays} naptári nap, ${t.unpaidLeaveDays} fizetés nélküli nap, ${t.sicknessDays} táppénzes nap, ${t.recognisedDays} közölt elismert nap, ${year.row.days} osztónap; ${number.format(year.row.regular)} Ft változatlan kereset.`;
            if (t.relationships)
                text += ` ${t.relationships.length} egymást nem átfedő, külön egyeztetett munkaviszony; a kereseteket az éves adószámítás előtt összegezzük.`;
            if (t.paidPeriodMinimum !== undefined)
                text += ` ${t.minimumIsUpperBound ? 'A teljes időszak minimálbére (felső becslés)' : 'Kereseti időszakra számított minimálbér'}: ${Number.isInteger(t.paidPeriodMinimum) ? '' : 'kb. '}${number.format(t.paidPeriodMinimum)} Ft.`;
            if (year.row.bonus > 0) text += ` ${number.format(year.row.bonus)} Ft jutalom és részesedés.`;
            if (year.row.exempt > 0) text += ` ${number.format(year.row.exempt)} Ft adómentes kereset.`;
            if (t.countOnlyAbsenceDays !== undefined)
                text += ` ${t.countOnlyAbsenceDays} közölt távolléti nap, pontos dátumok nélkül${t.minimumIsUpperBound ? '; a munkabér a teljes időszak minimálbérét is eléri' : ''}.`;
            if (t.assumedUnidentifiedAbsenceDays !== undefined)
                text += ` Ebből ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét, feltételesen fizetés nélküli és nem elismert időszak.`;
            if (t.modernFloor)
                text +=
                    t.modernFloor.mode === 'pre-floor'
                        ? ' A 2020. szeptember előtti időszakra nincs alsóhatár-korrekció.'
                        : t.modernFloor.mode === 'single-month-no-uplift'
                          ? ` Az egyhavi alsó határ: ${number.format(t.modernFloor.floor)} Ft; a munkabér eléri.`
                          : t.modernFloor.mode === 'composed-no-uplift'
                            ? ' Az egyhavi alsó határokat jogviszonyonként ellenőriztük; egyikhez sem kell többletalapot feltételezni.'
                            : ' A havi alsó határ miatti többletalap hiánya feltételezett; éves összegből nem igazolható.';
            if (t.relationships && t.modernFloor)
                for (const r of t.relationships) {
                    const f = r.modernFloor;
                    if (!f) continue;
                    text += ` Kereseti sor (${r.wage.page}. oldal, ${r.wage.serial}. sorszám): ${f.mode === 'pre-floor' ? 'alsó határ előtti időszak' : f.mode === 'single-month-no-uplift' ? `egy hónap, ellenőrzött alsó határ ${number.format(f.floor)} Ft` : 'havi többletalap hiánya feltételezett'}.`;
                }
            if (t.transitionCeiling)
                text += ` Feltételes 1992–1993-as plafonellenőrzés: ${t.transitionCeiling.cappedPeriodMonths} teljes plafonos hónap, ${t.transitionCeiling.dailyPeriodDays} napi plafonos nap. ${t.transitionCeiling.allocationSafeCeiling === null ? 'A vizsgált időszak plafon nélküli.' : t.transitionCeiling.allocationBuckets ? 'A lehetséges keresetösszegeket plafonrészenként ellenőriztük; tényleges havi felosztás nem ismert.' : `Minden lehetséges plafonrészbe beleférő összeg határa: ${number.format(t.transitionCeiling.allocationSafeCeiling)} Ft.`}`;
            if (t.transitionCeiling?.allocationBuckets)
                for (const b of t.transitionCeiling.allocationBuckets)
                    text += ` ${b.period}: legfeljebb ${number.format(b.possibleGross)} Ft / ${number.format(b.ceiling)} Ft feltételezett határ.`;
            if (t.historicalCeiling !== undefined)
                text += ` Feltételes történeti plafon: ${number.format(t.historicalCeiling)} Ft (${t.ceilingDays ?? year.row.days} plafonnap × ${number.format(t.historicalCeiling / (t.ceilingDays ?? year.row.days))} Ft).`;
        } else if ('row' in year)
            text = `${number.format(year.row.regular)} Ft kereset, ${number.format(year.row.bonus)} Ft jutalom, ${number.format(year.row.exempt)} Ft adómentes, ${year.row.days} osztónap${year.status === 'reported-partial-year' ? ' (a PDF által lefedett évrész)' : ''}.`;
        else if (year.status === 'unavailable') {
            text = year.issues.map((code) => messages[code]).join(' ') || 'Nem támogatott éves adat.';
            if (year.absenceFailure === 'ambiguous-owner')
                text += ' Nem állapítható meg egyértelműen, melyik jogviszonyhoz tartozik a távollét.';
            if (year.absenceFailure === 'multiple-service-unresolved')
                text += ' Több munkaviszony arányos szolgálati idejének együttes számítása még nem igazolt.';
            if (year.absenceFailure === 'bonus-service-base-unresolved')
                text +=
                    ' A munkabér önmagában nem éri el a minimálbért; a jutalom figyelembevétele az arányos szolgálati időnél külön vizsgálatot igényel.';
            if (year.absenceFailure === 'above-daily-ceiling')
                text += ' A kereset meghaladja a feltételezett csökkentett plafont; az összeg felosztása nem igazolt.';
            if (year.absenceFailure === 'historical-low-pay')
                text += ' A történeti járulékalap és az arányos szolgálati idő nem igazolt.';
            if (year.absenceFailure === 'monthly-floor-unresolved')
                text += ' A járulékfizetési alsó határ alkalmazása a közölt adatokból nem állapítható meg.';
            if (year.absenceFailure === 'missing-date-for-minimum')
                text += ' A pontos távolléti napok hiányában az arányos szolgálati idő nem állapítható meg.';
            if (
                year.issues.includes('no-earnings-record') &&
                year.issues.includes('missing-earnings') &&
                !year.issues.includes('conditional-benefit')
            )
                text +=
                    ' Az elismert szolgálati idő önmagában nem igazolja a kereset összegét. A hiányzó kereseti adat nem nulla kereset; okirati igazolás és adategyeztetés lehetséges (Tny. 43. § (3)). A minimálbérrel történő pótlás nem automatikus, a Tny. 22. § (4)–(5) szerinti feltételektől függ.';
            if (
                year.year < 1997 &&
                (review.concurrentService?.overlapYears.includes(year.year) ||
                    year.issues.includes('overlapping-earnings') ||
                    year.issues.includes('overlapping-insurance') ||
                    year.issues.includes('insured-income-regime'))
            )
                text +=
                    ' 1997 előtt a főfoglalkozás és a mellékfoglalkozás beszámíthatósága külön szabálytól függ; a szükséges munkaidő, jogviszonybesorolás vagy történeti szabály nem minden esetben állapítható meg. Nem választunk a keresetek közül találgatással.';
        } else
            text =
                year.status === 'outside-document'
                    ? 'A dokumentum időszakán kívül; nincs beszámított további kereset.'
                    : 'Nincs forrássor; nincs beszámított további kereset.';
        if ((year.status === 'reported' || year.status === 'reported-partial-year') && year.profitShareGross)
            text += ` A jutalom összege tartalmazza a külön közölt ${number.format(year.profitShareGross)} Ft részesedést (feltételezett adóköteles, nem rendszeres kereset).`;
        if (year.status === 'concurrent-baseline')
            text +=
                ' Párhuzamos jogviszonyok arányos szolgálati ideje: nem számítottuk ki; feltételezésként az egyedi biztosítási napokat csökkentés nélkül használjuk.';
        if (year.monthlyContributionFloor) {
            const t = year.monthlyContributionFloor;
            text += ` Havi járulékalap (feltételezés): közölt munkabér ${number.format(t.reportedWage)} Ft, többletalap ${number.format(t.adjustment)} Ft, figyelembe vett alap ${number.format(t.pensionBase)} Ft.`;
            for (const m of t.months)
                text += ` ${m.month}: ${number.format(m.reportedWage)} / ${number.format(m.floor)} / ${number.format(m.pensionBase)} Ft (bér / alsó határ / alap).`;
        }
        if (year.contributionFloor) {
            const t = year.contributionFloor;
            text += ` Járulékfizetési alsó határ (feltételezés, ${t.month}): közölt munkabér ${number.format(t.reportedWage)} Ft, alsó határ ${number.format(t.floor)} Ft, figyelembe vett alap ${number.format(t.pensionBase)} Ft.`;
        }
        if (year.contributionFloorUnresolved)
            text += ' A havi járulékfizetési alsó határ nem ellenőrizhető; a korábbi egyszerűsített alapot megtartjuk.';
        if (year.ordinarySoleProprietorService)
            text +=
                ' Általános biztosított egyéni vállalkozói jogviszonyt feltételezve a Tny. 39. § (1) szerinti arányos csökkentés nem alkalmazandó; az elismert napok változatlanok.';
        if (year.ordinaryCompanyService)
            text +=
                ' Általános társas vállalkozói jogviszonyt feltételezve a Tny. 39. § (1) szerinti arányos csökkentés nem alkalmazandó; az elismert napok változatlanok.';
        if (year.mandateServiceUnresolved)
            text +=
                ' Megbízási arányos szolgálati idő: nem számítottuk ki, az elismert napokat csökkentés nélkül használjuk.';
        if (year.status === 'reported-base-baseline' && year.proportionalService)
            text += ' A közölt megbízási járulékalapból számított szolgálati idő (feltételezés).';
        if (year.sequentialService) {
            const t = year.sequentialService;
            text += ' Jogviszonyonkénti arányos szolgálati idő (feltételezés):';
            for (const p of t.periods)
                text += ` ${p.category === 'employee' ? 'Munkaviszony' : 'Megbízás'} (${p.start}–${p.end}): ${number.format(p.service.gross)} Ft / ${number.format(p.service.minimumWageTotal)} Ft minimálbér × ${p.service.insuredDays} nap, legfeljebb ${p.service.insuredDays} nap, felfelé kerekítve: ${p.service.amountDays} nap.`;
            text += ` Összesen ${t.amountDays} nap (−${t.insuredDays - t.amountDays} nap).`;
        } else if (year.status === 'sequential-wage-mandate-baseline')
            text += ' Arányos szolgálati idő: nem számítottuk ki, az elismert napokat csökkentés nélkül használjuk.';
        if (year.proportionalService) {
            const t = year.proportionalService,
                p = t.paidPeriod;
            text += ` Arányos szolgálati idő (feltételezés): ${number.format(t.gross)} Ft / ${Number.isInteger(t.minimumWageTotal) ? '' : 'kb. '}${number.format(t.minimumWageTotal)} Ft minimálbér × ${p?.days ?? t.insuredDays} nap, legfeljebb a kereseti napok száma, felfelé kerekítve: ${p?.amountDays ?? t.amountDays} nap.`;
            if (p)
                text += ` ${t.months} teljes kereseti hónap, ${p.partialMonthDays} tört havi kereseti nap; ${p.sicknessDays} táppénzes nap teljes értékkel beszámítva.`;
            text += ` Összesen ${t.amountDays} nap (−${t.insuredDays - t.amountDays} nap).`;
        }
        years.append(el('li', `${year.year}: ${text}`));
    }
    details.append(years);
    return details;
}
