import { number } from './review-dom.js';
import type { PooledMandateServiceTrace } from './mandate-composition.js';
import type { ReviewCode } from './annual-review.js';
import type { BaselineAssumption, BaselineBlocker } from './estimate-types.js';

export const crossOwnerWageExplanation =
    'A két szomszédos jogviszony határát átfedő munkabérsort teljes egészében ahhoz a jogviszonyhoz tartozónak feltételezzük, amelyhez nincs külön egyező munkabérsor. A másik jogviszony saját keresete önállóan eléri a minimálbért. Az összeget nem osztjuk fel, a közlési időszak átfedése nem ad további napokat. A jogviszonyhoz tartozás nem igazolt.';
export const partitionWageExplanation =
    'Az egymást követő, hiány és átfedés nélküli munkabérsorokat egy teljesen elismert jogviszony kereseti szakaszainak feltételezzük. Minden szakasz külön eléri a rá vonatkozó minimálbért; a napokat egyszer számoljuk. A sorok jogviszonyhoz tartozása és a kereseti napok feltételezettek.';
export const sameWindowWageExplanation =
    'Az azonos időszakra közölt külön munkabéreket egy jogviszonyhoz tartozó, összeadandó kifizetéseknek feltételezzük. A minimálbért az összegükhöz mérjük; a napokat egyszer számoljuk. Pontosan egyeztetett távollét esetén csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk, a távollét napjait nem állítjuk vissza. A sorok nem igazolják, hogy nem helyesbítések.';
export const distinctWageAbsenceExplanation =
    'A pontosan dátumozott, egyeztetett távolléti napokat az osztó- és (ha van) plafonnapokból kizárjuk; külön feltételezés nélkül a további munkabérsorok nem fedhetik ezeket a napokat. A közölt elismert szolgálati idő nem változik.';
export const absenceEnvelopeExplanation =
    'A távollétet átfedő további munkabérsorok összegeit külön, beszámítható kifizetésnek feltételezzük, amelyek közlési időszaka nem igazolja a kereset napjait. A távolléti napok továbbra is kimaradnak az osztó- és plafonnapokból; az összegeket nem osztjuk szét napokra.';
export const bonusServiceExplanation =
    'A közölt nyugdíjjárulék a munkabér és a jutalom együttes, 10%-os járulékával egyezik. Feltételezzük, hogy mindkét összeg járulékköteles; együttesen elérik az időszaki minimálbért az EKHO-alap nélkül. A tényleges járulékalap és a kifizetés időpontja nem igazolt.';
export const recognitionPreservationExplanation =
    'A közölt elismert szolgálati idő és a fizetés nélküli szabadság napjai eltérnek. Becslésként megtartjuk a közölt szolgálati időt, a távollétet az osztó- és plafonnapokból kizárjuk. A teljes időszak minimálbérét a rendes kereset önmagában eléri; az eltérés jogcíme nem igazolt.';
export const recognitionPreservationDisclosure = (days?: number) =>
    days ? ` ${days} nap eltérés. ${recognitionPreservationExplanation}` : '';
export function wageAbsenceDisclosure(t: {
    recognitionPreservedLeaveDays?: number;
    crossOwnerEnvelopes?: number;
    partitionGroups?: number;
    wageAbsences?: { leaveDays: number; sicknessDays: number; spanningPayments?: number };
}) {
    return (
        (t.crossOwnerEnvelopes ? ' ' + crossOwnerWageExplanation : '') +
        (t.partitionGroups ? ' ' + partitionWageExplanation : '') +
        (t.wageAbsences
            ? ` ${t.wageAbsences.leaveDays} nap ${t.recognitionPreservedLeaveDays ? 'kereset nélküli távollét' : 'nem elismert távollét'}, ${t.wageAbsences.sicknessDays} nap betegségi távollét. ${distinctWageAbsenceExplanation}` +
              (t.wageAbsences.spanningPayments
                  ? ` ${t.wageAbsences.spanningPayments} érintett munkabérsor. ${absenceEnvelopeExplanation}`
                  : '')
            : '')
    );
}
export function wageGroupDisclosure(t: {
    recognitionPreservedLeaveDays?: number;
    crossOwnerEnvelopes?: number;
    partitionGroups?: number;
    wageOverlapDays?: number;
    sameWindowGroups?: number;
    wageAbsences?: { leaveDays: number; sicknessDays: number; spanningPayments?: number };
    assumedUnidentifiedAbsenceDays?: number;
}) {
    return (
        (t.wageOverlapDays ? ' Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.' : '') +
        (t.sameWindowGroups
            ? ' ' +
              (t.recognitionPreservedLeaveDays
                  ? sameWindowWageExplanation.replace(
                        'csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk',
                        'az elismert teljes időszak minimálbérét is vizsgáljuk',
                    )
                  : sameWindowWageExplanation)
            : '') +
        wageAbsenceDisclosure(t) +
        recognitionPreservationDisclosure(t.recognitionPreservedLeaveDays) +
        (t.assumedUnidentifiedAbsenceDays
            ? ` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}`
            : '')
    );
}
export const pooledMandateExplanation =
    'A munkabért és a megbízási alapokat az arányos szolgálati idő számításához teljes, beszámítható járulékalapnak feltételezzük, és összeadjuk. Feltételezzük, hogy az arányosítás alkalmazható; a külön biztosítás és a korabeli kivételek nem igazoltak. Csak az összeghez számított szolgálati időt arányosítjuk; a jogosultsági, osztó- és plafonnapok változatlanok.';
export function pooledMandateDisclosure(t?: PooledMandateServiceTrace): string {
    if (!t) return '';
    const threshold =
        t.gross >= t.minimumWageTotal
            ? 'Az összeg eléri az éves minimálbért.'
            : 'Az összeg nem éri el az éves minimálbért.';
    return ` ${pooledMandateExplanation} ${threshold} ${number.format(t.gross)} Ft / ${number.format(t.minimumWageTotal)} Ft × ${t.insuredDays} nap, legfeljebb ${t.insuredDays} nap, felfelé kerekítve: ${t.amountDays} nap (−${t.insuredDays - t.amountDays} nap).`;
}

export const recognitionDeficitExplanation =
    'A dokumentált fizetés nélküli szabadságon felüli, nem elismert napokat kereset és járulékalap nélkülinek feltételezzük; az ok és a dátumok ismeretlenek. Az osztó- és plafonnapokat csökkentjük, az elismert szolgálati idő változatlan.';
export const recognitionDeficitDisclosure = (days?: number) =>
    days
        ? ` ${days} további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek. ${recognitionDeficitExplanation}`
        : '';
export const unidentifiedAbsenceExplanation =
    'A nem azonosított, összeg nélküli és pontosan dátumozott időszakot nem elismert, járulékalap nélküli távollétnek feltételezzük; a távollét jogcíme nem igazolt. Az osztó- és plafonnapokat csökkentjük, az elismert szolgálati idő változatlan.';

export const messages: Record<ReviewCode, string> = {
    'layout-issues': 'A dokumentum szerkezete nem ellenőrizhető teljesen.',
    'coverage-unconfirmed': 'A dokumentum teljes időszaka nem azonosítható.',
    'outside-document': 'A dokumentum nem fedi le ezt az évet.',
    'partial-document-year': 'A dokumentum az évnek csak egy részét fedi le.',
    'no-earnings-record': 'Nincs kereseti sor; ez nem igazolja a nulla keresetet.',
    'passive-sickness-review':
        'Passzív táppénz: külön elismert szolgálati idő lehet. Csak egyértelmű, egyeztetett történeti adatokkal készíthető elő.',
    'paid-sick-leave-unresolved':
        'Betegszabadság külön megjelölése: nem igazolt, hogy az összeget a munkabér már tartalmazza-e. Nem kezeljük táppénzként, és nem vonjuk le automatikusan a napokat.',
    'casual-employment-unresolved':
        'Alkalmi vagy egyszerűsített foglalkoztatás: a közölt összeg (munkadíj vagy ellátási alap), a kereseti napok és a levonások nem igazoltak. Nem számítjuk munkabérként és nem hagyjuk ki automatikusan.',
    'agricultural-cooperative-unresolved':
        'Szövetkezeti tagság: a jogviszony, a kereseti alap és az osztónapok szabályai ellenőrzendők. A 10 órás munkanapokat nem tekintjük automatikusan osztónapnak.',
    'agricultural-producer-unresolved':
        'Őstermelői jogviszony: a közölt nyugdíjjárulék-alap jelentése, a korabeli levonások és az osztónapok még ellenőrzendők. 2008-tól arányos szolgálati idő is szükséges lehet. Nem számítjuk munkabérként és nem hagyjuk ki automatikusan.',
    'kata-unresolved':
        'KATA megjelölés: a MÁK kalkulátora az ellátási alapot rendszeres bruttó jövedelemként kezeli. A közölt összeg és időszak ellátási alapként való értelmezése, az arányos szolgálati idő és a részletes levonások azonban még nem igazoltak. Nem számítjuk munkabérként és nem hagyjuk ki automatikusan.',
    'ekho-unresolved':
        'EKHO megjelölés: nem igazolt, hogy a közölt összeg az eredeti EKHO-alap vagy a nyugdíjhoz már átszámított alap. A levonások és a beszámítás nem állapíthatók meg automatikusan.',
    'unrecognised-category': 'A jogcím vagy a többsoros megnevezés kézi ellenőrzést igényel.',
    'conditional-benefit': 'Csak kedvezőbb számítás esetén figyelembe vehető ellátás lehet.',
    'conditional-overlap': 'Az ellátással átfedő kereset is külön vizsgálandó (Tny. 22. § (2) h) pont).',
    'sole-proprietor-regime-unresolved':
        '2013-tól az egyéni vállalkozói megjelölés önmagában nem különíti el az általános járulékalapot a kisadózói ellátási alaptól. A beszámítható kereset és az összeghez figyelembe vehető szolgálati idő nem készíthető elő automatikusan.',
    'self-employed':
        'Egyéni vállalkozói jövedelem: nem önmagában kedvezőbb számítási eset; a járulékalap és a korabeli levonások ellenőrzendők.',
    'insured-income-regime':
        'Felismert egyéb biztosítási jogviszony: a kereseti alap, a korabeli levonások és az osztónapok ellenőrzendők; nem önmagában kedvezőbb számítási eset.',
    'contribution-base': 'A járulékalapot képező összeg értelmezése szükséges.',
    'profit-share':
        'A részesedés csak 1988–1991. évi, azonos sorban közölt munkabér mellett vehető át automatikusan; más esetben besorolás és ellenőrzés szükséges.',
    'exempt-bonus':
        'Az adómentes jutalom csak 1988–1990. évi, azonos sorban közölt munkabér mellett vehető át automatikusan; más esetben ellenőrzés szükséges.',
    'exempt-after-1990': 'Az adómentes kereset történeti besorolása szükséges.',
    'missing-regular': 'A kereset mező üres, kézi ellenőrzés szükséges.',
    'missing-earnings': 'A biztosítási idő egy részéhez nem rendelhető igazolt kereset.',
    'absence-recognition-unresolved':
        'A bér nélküli időszak jogcíme, átfedése vagy a teljes elismert szolgálati idővel való összhangja nem tisztázott.',
    'unpaid-ambiguous': 'A bér nélküli időszak adatai nem egyértelműek.',
    'unpaid-unmatched': 'A bér nélküli időszak nem rendelhető egyetlen kereseti sorhoz.',
    'overlapping-earnings':
        'Azonos vagy rokon jogviszonytípushoz tartozó átfedő kereseti sorok: nem igazolt, hogy külön kifizetések, párhuzamos jogviszonyok vagy helyesbítések. Az összegeket nem adjuk össze és nem hagyjuk ki.',
    'identical-looking-earnings':
        'Azonosnak látszó kereseti sorok: az egyező dátumok és összegek nem bizonyítják a kettős adatszolgáltatást. Mindkét forrássor megmarad.',
    'contractual-coverage-unconfirmed':
        'A megbízási vagy egyéb munkavégzési jövedelemhez nem azonosítható teljes, azonos kategóriájú elismert biztosítási időszak. Ez önmagában nem igazolja a jövedelem kizárását; az automatikus beszámítás sem igazolható.',
    'partially-recognised-insurance':
        'A közölt elismert napok száma kisebb a naptári időszaknál. A hiányzó napok helye és oka külön igazolandó; az elismert napok nem automatikusan osztónapok.',
    'insurance-coverage': 'A kereseti napok biztosítási fedezete nem igazolható.',
    'cross-year-record': 'Évhatáron átnyúló sor, nem osztható fel automatikusan.',
    'after-start': 'A kereseti sor a nyugdíj kezdőnapján vagy utána is tart.',
    'early-ceiling': 'Az 1992–1993. évi felső határ külön ellenőrzendő.',
    'mixed-ceiling': 'A járulékplafon és a hozzá tartozó napok ellenőrzendők.',
    'invalid-aggregate': 'A javasolt éves összesítés nem érvényes.',
    'unconfirmed-service': 'A teljes szolgálati idő nem azonosítható.',
    'service-mismatch': 'A biztosítási sorok összege eltér a határozatban szereplő időtől.',
    'overlapping-insurance': 'Átfedő biztosítási időszakok.',
    'service-after-start': 'A határozat a nyugdíj kezdőnapjáig nem használható teljes egészében.',
};
export const specialCrossRelationshipExplanation =
    'A megbízási vagy EKHO-kifizetés közlési időszaka több egymást követő munkaviszonyra terjed ki. A teljes alapot egyetlen kifizetésként számítjuk be, a jogviszonyok között nem osztjuk fel; a közlés nem igazolja a kifizetés időpontját vagy a külön biztosítást, és nem növeli az osztó- vagy szolgálati napokat.';
export const specialAbsenceEnvelopeExplanation =
    'A megbízási vagy EKHO-kifizetés közlési időszaka átfedi a távollétet; az alapot beszámítjuk, de a távolléti napokra nem feltételezünk keresetet vagy külön biztosítást. A történeti plafonhoz csak a távolléten kívüli napokat vesszük figyelembe.';
export const monthlyFloorExplanation =
    'A külön havi munkabéreket teljes, alsóhatár-korrekció előtti járulékalapnak feltételezzük. A munkaviszonyra nem alkalmazunk alsóhatár-mentességet; a közölt havi időszakokat a járulékalap időszakának tekintjük. Az esetleges munkáltatói többletalapot havonta számítjuk, az összeghez figyelembe vehető szolgálati időt a teljes időszakra arányosítjuk, a Tny. 39. § szerinti kivételek hiányát feltételezve. A mentességek és a közölt mezők tartalma nem igazolt.';
export const mixedMonthlyFloorExplanation =
    monthlyFloorExplanation +
    ' Az alsóhatárral korrigált munkabér önmagában eléri a teljes biztosítási időszak minimálbérét; a külön kereseteket nem használjuk a szolgálati idő arányosításához.';
export const baselineAssumptions: Record<BaselineAssumption, string> = {
    'confirmed-monthly-contribution-floor': monthlyFloorExplanation,
    'confirmed-other-work-standard-mandate-regime':
        'A munkavégzésre irányuló egyéb jogviszony közölt alapját a megbízással azonos, szokásos biztosítotti járulékrendbe tartozónak feltételezzük. A közölt nyugdíjjárulék aránya ezt alátámaszthatja, de a jogviszony pontos típusát, biztosítását, a kifizetés idejét és a mentességek hiányát nem igazolja. A forrás besorolása változatlan; további osztó- vagy szolgálati napot nem számítunk.',
    'confirmed-special-payment-cross-relationship': specialCrossRelationshipExplanation,
    'confirmed-special-payment-absence-envelope': specialAbsenceEnvelopeExplanation,
    'confirmed-distinct-wage-absence-envelope': absenceEnvelopeExplanation,
    'confirmed-distinct-wage-cross-owner-envelope': crossOwnerWageExplanation,
    'confirmed-distinct-wage-partition-coverage': partitionWageExplanation,
    'confirmed-distinct-wage-same-window': sameWindowWageExplanation,
    'confirmed-distinct-wage-exact-absences': distinctWageAbsenceExplanation,
    'confirmed-mandate-pooled-service': pooledMandateExplanation,
    'confirmed-ordinary-bonus-full-service': bonusServiceExplanation,
    'confirmed-recognition-preserving-leave': recognitionPreservationExplanation,
    'confirmed-unexplained-recognition-deficit': recognitionDeficitExplanation,
    'confirmed-unidentified-non-earning-absence': unidentifiedAbsenceExplanation,
    'confirmed-mandate-pre1997-secondary-exclusion':
        '1997 előtt az átfedő megbízást nem számítjuk be, ha feltételezzük, hogy a munkaviszony a teljes törvényes munkaidős főfoglalkozás volt. A munkaidő és a besorolás nem igazolt.',
    'confirmed-mandate-pre1997-primary':
        '1997 előtt a külön, egymást nem átfedő jogviszonyok keresetét főfoglalkozásból származó, beszámítható keresetnek feltételezzük. Az elismert napokat nem arányosítjuk.',
    'confirmed-mandate-independent-service':
        'A külön elismert megbízási időszak napjait osztónapként vesszük figyelembe; 1997-től a közölt alap és az általános minimálbér alapján feltételesen arányosítjuk az összeghez figyelembe vehető szolgálati időt. Az elismert szolgálati idő nem nő.',
    'confirmed-mandate-2020-timing':
        'A megbízási sorok 2020. évi időszakát a július 1. előtti vagy utáni járulékszabályhoz rendeljük feltételesen; átmeneti vagy járványügyi kivételt nem alkalmazunk.',
    'confirmed-distinct-mandate-same-window':
        'Az azonos időszakra közölt, eltérő megbízási alapokat külön kifizetésnek feltételezzük, nem helyesbítésnek vagy ismételt közlésnek. Ez nem igazolja a jogviszonyt vagy a kifizetés dátumát; további napokat és plafonkeretet nem számítunk.',
    'confirmed-distinct-overlapping-mandate-payments':
        'Az átfedő megbízási időszakokra közölt alapokat külön kifizetésnek tekintjük, nem helyesbítésnek; a közölt időszak nem igazolja a kifizetés időpontját vagy a külön biztosítást. További osztó- vagy szolgálati napot nem számítunk.',
    'confirmed-mandate-reporting-window-ceiling':
        'A megbízási alap meghaladja a közölt időszak napjaiból képzett plafonösszeget. A teljes közölt alap beszámíthatóságát a közös éves plafonon belül külön feltételezzük; a tényleges jogviszonyi plafonelszámolás nem igazolt.',
    'confirmed-mandate-historical-ceiling':
        'A beszámított munkabér és megbízás történeti plafonját a járulékköteles kereseti napok alapján feltételezzük, nincs plafon miatti levágás.',
    'confirmed-mandate-historical-standard':
        'A beszámított kereset történeti szokásos levonását feltételezzük; a mentességek hiánya és a kifizetés ideje nem igazolt.',
    'confirmed-mandate-long-term-reported-base':
        '2026: a külön megjelölt tartós megbízás közölt alapja feltételezetten a teljes nyugdíjalap, az esetleges járulékfizetési alsó határ összegével együtt. A havi alapok és a kivételek nem igazoltak; az elismert kereseti napokat nem arányosítjuk (Tny. 39. §).',
    'confirmed-mandate-ordinary-floor':
        'A munkaviszony havi járulékalapjának alsó határ miatti emelését külön feltételezésként kizárjuk.',
    'confirmed-composed-mandate-scenario':
        'A beszámított megbízási alapot külön biztosított kifizetésnek feltételezzük, a levonást a szokásos szabály szerint számítjuk. A munkabér napjait egyszer számoljuk.',
    'confirmed-concurrent-efo-scenario':
        'EFO: beszámítjuk a közölt, napi törvényi alappal egyező EFO-alapot, külön kifizetéseket feltételezve. A már lefedett kereseti napokat egyszer számoljuk. Az EFO-ra is az egyszerűsített éves levonást alkalmazzuk; a külön nettósítás nem igazolt.',
    'confirmed-efo-historical-ceiling':
        'Az EFO ellátási alapját és külön napjait nem számítjuk a munkaviszony járulékplafonjába. A történeti nyugdíjszámítási alkalmazás feltételezett; a munkabér és jutalom együttes plafonját ellenőrizzük.',
    'confirmed-independent-efo-days':
        'A külön elismert, munkaviszonyon kívüli EFO-napokat osztónapként vesszük figyelembe; ennek pontos jogszabályi értelmezése még nem igazolt. Az elismert szolgálati időt nem növeljük és az EFO-napokra nem alkalmazunk minimálbér-arányos csökkentést.',
    'confirmed-overlapping-wage-scenario':
        'Az átfedő munkabérsorokat külön kifizetésnek feltételezzük, nem helyesbítésnek. A napokat egyszer számoljuk, a szolgálati idő változatlan. A szokásos levonások és a plafonos évek közös plafonelszámolása feltételezettek; az arányos szolgálati idő nem igazolt.',
    'confirmed-mixed-regime-overlap-paid':
        'Az egyidejű, külön kategóriájú elismert jogviszonyok mindegyikében keresetet feltételezünk; az átfedő napokat egyszer számoljuk. Az EFO önálló napjai nem növelik a történeti plafont. Az egyidejű, alacsony alapú rendes megbízások arányosítása nem igazolt.',
    'confirmed-mixed-regime-scenario':
        'Vegyes keresetek: külön beszámítható kifizetéseket feltételezünk, az EFO-ra egyszerűsített, az EKHO év szerinti átszámított alapjára feltételezett levonással; a megbízás biztosítása és levonása, valamint a havi járulékalap-emelés hiánya feltételezett. A külön elismert időszakok napjai feltételesen, átfedés esetén egyszer számítva vehetők figyelembe.',
    'confirmed-composed-ekho-scenario':
        'EKHO: külön, 15%-os EKHO alá tartozó eredeti alapnak feltételezzük a közölt összeget. A 2006–2007-es 50%-os nyugdíjalapon feltételezett 4%-os, 2008-tól a 61%-os nyugdíjalapon feltételezett 5,5%-os levonást, majd a munkabérrel közös adószámítást alkalmazzuk. A közölt járulék csak támpont; önmagában nem igazol további osztónapot vagy szolgálati időt.',
    'confirmed-ekho-historical-ceiling':
        'Az eredeti EKHO-alap 2006–2007-ben 50%-át, 2008–2012-ben 100%-át a munkabérrel és jutalommal együtt a történeti járulékplafonhoz mérjük. Feltételezzük a rendes fizetési év szabályait, az eredeti alap változatlanságát és a 15%-os EKHO teljes járulékrészét; a magánnyugdíjpénztári megoszlást és a tényleges plafonelszámolást nem állapítjuk meg.',
    'confirmed-ekho-overlap-paid':
        'Az egyidejű munkaviszony és EKHO-időszak minden átfedő napján mindkét jogviszonyban keresetet feltételezünk; az osztószám és az elismert szolgálati idő az átfedést egyszer veszi figyelembe.',
    'confirmed-ekho-independent-service':
        'A külön, teljesen elismert EKHO-jogviszony és az azonos időszakú kereseti sor összetartozását, az időszak minden napjára keresetet és teljes összegszámítási szolgálati időt feltételezünk. Az átszámított bruttót a megfelelő időszaki minimálbérhez mérjük; nem állapítunk meg új szolgálati időt.',
    'confirmed-ekho-ordinary-floor':
        'EKHO mellett a munkaviszony havi járulékalap-emelésének hiányát külön feltételezzük; a havi elszámolás nem igazolt.',
    'confirmed-mixed-1998-scenario':
        '1998: feltételes teszt. A közölt megbízási alapot külön biztosítási sor hiányában is beszámítható rendszeres keresetnek feltételezzük. A GYES összegét és napjait kihagyjuk az átlagból, a munkabér napjait egyszer számoljuk. A két keresetre együtt a munkabéres napok szerinti napi plafont és az egyszerűsített levonást alkalmazzuk. A tényleges járulékalap, plafonelszámolás és arányos szolgálati idő nem igazolt.',
    'confirmed-cooperative-scenario':
        '1994–1996: feltételes szövetkezeti teszt. Az egyező rendszeres keresetet és járulékalapot egyszer vesszük figyelembe, az elismert napokat kereseti napoknak tekintjük. A kifizetés éve, beszámíthatóság és a 11,5%-os levonás feltételezett; a jogviszony pontos típusa és a tényleges plafonelszámolás nem igazolt. A szolgálati idő változatlan.',
    'confirmed-sequential-1996-scenario':
        '1996: feltételes teszt. A külön JENYI és JEL kereseti sorokat főfoglalkozású, beszámítható keresetnek és járulékalapnak feltételezzük, az egyszerűsített éves 11,5%-os levonással; a részletes módban a JEL alapra feltételesen 10%-ot alkalmazunk. A két kereseti időszak külön plafonkeretet kap, csak a közölt kereseti időszakok napjai osztónapok. A közölt befizetett járulék nem számított levonás. A nem lefedett elismert szolgálati napokra nincs feltételezett nulla kereset; az összeg és az osztónapok hatósági kezelése nem igazolt.',
    'confirmed-missing-earnings-scenario':
        'Külön megerősített, hiányzó történeti kereseti adat: csak az ismert keresetekkel és azok osztónapjaival végzett feltételes teszt. Az elismert szolgálati idő megmarad. A hiányzó kereset nem nulla és nem jogszerűen kizárt jövedelem; az eredmény magasabb vagy alacsonyabb lehet. A hatósági kezelés nem igazolt.',
    'reported-history-only':
        'Csak a dokumentumban szereplő időszak adataival számolunk. Feltételezés: a dokumentum előtti és utáni, nem közölt időszakokban nincs további figyelembe veendő kereset vagy szolgálati idő. Nincs jövőbeli kereseti előrejelzés.',
    'blank-years-no-reported-earnings':
        'A dokumentum időszakába eső, forrássor nélküli évekre nem számolunk további keresetet. Ez feltételezés, nem igazolt nulla kereset.',
    'passive-sickness':
        '1999–2011. június: külön elismert passzív táppénz, átfedés és közölt járulékköteles összeg nélkül. A közölt szolgálati napokat megtartjuk; e napokra nincs kereset vagy osztónap. A külön munkabért változatlanul vesszük figyelembe.',
    'full-year-sickness':
        '2013–2019: teljes naptári évre igazolt munkaviszony és egyértelmű, hiánytalan táppénzes (vagy baleseti táppénzes) időszak, közölt járulékköteles összeg nélkül. Feltételezés: nincs további kereset. Az elismert szolgálati idő megmarad, a kereseti összeg és az osztónap nulla.',
    'confirmed-modern-ordinary-absence':
        '2020–2026: a közölt munkabért és jutalmat teljes beszámítható alapnak feltételezzük. A távolléti napokat az osztónapokból levonjuk; az elismert szolgálati időt nem csökkentjük újra. A 2020. szeptemberétől alkalmazandó havi járulékfizetési alsó határ miatti többletalap hiányát feltételezzük, ha a havi adatok nem állnak rendelkezésre. A havi elszámolás és a kivételek nem igazoltak.',
    'confirmed-transition-ordinary-absence':
        '1992–1993: a közölt munkabért és jutalmat beszámíthatónak, a távollétet járulékalap nélküli időnek feltételezzük. Az egyes plafonrészekhez tartozó lehetséges legnagyobb összeg belefér az adott határba; a tényleges havi kifizetések és a történeti kivételek nem igazoltak. A szolgálati idő változatlan.',
    'confirmed-capped-ordinary-absence':
        '1994–2012: egyeztetett, egymást nem átfedő munkaviszonyok. A közölt keresetet és jutalmat teljes beszámítható alapnak, a fizetés nélküli és táppénzes napokat járulékalap nélküli időnek feltételezzük. A fennmaradó napokból külön számítjuk a napi plafon éves összegét. A kereset nem haladja meg ezt a plafont; nincs feltételezett plafonfelosztás. A tényleges járulékalap, fizetési időpont és történeti kivételek nem igazoltak. Az elismert szolgálati idő változatlan.',
    'reconciled-unpaid-leave':
        '1988–1991 és 2013–2019: a külön megjelölt fizetés nélküli szabadság napjai pontosan egyeznek az elismert szolgálati idő hiányával (ha van ilyen távollét). A közölt munkabért változatlanul, beszámítható alapként kezeljük; az osztónapokból a fizetés nélküli szabadság és a külön igazolt táppénz (baleseti vagy gyermekápolási táppénz is) napjait vonjuk ki; a táppénz az elismert szolgálati időben megmarad. A fizetés nélküli napokat nem vonjuk le újra a határozatban elismert szolgálati időből. 1997 előtti időre nincs arányos szolgálatiidő-csökkentés. Ahol alkalmazandó, a minimálbér viszonyítási alapjából mindkét távollétet kizárjuk; az arányos csökkentés feltételezése csak a kereseti napokra vonatkozik.',
    'amount-service-equals-entitlement':
        'Feltételezés: az összeghez figyelembe vehető szolgálati idő megegyezik a jogosultsági szolgálati idővel; nem találtunk alkalmazható arányosítást (ez nem zárja ki annak szükségességét). A 2020. szeptemberétől érvényes járulékfizetési alsó határ hatása nem állapítható meg minden esetben a közölt munkabérből.',
    'assumed-proportional-service':
        'Mindkét számításban feltételezett arányos szolgálati időt használunk az éves részletekben jelölt, egyező munkaviszonyoknál (1997–2019, 2020. január–augusztus és a külön jelölt havi esetek, 2021–2026); a tört hónapokban napi 1/30 minimálbérrel, az egyértelmű táppénzes napokat (baleseti táppénz: 2013–2019) teljes értékkel számítjuk. A munkaviszonyoknál a közölt munkabért járulékalapnak tekintjük, és feltételezzük, hogy az arányosítás alóli teljes munkaidős vagy más kivétel nem alkalmazható. A munkaidő nem ismert. A járulékfizetési alsó határt a külön jelölt, egyetlen teljes havi vagy külön havi sorokkal lefedett esetekben számítjuk ki. A 2020. szeptemberét érintő vagy későbbi 2020-as időszakokban egyébként nem alkalmazunk arányosítást. A külön jelölt megbízási eseteket önálló feltételezés alapján, illetve a beszámíthatónak feltételezett munkabérrel összevont alapon arányosítjuk. A többi időszakban nem alkalmazunk arányos csökkentést; ez is feltételezés. A jogosultsági napok és az osztónapok változatlanok.',
    'assumed-mandate-service':
        '1997–2026: egyetlen egyező, teljesen elismert megbízási időszak esetén a közölt járulékalapot a teljes időszaki minimálbérhez viszonyítjuk. Feltételezzük, hogy az alap teljes és beszámítható, az általános minimálbér alkalmazható, nincs különleges szabály vagy kereset nélküli nap. A biztosítást nem bíráljuk el újra. A 2010. és 2020. évi járuléklevonás átmeneti szabálya ettől független. A munkaviszony és a 2026-tól külön bejelentett tartós megbízás járulékfizetési alsó határát nem alkalmazzuk a szokásos megbízásra. A 2026. évi megbízási címkét szokásos (nem tartós) jogviszonynak feltételezzük; a külön tartós kategóriát nem számítjuk automatikusan. A jogosultsági napok, az osztónapok és a kereset változatlanok.',
    'ordinary-sole-proprietor-service':
        '1997–2012: a jelölt, egyező egyéni vállalkozói időszakokra a Tny. 39. § (1) bekezdése szerinti arányos csökkentés nem vonatkozik, ha valóban általános biztosított egyéni vállalkozói jogviszonyról van szó. Az elismert napokat változatlanul használjuk; a járulékalap, az adózási mód és a járulékfizetés helyességét nem igazoljuk.',
    'ordinary-company-service':
        '2013–2019: a jelölt, egyező társas vállalkozói időszakokra a Tny. 39. § (1) bekezdése szerinti arányos csökkentés nem vonatkozik, ha a jogviszony valóban általános biztosított társas vállalkozói jogviszony, nem például kisadózói jogviszony. A közölt elismert napokat változatlanul használjuk. A besorolás feltételezés; a járulékfizetést és a különleges adózást nem ellenőrizzük újra.',
    'unresolved-mandate-service':
        'A többi jelölt megbízási év arányos szolgálati ideje nem tisztázott; a korábbi becslésben elismert napokat csökkentés nélkül használjuk. Ez feltételezés, nem igazolt teljes összeghez számított szolgálati idő.',
    'assumed-contribution-floor':
        '2020. szeptemberétől a külön jelölt, egyetlen teljes hónapot lefedő egyező munkaviszony és kereset esetén feltételezzük, hogy a közölt munkabér a teljes havi, alsó határ előtti járulékalap, és a Tbj. 27. § szerinti kivétel nem alkalmazható. Mindkét számításban legalább a minimálbér 30%-át használjuk kereseti alapként, az általános képzett levonással. Feltételezzük, hogy az így megállapított alap az arányos szolgálati időhöz is alkalmazható. Ez nem igazolja a tényleges járulékalapot vagy a mentesség hiányát.',
    'unresolved-contribution-floor':
        'A jelölt további 2020. szeptemberi vagy későbbi munkabérsorokból a havi járulékalap és az esetleges mentesség nem állapítható meg. Az eredeti egyszerűsített keresetet és a korábbi szolgálatiidő-feltételezést megtartjuk; nem osztjuk fel az éves keresetet hónapokra.',
    'unresolved-concurrent-proportional-service':
        'Párhuzamos jogviszonyok esetén az összeghez figyelembe vehető arányos szolgálati idő számítási módja még nem tisztázott. A jelölt években az egyedi, elismert biztosítási napokat csökkentés nélkül vesszük figyelembe mindkét módszerben. Ez feltételezés, nem igazolt teljes összeghez számított szolgálati idő. Más évek támogatott arányosítását ettől függetlenül alkalmazzuk.',
    'historical-profit-share':
        '1988–1991: feltételezzük, hogy a munkabér mellett külön közölt járulékköteles részesedés az adott év adóköteles, nem rendszeres jövedelme; a jutalomhoz adjuk. Nem növeljük az osztónapokat. A forrásmező történeti értelmezése még ellenőrzendő.',
    'standard-ordinary-netting':
        'A támogatott normál munkabéreknél az általános éves járulék- és képzettadó-szabályokat alkalmazzuk. Az üres opcionális jutalom- és adómentes mezőket nem közölt összegként kezeljük, nulla további összeggel.',
    'standard-reported-base':
        '2021-től az egyértelmű, járulékalapot közlő társas vállalkozói és biztosított megbízási éveknél a közölt alapot használjuk, az általános 18,5%-os járulékkal és képzett adóval. Feltételezzük, hogy nincs különleges adózási vagy járulékszabály, illetve szünetelés. A jogviszony megnevezése önmagában ezt nem igazolja.',
    'confirmed-1993-jenyi-sickness':
        '1993: a JENYI keresetet és jutalmat főfoglalkozású munkabérnek, a külön közölt táppénzes napokat kereset nélküli napoknak feltételezzük. A táppénzes napokat az osztó- és plafonnapokból kivonjuk, az elismert szolgálati idő változatlan. A tényleges havi plafonelszámolás nem igazolt.',
    'jenyi-salary':
        '1992. március–1996: a JENYI adatszolgáltatási lap, nem önálló jogviszony. Ha a kereseti sorok és a teljesen elismert munkaviszony időszakai átfedés nélkül egyeznek, feltételezzük, hogy a közölt kereset és jutalom beszámítható főfoglalkozású munkabér. A kereseti napokat plafonnapnak is tekintjük (1992–1993-ban a havi/napi határral), és az általános éves munkavállalói kulcsot alkalmazzuk. Az 1992. január–februári külön munkabér nem plafonozott. Ez nem igazolja a tényleges munkaidőt vagy járulékfizetést.',
    'primary-jel-base':
        '1989. július–1996: az egyértelmű főfoglalkozású társas vállalkozói (JEL) sor közölt alapját használjuk, ha a biztosítási időszakok megfelelnek a kereseti soroknak, nincs párhuzamos jogviszony és az alap belefér az összesített plafonba. Feltételezzük, hogy az alap beszámítható adóköteles jövedelem, a kereseti napok egyben plafonnapok és nincs különleges szabály. Az adott évi egyszerűsített levonást alkalmazzuk, nem a jogviszony szerinti történeti kulcsot. 1989–1991-ben évente egy biztosítási időszakkal és csak teljes kereseti hónapokkal, havi 20 000 Ft-os összesített határral számolunk. 1992-ben a január–februári társas vállalkozói alap is korlátozott, a két időszak összegeit külön ellenőrizzük.',
    'historical-sole-proprietor-base':
        '1992. március–2012: kizárólag egyéni vállalkozói, egyező biztosítási és kereseti időszakok esetén a közölt alapot használjuk. Feltételezzük, hogy az nyugdíjba beszámítható adóköteles alap; az adózási mód (például EVA vagy átalányadózás), a tényleges járulékfizetés nem állapítható meg ebből. 1997 előtt csak egy biztosítási időszakot fogadunk el, feltételezett főfoglalkozással: 1992 márciusától havi 48 000 Ft, 1993–1996-ban havi 75 000 Ft összesített határral, 1994–1996-ban az egyetlen pontosan egyező tört havi kereseti sornál napi 2 500 Ft-os kiegészítéssel, legfeljebb évi 900 000 Ft-tal, a megfelelő általános plafon ellenőrzésével is. A KATA előtti időszakra korlátozzuk ezt a becslést, részletes levonást nem alkalmazunk.',
    'capped-reported-base':
        '1997–2012: a közölt egyéni és társas vállalkozói, valamint biztosított megbízási járulékalapot változatlanul vesszük figyelembe, ha az összesített napi nyugdíjjárulék-plafonba belefér. Feltételezzük, hogy a közölt alap beszámítható rendszeres adóköteles jövedelem, a keresettel ellátott napok egyben plafonnapok, és nincs különleges szabály. Az adott év egyszerűsített járulékkulcsát alkalmazzuk; a közölt alap tényleges plafonozása és a jogviszony szerinti levonás nem igazolt.',
    'historical-reported-base':
        '2013–2019: a közölt járulékalapot az egyszerűsített éves módszer 18,5%-os levonásával vesszük figyelembe. A biztosított megbízási jogviszony általános történeti kulcsa 17% is lehet; a részletes tesztszámítás ezt feltételezésként alkalmazhatja. Feltételezzük, hogy a közölt alap beszámítható és nincs különleges adózási, járulék- vagy szünetelési szabály.',
    'transition-reported-base':
        '2020: a közölt járulékalapot az egyszerűsített éves 18,5%-os levonással vesszük figyelembe. A július 1. előtti külön közölt megbízási alapra a részletes mód feltételezheti a 17%-os kulcsot. A július 1-jén átnyúló megbízási alapot nem osztjuk fel. A forrássor időszaka nem igazolt fizetési időpont; különleges átmeneti, járványügyi vagy egyéb járulék- és adószabályt nem feltételezünk.',
    'confirmed-taxable-unemployment-efo-research':
        'Kutatási feltételezés: az adóköteles munkanélküli ellátás közölt alapját kizárjuk, az EFO-alapot megtartjuk, az ellátás alatti EFO-napokat egyszer számítjuk az osztóba. A bérsorok külön kifizetését, a táppénzes napok kizárását, a teljes összegszámítási szolgálati időt és az EFO egyszerűsített nettósítását feltételezzük. A kedvezőbb ellátásszámítás és az osztónapok jogi kezelése nem igazolt.',
    'confirmed-historical-unemployment-continuity':
        'A JENYI keresetet feltételesen főfoglalkozású munkabérként kezeljük, a történeti napi plafon ellenőrzésével. Az érintett év és a következő év azonos biztosítási sora, a hat hónapnál hosszabb nyilvántartott időszak és a következő év egyértelmű ellátási megnevezése alapján feltételezzük az ellátás folytonosságát; ez nem bizonyítja a korábbi ellátás jogcímét. Az ellátás összegét és napjait kizárjuk az átlagból, az elismert szolgálati idő megmarad. A kedvezőbb ellátásszámítás nem igazolt.',
    'confirmed-historical-unemployment-exclusion':
        'A külön, egymást nem átfedő munkabér és jutalom teljes beszámítható keresetnek minősül a feltételezett időszaki napi plafon ellenőrzése mellett. Az egyértelműen megjelölt munkanélküli járadék vagy járadék/keresetpótló juttatás közölt alapját és napjait kihagyjuk az átlagból, az elismert szolgálati idő megmarad. A közölt járulék ellenőrző adat; a tényleges történeti elszámolás és a kedvezőbb ellátásszámítás nem igazolt.',
    'historical-benefit-only-exclusion':
        '1990–1992: egyértelmű munkanélküli járadék vagy külön megjelölt munkanélküli ellátás (pontos típusa nem ismert); 1997–2000: egyértelmű GYES/GYED. Csak teljesen elismert, ellátással magyarázható napok, más közölt kereset nélkül. A hiányzó ellátási összeg nem igazolt nulla; az egyszerűsített átlagból az ellátást és napjait kihagyjuk, az elismert szolgálati idő megmarad. A kedvezőbb történeti számítás még nem érhető el.',
    'historical-gyes-exclusion':
        '1998–2000: egyértelműen azonosított GYES és külön, egyező, nem átfedő munkabér esetén az egyszerűsített átlagban csak a közölt, összesített napi plafon alatti vagy azzal egyező munkabér és napjai szerepelnek. Az elismert szolgálati idő megmarad. A történeti GYES beszámításával végzett kedvezőbb számítás még nem érhető el.',
    'mixed-benefit':
        '2021–2025: egymást nem átfedő munkabér és egy támogatott ellátás (GYED csak 2024-ig). Az egyszerűsített átlagban csak a munkabér és napjai szerepelnek. A részletes változatban a közölt ellátási alapot bruttó összegnek tekintjük, az adott évben fizetettnek feltételezzük, 10% nyugdíjjárulékkal és jogcím szerinti képzett adóval. A teljes éves képzett adót újraszámítjuk; a szolgálati idő nem változik.',
    'isolated-benefit':
        '2021–2025: más kereset nélküli, egyértelműen jelölt teljes éves GYES/GYET, 2021–2024 GYED vagy legfeljebb 90 napos álláskeresési járadék esetén az ellátást és napjait az egyszerűsített átlagban nem vesszük figyelembe (MÁK útmutatók). Az elismert szolgálati idő megmarad. A részletes számítás feltételezi, hogy a közölt alap az ellátás bruttó összege, a folyósítás és az adóév megegyezik, az általános 10%-os nyugdíjjárulék és a jogcím szerinti képzett adó alkalmazható.',
    'sequential-wage-mandate':
        '1997–2009 és 2011–2012: teljesen egyező, egymást nem átfedő munkaviszony és biztosított megbízás esetén a külön közölt összegeket változatlanul összeadjuk, ha beleférnek az összesített plafonba. Feltételezzük, hogy a kereseti napok plafonnapok is, és nincs különleges szabály.',
    'assumed-sequential-service':
        '1999–2009 és 2011–2012: egy-egy pontosan egyező, egymást nem átfedő munkaviszony és biztosított megbízás esetén külön számítjuk az arányos szolgálati időt. A közölt munkabért és megbízási alapot teljes nyugdíjjárulék-alapnak tekintjük, az általános minimálbért alkalmazzuk; feltételezzük, hogy a teljes munkaidős vagy más kivétel nem alkalmazható. A jogviszonyonkénti számítás és kerekítés még független ellenőrzést igényel.',
    'unresolved-sequential-service':
        'A többi egymást követő munkaviszony és megbízás esetén az arányos szolgálati idő nem számítható a támogatott feltételekkel; az elismert napokat csökkentés nélkül használjuk.',
    'concurrent-capped':
        '1997–2012: csak teljesen keresettel ellátott, egyértelmű párhuzamos időszakokat használunk. Feltételezzük, hogy az egyedi biztosítási napok plafonnapok is. A munkabér és a közölt járulékalap összege nem haladhatja meg az egyetlen közös plafont; az összegeket nem módosítjuk. A történeti eltérő járulékalapokat és mentességeket nem állapítjuk meg.',
    'concurrent-ordinary':
        '1997–2019 és 2021–2026: az egyértelmű párhuzamos jogviszonyok rendszeres keresetét és közölt járulékalapját összeadjuk, az általános járulékkulcs feltételezésével. Egy nap csak egyszer számít szolgálati időnek; osztónapként csak az összes fennálló jogviszonyban keresettel ellátott napokat vesszük figyelembe. A közölt alap beszámíthatósága és a különleges szabályok hiánya feltételezés.',
    'daily-aggregate-ceilings':
        '1994–2012: a plafon feletti, kizárólag rendszeres munkabérnél a keresettel ellátott naptári napok és a napi határ szorzatát alkalmazzuk. Ez egyszerűsített éves összesítés, nem a tényleges járulékalap igazolása.',
    'early-aggregate-ceilings':
        '1992–1993: az egyszerűsített számítás a teljes, keresettel ellátott hónapok és az alkalmazható napi határ alapján összesített járulékplafonnal számol. A történeti havi kifizetések pontos eloszlását nem rekonstruáljuk.',
    'ordinary-domestic-no-delay':
        'Feltételezés: szokásos belföldi öregségi nyugdíj, a jogosultság fennáll, nincs későbbi nyugdíjba vonulás miatti növelés vagy egyéb különleges szabály.',
};
export const baselineBlockers: Record<BaselineBlocker, string> = {
    'invalid-review': 'A számítás időszaka vagy az éves adatsorok nem érvényesek.',
    'service-unavailable':
        'A szolgálati idő vagy a dokumentum szerkezete nem felel meg a jelenlegi automatikus számítás feltételeinek.',
    'unresolved-years':
        'A PDF egyes évei nem készíthetők elő a jelenleg támogatott szabályokkal. Ezeket nem hagyjuk ki a számításból.',
    'insufficient-coverage': 'Nincs elegendő kereseti nap; a szükséges keresetpótlás nem készíthető elő automatikusan.',
    'engine-rejected': 'Az előkészített adatokkal a jelenlegi számítási motor nem tud érvényes eredményt adni.',
};
