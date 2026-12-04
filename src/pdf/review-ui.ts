import {cooperativeConditionalProjection} from './cooperative-conditional-projection.js';
import {annualProposalInventory,type AnnualProposalInventory} from './preparation-proposals.js';
import type {PooledMandateServiceTrace} from './mandate-composition.js';
import {unidentifiedAbsenceRule} from './ordinary-absence.js';
import {confirmPreparationAssumption,type AssumptionConfirmation,type AssumptionScope,type PreparationAcceptance} from './preparation-contracts.js';
import {forecastEmploymentWindow,recentEmploymentWindow,type RecentEmploymentPeriod} from './recent-employment.js';
import {benefitLabels} from './registry-layout.js';
import {divisorDraft,planDivisorDraft} from './divisor-draft.js';
import {ordinaryBaseDraft,planOrdinaryDraft,jenyiSalaryDraft,planJenyiSalaryDraft} from './ordinary-draft.js';
import { installSourceDialog } from './source-dialog.js';
import { readPdfReview } from './browser-reader.js';
import {baselineAuditRows, combinedCooperativeCareerScopes, followingYearOtherWorkCareerScopes, followingYearOtherWorkCareerReferences, estimatePdfComparison, estimateSupplementedPdf, forecastPdf2027Sensitivity, type BaselineAssumption, type BaselineBlocker, type PdfResultQualifications, type ResultQualification} from './simplified-estimate.js';
import type { RegistryReview, ReviewCode } from './annual-review.js';
import { FormError, validStart, type FormFields, type RowFields } from '../form-data.js';
import { hasEnteredValues, PrefillSession, type YearStatus } from './prefill.js';
const crossOwnerWageExplanation='A két szomszédos jogviszony határát átfedő munkabérsort teljes egészében ahhoz a jogviszonyhoz tartozónak feltételezzük, amelyhez nincs külön egyező munkabérsor. A másik jogviszony saját keresete önállóan eléri a minimálbért. Az összeget nem osztjuk fel, a közlési időszak átfedése nem ad további napokat. A jogviszonyhoz tartozás nem igazolt.';
const partitionWageExplanation='Az egymást követő, hiány és átfedés nélküli munkabérsorokat egy teljesen elismert jogviszony kereseti szakaszainak feltételezzük. Minden szakasz külön eléri a rá vonatkozó minimálbért; a napokat egyszer számoljuk. A sorok jogviszonyhoz tartozása és a kereseti napok feltételezettek.';
const sameWindowWageExplanation='Az azonos időszakra közölt külön munkabéreket egy jogviszonyhoz tartozó, összeadandó kifizetéseknek feltételezzük. A minimálbért az összegükhöz mérjük; a napokat egyszer számoljuk. Pontosan egyeztetett távollét esetén csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk, a távollét napjait nem állítjuk vissza. A sorok nem igazolják, hogy nem helyesbítések.';
const distinctWageAbsenceExplanation='A pontosan dátumozott, egyeztetett távolléti napokat az osztó- és (ha van) plafonnapokból kizárjuk; külön feltételezés nélkül a további munkabérsorok nem fedhetik ezeket a napokat. A közölt elismert szolgálati idő nem változik.';
const absenceEnvelopeExplanation='A távollétet átfedő további munkabérsorok összegeit külön, beszámítható kifizetésnek feltételezzük, amelyek közlési időszaka nem igazolja a kereset napjait. A távolléti napok továbbra is kimaradnak az osztó- és plafonnapokból; az összegeket nem osztjuk szét napokra.';
const bonusServiceExplanation='A közölt nyugdíjjárulék a munkabér és a jutalom együttes, 10%-os járulékával egyezik. Feltételezzük, hogy mindkét összeg járulékköteles; együttesen elérik az időszaki minimálbért az EKHO-alap nélkül. A tényleges járulékalap és a kifizetés időpontja nem igazolt.';
const recognitionPreservationExplanation='A közölt elismert szolgálati idő és a fizetés nélküli szabadság napjai eltérnek. Becslésként megtartjuk a közölt szolgálati időt, a távollétet az osztó- és plafonnapokból kizárjuk. A teljes időszak minimálbérét a rendes kereset önmagában eléri; az eltérés jogcíme nem igazolt.';
const recognitionPreservationDisclosure=(days?:number)=>days?` ${days} nap eltérés. ${recognitionPreservationExplanation}`:'';
function wageAbsenceDisclosure(t:{recognitionPreservedLeaveDays?:number;crossOwnerEnvelopes?:number;partitionGroups?:number;wageAbsences?:{leaveDays:number;sicknessDays:number;spanningPayments?:number}}) {
  return (t.crossOwnerEnvelopes?' '+crossOwnerWageExplanation:'')+(t.partitionGroups?' '+partitionWageExplanation:'')+(t.wageAbsences?` ${t.wageAbsences.leaveDays} nap ${t.recognitionPreservedLeaveDays?'kereset nélküli távollét':'nem elismert távollét'}, ${t.wageAbsences.sicknessDays} nap betegségi távollét. ${distinctWageAbsenceExplanation}`+(t.wageAbsences.spanningPayments?` ${t.wageAbsences.spanningPayments} érintett munkabérsor. ${absenceEnvelopeExplanation}`:''):'');
}
function wageGroupDisclosure(t:{recognitionPreservedLeaveDays?:number;crossOwnerEnvelopes?:number;partitionGroups?:number;wageOverlapDays?:number;sameWindowGroups?:number;wageAbsences?:{leaveDays:number;sicknessDays:number;spanningPayments?:number};assumedUnidentifiedAbsenceDays?:number}) {
  return (t.wageOverlapDays?' Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.':'')+(t.sameWindowGroups?' '+(t.recognitionPreservedLeaveDays?sameWindowWageExplanation.replace('csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk','az elismert teljes időszak minimálbérét is vizsgáljuk'):sameWindowWageExplanation):'')+wageAbsenceDisclosure(t)+recognitionPreservationDisclosure(t.recognitionPreservedLeaveDays)+(t.assumedUnidentifiedAbsenceDays?` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}`:'');
}
const pooledMandateExplanation='A munkabért és a megbízási alapokat az arányos szolgálati idő számításához teljes, beszámítható járulékalapnak feltételezzük, és összeadjuk. Feltételezzük, hogy az arányosítás alkalmazható; a külön biztosítás és a korabeli kivételek nem igazoltak. Csak az összeghez számított szolgálati időt arányosítjuk; a jogosultsági, osztó- és plafonnapok változatlanok.';
function pooledMandateDisclosure(t?:PooledMandateServiceTrace):string {
  if(!t)return '';
  const threshold=t.gross>=t.minimumWageTotal?'Az összeg eléri az éves minimálbért.':'Az összeg nem éri el az éves minimálbért.';
  return ` ${pooledMandateExplanation} ${threshold} ${number.format(t.gross)} Ft / ${number.format(t.minimumWageTotal)} Ft × ${t.insuredDays} nap, legfeljebb ${t.insuredDays} nap, felfelé kerekítve: ${t.amountDays} nap (−${t.insuredDays-t.amountDays} nap).`;
}

const recognitionDeficitExplanation='A dokumentált fizetés nélküli szabadságon felüli, nem elismert napokat kereset és járulékalap nélkülinek feltételezzük; az ok és a dátumok ismeretlenek. Az osztó- és plafonnapokat csökkentjük, az elismert szolgálati idő változatlan.';
const recognitionDeficitDisclosure=(days?:number)=>days?` ${days} további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek. ${recognitionDeficitExplanation}`:'';
const unidentifiedAbsenceExplanation='A nem azonosított, összeg nélküli és pontosan dátumozott időszakot nem elismert, járulékalap nélküli távollétnek feltételezzük; a távollét jogcíme nem igazolt. Az osztó- és plafonnapokat csökkentjük, az elismert szolgálati idő változatlan.';

const messages:Record<ReviewCode,string>={
  'layout-issues':'A dokumentum szerkezete nem ellenőrizhető teljesen.',
  'coverage-unconfirmed':'A dokumentum teljes időszaka nem azonosítható.',
  'outside-document':'A dokumentum nem fedi le ezt az évet.',
  'partial-document-year':'A dokumentum az évnek csak egy részét fedi le.',
  'no-earnings-record':'Nincs kereseti sor; ez nem igazolja a nulla keresetet.',
  'passive-sickness-review':'Passzív táppénz: külön elismert szolgálati idő lehet. Csak egyértelmű, egyeztetett történeti adatokkal készíthető elő.',
  'paid-sick-leave-unresolved':'Betegszabadság külön megjelölése: nem igazolt, hogy az összeget a munkabér már tartalmazza-e. Nem kezeljük táppénzként, és nem vonjuk le automatikusan a napokat.',
  'casual-employment-unresolved':'Alkalmi vagy egyszerűsített foglalkoztatás: a közölt összeg (munkadíj vagy ellátási alap), a kereseti napok és a levonások nem igazoltak. Nem számítjuk munkabérként és nem hagyjuk ki automatikusan.',
  'agricultural-cooperative-unresolved':'Szövetkezeti tagság: a jogviszony, a kereseti alap és az osztónapok szabályai ellenőrzendők. A 10 órás munkanapokat nem tekintjük automatikusan osztónapnak.',
  'agricultural-producer-unresolved':'Őstermelői jogviszony: a közölt nyugdíjjárulék-alap jelentése, a korabeli levonások és az osztónapok még ellenőrzendők. 2008-tól arányos szolgálati idő is szükséges lehet. Nem számítjuk munkabérként és nem hagyjuk ki automatikusan.',
  'kata-unresolved':'KATA megjelölés: a MÁK kalkulátora az ellátási alapot rendszeres bruttó jövedelemként kezeli. A közölt összeg és időszak ellátási alapként való értelmezése, az arányos szolgálati idő és a részletes levonások azonban még nem igazoltak. Nem számítjuk munkabérként és nem hagyjuk ki automatikusan.',
  'ekho-unresolved':'EKHO megjelölés: nem igazolt, hogy a közölt összeg az eredeti EKHO-alap vagy a nyugdíjhoz már átszámított alap. A levonások és a beszámítás nem állapíthatók meg automatikusan.',
  'unrecognised-category':'A jogcím vagy a többsoros megnevezés kézi ellenőrzést igényel.',
  'conditional-benefit':'Csak kedvezőbb számítás esetén figyelembe vehető ellátás lehet.',
  'conditional-overlap':'Az ellátással átfedő kereset is külön vizsgálandó (Tny. 22. § (2) h) pont).',
  'sole-proprietor-regime-unresolved':'2013-tól az egyéni vállalkozói megjelölés önmagában nem különíti el az általános járulékalapot a kisadózói ellátási alaptól. A beszámítható kereset és az összeghez figyelembe vehető szolgálati idő nem készíthető elő automatikusan.',
  'self-employed':'Egyéni vállalkozói jövedelem: nem önmagában kedvezőbb számítási eset; a járulékalap és a korabeli levonások ellenőrzendők.',
  'insured-income-regime':'Felismert egyéb biztosítási jogviszony: a kereseti alap, a korabeli levonások és az osztónapok ellenőrzendők; nem önmagában kedvezőbb számítási eset.',
  'contribution-base':'A járulékalapot képező összeg értelmezése szükséges.',
  'profit-share':'A részesedés csak 1988–1991. évi, azonos sorban közölt munkabér mellett vehető át automatikusan; más esetben besorolás és ellenőrzés szükséges.',
  'exempt-bonus':'Az adómentes jutalom csak 1988–1990. évi, azonos sorban közölt munkabér mellett vehető át automatikusan; más esetben ellenőrzés szükséges.',
  'exempt-after-1990':'Az adómentes kereset történeti besorolása szükséges.',
  'missing-regular':'A kereset mező üres, kézi ellenőrzés szükséges.',
  'missing-earnings':'A biztosítási idő egy részéhez nem rendelhető igazolt kereset.',
  'absence-recognition-unresolved':'A bér nélküli időszak jogcíme, átfedése vagy a teljes elismert szolgálati idővel való összhangja nem tisztázott.',
  'unpaid-ambiguous':'A bér nélküli időszak adatai nem egyértelműek.',
  'unpaid-unmatched':'A bér nélküli időszak nem rendelhető egyetlen kereseti sorhoz.',
  'overlapping-earnings':'Azonos vagy rokon jogviszonytípushoz tartozó átfedő kereseti sorok: nem igazolt, hogy külön kifizetések, párhuzamos jogviszonyok vagy helyesbítések. Az összegeket nem adjuk össze és nem hagyjuk ki.',
  'identical-looking-earnings':'Azonosnak látszó kereseti sorok: az egyező dátumok és összegek nem bizonyítják a kettős adatszolgáltatást. Mindkét forrássor megmarad.',
  'contractual-coverage-unconfirmed':'A megbízási vagy egyéb munkavégzési jövedelemhez nem azonosítható teljes, azonos kategóriájú elismert biztosítási időszak. Ez önmagában nem igazolja a jövedelem kizárását; az automatikus beszámítás sem igazolható.',
  'partially-recognised-insurance':'A közölt elismert napok száma kisebb a naptári időszaknál. A hiányzó napok helye és oka külön igazolandó; az elismert napok nem automatikusan osztónapok.',
  'insurance-coverage':'A kereseti napok biztosítási fedezete nem igazolható.',
  'cross-year-record':'Évhatáron átnyúló sor, nem osztható fel automatikusan.',
  'after-start':'A kereseti sor a nyugdíj kezdőnapján vagy utána is tart.',
  'early-ceiling':'Az 1992–1993. évi felső határ külön ellenőrzendő.',
  'mixed-ceiling':'A járulékplafon és a hozzá tartozó napok ellenőrzendők.',
  'invalid-aggregate':'A javasolt éves összesítés nem érvényes.',
  'unconfirmed-service':'A teljes szolgálati idő nem azonosítható.',
  'service-mismatch':'A biztosítási sorok összege eltér a határozatban szereplő időtől.',
  'overlapping-insurance':'Átfedő biztosítási időszakok.',
  'service-after-start':'A határozat a nyugdíj kezdőnapjáig nem használható teljes egészében.',
};
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text=''):HTMLElementTagNameMap[K] {
  const node=document.createElement(tag);node.textContent=text;return node;
}
const number=new Intl.NumberFormat('hu-HU');
const observedPercent=new Intl.NumberFormat('hu-HU',{style:'percent',maximumFractionDigits:2});

const specialCrossRelationshipExplanation='A megbízási vagy EKHO-kifizetés közlési időszaka több egymást követő munkaviszonyra terjed ki. A teljes alapot egyetlen kifizetésként számítjuk be, a jogviszonyok között nem osztjuk fel; a közlés nem igazolja a kifizetés időpontját vagy a külön biztosítást, és nem növeli az osztó- vagy szolgálati napokat.';
const specialAbsenceEnvelopeExplanation='A megbízási vagy EKHO-kifizetés közlési időszaka átfedi a távollétet; az alapot beszámítjuk, de a távolléti napokra nem feltételezünk keresetet vagy külön biztosítást. A történeti plafonhoz csak a távolléten kívüli napokat vesszük figyelembe.';
const monthlyFloorExplanation='A külön havi munkabéreket teljes, alsóhatár-korrekció előtti járulékalapnak feltételezzük. A munkaviszonyra nem alkalmazunk alsóhatár-mentességet; a közölt havi időszakokat a járulékalap időszakának tekintjük. Az esetleges munkáltatói többletalapot havonta számítjuk, az összeghez figyelembe vehető szolgálati időt a teljes időszakra arányosítjuk, a Tny. 39. § szerinti kivételek hiányát feltételezve. A mentességek és a közölt mezők tartalma nem igazolt.';
const mixedMonthlyFloorExplanation=monthlyFloorExplanation+' Az alsóhatárral korrigált munkabér önmagában eléri a teljes biztosítási időszak minimálbérét; a külön kereseteket nem használjuk a szolgálati idő arányosításához.';
const baselineAssumptions:Record<BaselineAssumption,string>={
  'confirmed-monthly-contribution-floor':monthlyFloorExplanation,
  'confirmed-other-work-standard-mandate-regime':'A munkavégzésre irányuló egyéb jogviszony közölt alapját a megbízással azonos, szokásos biztosítotti járulékrendbe tartozónak feltételezzük. A közölt nyugdíjjárulék aránya ezt alátámaszthatja, de a jogviszony pontos típusát, biztosítását, a kifizetés idejét és a mentességek hiányát nem igazolja. A forrás besorolása változatlan; további osztó- vagy szolgálati napot nem számítunk.',
  'confirmed-special-payment-cross-relationship':specialCrossRelationshipExplanation,
  'confirmed-special-payment-absence-envelope':specialAbsenceEnvelopeExplanation,
  'confirmed-distinct-wage-absence-envelope':absenceEnvelopeExplanation,
  'confirmed-distinct-wage-cross-owner-envelope':crossOwnerWageExplanation,
  'confirmed-distinct-wage-partition-coverage':partitionWageExplanation,
  'confirmed-distinct-wage-same-window':sameWindowWageExplanation,
  'confirmed-distinct-wage-exact-absences':distinctWageAbsenceExplanation,
  'confirmed-mandate-pooled-service':pooledMandateExplanation,
  'confirmed-ordinary-bonus-full-service':bonusServiceExplanation,
  'confirmed-recognition-preserving-leave':recognitionPreservationExplanation,
  'confirmed-unexplained-recognition-deficit':recognitionDeficitExplanation,
  'confirmed-unidentified-non-earning-absence':unidentifiedAbsenceExplanation,
  'confirmed-mandate-pre1997-secondary-exclusion':'1997 előtt az átfedő megbízást nem számítjuk be, ha feltételezzük, hogy a munkaviszony a teljes törvényes munkaidős főfoglalkozás volt. A munkaidő és a besorolás nem igazolt.',
  'confirmed-mandate-pre1997-primary':'1997 előtt a külön, egymást nem átfedő jogviszonyok keresetét főfoglalkozásból származó, beszámítható keresetnek feltételezzük. Az elismert napokat nem arányosítjuk.',
  'confirmed-mandate-independent-service':'A külön elismert megbízási időszak napjait osztónapként vesszük figyelembe; 1997-től a közölt alap és az általános minimálbér alapján feltételesen arányosítjuk az összeghez figyelembe vehető szolgálati időt. Az elismert szolgálati idő nem nő.',
  'confirmed-mandate-2020-timing':'A megbízási sorok 2020. évi időszakát a július 1. előtti vagy utáni járulékszabályhoz rendeljük feltételesen; átmeneti vagy járványügyi kivételt nem alkalmazunk.',
  'confirmed-distinct-mandate-same-window':'Az azonos időszakra közölt, eltérő megbízási alapokat külön kifizetésnek feltételezzük, nem helyesbítésnek vagy ismételt közlésnek. Ez nem igazolja a jogviszonyt vagy a kifizetés dátumát; további napokat és plafonkeretet nem számítunk.',
  'confirmed-distinct-overlapping-mandate-payments':'Az átfedő megbízási időszakokra közölt alapokat külön kifizetésnek tekintjük, nem helyesbítésnek; a közölt időszak nem igazolja a kifizetés időpontját vagy a külön biztosítást. További osztó- vagy szolgálati napot nem számítunk.',
  'confirmed-mandate-reporting-window-ceiling':'A megbízási alap meghaladja a közölt időszak napjaiból képzett plafonösszeget. A teljes közölt alap beszámíthatóságát a közös éves plafonon belül külön feltételezzük; a tényleges jogviszonyi plafonelszámolás nem igazolt.',
  'confirmed-mandate-historical-ceiling':'A beszámított munkabér és megbízás történeti plafonját a járulékköteles kereseti napok alapján feltételezzük, nincs plafon miatti levágás.',
  'confirmed-mandate-historical-standard':'A beszámított kereset történeti szokásos levonását feltételezzük; a mentességek hiánya és a kifizetés ideje nem igazolt.',
  'confirmed-mandate-long-term-reported-base':'2026: a külön megjelölt tartós megbízás közölt alapja feltételezetten a teljes nyugdíjalap, az esetleges járulékfizetési alsó határ összegével együtt. A havi alapok és a kivételek nem igazoltak; az elismert kereseti napokat nem arányosítjuk (Tny. 39. §).',
  'confirmed-mandate-ordinary-floor':'A munkaviszony havi járulékalapjának alsó határ miatti emelését külön feltételezésként kizárjuk.',
  'confirmed-composed-mandate-scenario':'A beszámított megbízási alapot külön biztosított kifizetésnek feltételezzük, a levonást a szokásos szabály szerint számítjuk. A munkabér napjait egyszer számoljuk.',
  'confirmed-concurrent-efo-scenario':'EFO: beszámítjuk a közölt, napi törvényi alappal egyező EFO-alapot, külön kifizetéseket feltételezve. A már lefedett kereseti napokat egyszer számoljuk. Az EFO-ra is az egyszerűsített éves levonást alkalmazzuk; a külön nettósítás nem igazolt.',
  'confirmed-efo-historical-ceiling':'Az EFO ellátási alapját és külön napjait nem számítjuk a munkaviszony járulékplafonjába. A történeti nyugdíjszámítási alkalmazás feltételezett; a munkabér és jutalom együttes plafonját ellenőrizzük.',
  'confirmed-independent-efo-days':'A külön elismert, munkaviszonyon kívüli EFO-napokat osztónapként vesszük figyelembe; ennek pontos jogszabályi értelmezése még nem igazolt. Az elismert szolgálati időt nem növeljük és az EFO-napokra nem alkalmazunk minimálbér-arányos csökkentést.',
  'confirmed-overlapping-wage-scenario':'Az átfedő munkabérsorokat külön kifizetésnek feltételezzük, nem helyesbítésnek. A napokat egyszer számoljuk, a szolgálati idő változatlan. A szokásos levonások és a plafonos évek közös plafonelszámolása feltételezettek; az arányos szolgálati idő nem igazolt.',
  'confirmed-mixed-regime-overlap-paid':'Az egyidejű, külön kategóriájú elismert jogviszonyok mindegyikében keresetet feltételezünk; az átfedő napokat egyszer számoljuk. Az EFO önálló napjai nem növelik a történeti plafont. Az egyidejű, alacsony alapú rendes megbízások arányosítása nem igazolt.',
  'confirmed-mixed-regime-scenario':'Vegyes keresetek: külön beszámítható kifizetéseket feltételezünk, az EFO-ra egyszerűsített, az EKHO év szerinti átszámított alapjára feltételezett levonással; a megbízás biztosítása és levonása, valamint a havi járulékalap-emelés hiánya feltételezett. A külön elismert időszakok napjai feltételesen, átfedés esetén egyszer számítva vehetők figyelembe.',
  'confirmed-composed-ekho-scenario':'EKHO: külön, 15%-os EKHO alá tartozó eredeti alapnak feltételezzük a közölt összeget. A 2006–2007-es 50%-os nyugdíjalapon feltételezett 4%-os, 2008-tól a 61%-os nyugdíjalapon feltételezett 5,5%-os levonást, majd a munkabérrel közös adószámítást alkalmazzuk. A közölt járulék csak támpont; önmagában nem igazol további osztónapot vagy szolgálati időt.',
  'confirmed-ekho-historical-ceiling':'Az eredeti EKHO-alap 2006–2007-ben 50%-át, 2008–2012-ben 100%-át a munkabérrel és jutalommal együtt a történeti járulékplafonhoz mérjük. Feltételezzük a rendes fizetési év szabályait, az eredeti alap változatlanságát és a 15%-os EKHO teljes járulékrészét; a magánnyugdíjpénztári megoszlást és a tényleges plafonelszámolást nem állapítjuk meg.',
  'confirmed-ekho-overlap-paid':'Az egyidejű munkaviszony és EKHO-időszak minden átfedő napján mindkét jogviszonyban keresetet feltételezünk; az osztószám és az elismert szolgálati idő az átfedést egyszer veszi figyelembe.',
  'confirmed-ekho-independent-service':'A külön, teljesen elismert EKHO-jogviszony és az azonos időszakú kereseti sor összetartozását, az időszak minden napjára keresetet és teljes összegszámítási szolgálati időt feltételezünk. Az átszámított bruttót a megfelelő időszaki minimálbérhez mérjük; nem állapítunk meg új szolgálati időt.',
  'confirmed-ekho-ordinary-floor':'EKHO mellett a munkaviszony havi járulékalap-emelésének hiányát külön feltételezzük; a havi elszámolás nem igazolt.',
  'confirmed-mixed-1998-scenario':'1998: feltételes teszt. A közölt megbízási alapot külön biztosítási sor hiányában is beszámítható rendszeres keresetnek feltételezzük. A GYES összegét és napjait kihagyjuk az átlagból, a munkabér napjait egyszer számoljuk. A két keresetre együtt a munkabéres napok szerinti napi plafont és az egyszerűsített levonást alkalmazzuk. A tényleges járulékalap, plafonelszámolás és arányos szolgálati idő nem igazolt.',
  'confirmed-cooperative-scenario':'1994–1996: feltételes szövetkezeti teszt. Az egyező rendszeres keresetet és járulékalapot egyszer vesszük figyelembe, az elismert napokat kereseti napoknak tekintjük. A kifizetés éve, beszámíthatóság és a 11,5%-os levonás feltételezett; a jogviszony pontos típusa és a tényleges plafonelszámolás nem igazolt. A szolgálati idő változatlan.',
  'confirmed-sequential-1996-scenario':'1996: feltételes teszt. A külön JENYI és JEL kereseti sorokat főfoglalkozású, beszámítható keresetnek és járulékalapnak feltételezzük, az egyszerűsített éves 11,5%-os levonással; a részletes módban a JEL alapra feltételesen 10%-ot alkalmazunk. A két kereseti időszak külön plafonkeretet kap, csak a közölt kereseti időszakok napjai osztónapok. A közölt befizetett járulék nem számított levonás. A nem lefedett elismert szolgálati napokra nincs feltételezett nulla kereset; az összeg és az osztónapok hatósági kezelése nem igazolt.',
  'confirmed-missing-earnings-scenario':'Külön megerősített, hiányzó történeti kereseti adat: csak az ismert keresetekkel és azok osztónapjaival végzett feltételes teszt. Az elismert szolgálati idő megmarad. A hiányzó kereset nem nulla és nem jogszerűen kizárt jövedelem; az eredmény magasabb vagy alacsonyabb lehet. A hatósági kezelés nem igazolt.',
  'reported-history-only':'Csak a dokumentumban szereplő időszak adataival számolunk. Feltételezés: a dokumentum előtti és utáni, nem közölt időszakokban nincs további figyelembe veendő kereset vagy szolgálati idő. Nincs jövőbeli kereseti előrejelzés.',
  'blank-years-no-reported-earnings':'A dokumentum időszakába eső, forrássor nélküli évekre nem számolunk további keresetet. Ez feltételezés, nem igazolt nulla kereset.',
  'passive-sickness':'1999–2011. június: külön elismert passzív táppénz, átfedés és közölt járulékköteles összeg nélkül. A közölt szolgálati napokat megtartjuk; e napokra nincs kereset vagy osztónap. A külön munkabért változatlanul vesszük figyelembe.',
  'full-year-sickness':'2013–2019: teljes naptári évre igazolt munkaviszony és egyértelmű, hiánytalan táppénzes (vagy baleseti táppénzes) időszak, közölt járulékköteles összeg nélkül. Feltételezés: nincs további kereset. Az elismert szolgálati idő megmarad, a kereseti összeg és az osztónap nulla.',
  'confirmed-modern-ordinary-absence':'2020–2026: a közölt munkabért és jutalmat teljes beszámítható alapnak feltételezzük. A távolléti napokat az osztónapokból levonjuk; az elismert szolgálati időt nem csökkentjük újra. A 2020. szeptemberétől alkalmazandó havi járulékfizetési alsó határ miatti többletalap hiányát feltételezzük, ha a havi adatok nem állnak rendelkezésre. A havi elszámolás és a kivételek nem igazoltak.',
  'confirmed-transition-ordinary-absence':'1992–1993: a közölt munkabért és jutalmat beszámíthatónak, a távollétet járulékalap nélküli időnek feltételezzük. Az egyes plafonrészekhez tartozó lehetséges legnagyobb összeg belefér az adott határba; a tényleges havi kifizetések és a történeti kivételek nem igazoltak. A szolgálati idő változatlan.',
  'confirmed-capped-ordinary-absence':'1994–2012: egyeztetett, egymást nem átfedő munkaviszonyok. A közölt keresetet és jutalmat teljes beszámítható alapnak, a fizetés nélküli és táppénzes napokat járulékalap nélküli időnek feltételezzük. A fennmaradó napokból külön számítjuk a napi plafon éves összegét. A kereset nem haladja meg ezt a plafont; nincs feltételezett plafonfelosztás. A tényleges járulékalap, fizetési időpont és történeti kivételek nem igazoltak. Az elismert szolgálati idő változatlan.',
  'reconciled-unpaid-leave':'1988–1991 és 2013–2019: a külön megjelölt fizetés nélküli szabadság napjai pontosan egyeznek az elismert szolgálati idő hiányával (ha van ilyen távollét). A közölt munkabért változatlanul, beszámítható alapként kezeljük; az osztónapokból a fizetés nélküli szabadság és a külön igazolt táppénz (baleseti vagy gyermekápolási táppénz is) napjait vonjuk ki; a táppénz az elismert szolgálati időben megmarad. A fizetés nélküli napokat nem vonjuk le újra a határozatban elismert szolgálati időből. 1997 előtti időre nincs arányos szolgálatiidő-csökkentés. Ahol alkalmazandó, a minimálbér viszonyítási alapjából mindkét távollétet kizárjuk; az arányos csökkentés feltételezése csak a kereseti napokra vonatkozik.',
  'amount-service-equals-entitlement':'Feltételezés: az összeghez figyelembe vehető szolgálati idő megegyezik a jogosultsági szolgálati idővel; nem találtunk alkalmazható arányosítást (ez nem zárja ki annak szükségességét). A 2020. szeptemberétől érvényes járulékfizetési alsó határ hatása nem állapítható meg minden esetben a közölt munkabérből.',
  'assumed-proportional-service':'Mindkét számításban feltételezett arányos szolgálati időt használunk az éves részletekben jelölt, egyező munkaviszonyoknál (1997–2019, 2020. január–augusztus és a külön jelölt havi esetek, 2021–2026); a tört hónapokban napi 1/30 minimálbérrel, az egyértelmű táppénzes napokat (baleseti táppénz: 2013–2019) teljes értékkel számítjuk. A munkaviszonyoknál a közölt munkabért járulékalapnak tekintjük, és feltételezzük, hogy az arányosítás alóli teljes munkaidős vagy más kivétel nem alkalmazható. A munkaidő nem ismert. A járulékfizetési alsó határt a külön jelölt, egyetlen teljes havi vagy külön havi sorokkal lefedett esetekben számítjuk ki. A 2020. szeptemberét érintő vagy későbbi 2020-as időszakokban egyébként nem alkalmazunk arányosítást. A külön jelölt megbízási eseteket önálló feltételezés alapján, illetve a beszámíthatónak feltételezett munkabérrel összevont alapon arányosítjuk. A többi időszakban nem alkalmazunk arányos csökkentést; ez is feltételezés. A jogosultsági napok és az osztónapok változatlanok.',
  'assumed-mandate-service':'1997–2026: egyetlen egyező, teljesen elismert megbízási időszak esetén a közölt járulékalapot a teljes időszaki minimálbérhez viszonyítjuk. Feltételezzük, hogy az alap teljes és beszámítható, az általános minimálbér alkalmazható, nincs különleges szabály vagy kereset nélküli nap. A biztosítást nem bíráljuk el újra. A 2010. és 2020. évi járuléklevonás átmeneti szabálya ettől független. A munkaviszony és a 2026-tól külön bejelentett tartós megbízás járulékfizetési alsó határát nem alkalmazzuk a szokásos megbízásra. A 2026. évi megbízási címkét szokásos (nem tartós) jogviszonynak feltételezzük; a külön tartós kategóriát nem számítjuk automatikusan. A jogosultsági napok, az osztónapok és a kereset változatlanok.',
  'ordinary-sole-proprietor-service':'1997–2012: a jelölt, egyező egyéni vállalkozói időszakokra a Tny. 39. § (1) bekezdése szerinti arányos csökkentés nem vonatkozik, ha valóban általános biztosított egyéni vállalkozói jogviszonyról van szó. Az elismert napokat változatlanul használjuk; a járulékalap, az adózási mód és a járulékfizetés helyességét nem igazoljuk.',
  'ordinary-company-service':'2013–2019: a jelölt, egyező társas vállalkozói időszakokra a Tny. 39. § (1) bekezdése szerinti arányos csökkentés nem vonatkozik, ha a jogviszony valóban általános biztosított társas vállalkozói jogviszony, nem például kisadózói jogviszony. A közölt elismert napokat változatlanul használjuk. A besorolás feltételezés; a járulékfizetést és a különleges adózást nem ellenőrizzük újra.',
  'unresolved-mandate-service':'A többi jelölt megbízási év arányos szolgálati ideje nem tisztázott; a korábbi becslésben elismert napokat csökkentés nélkül használjuk. Ez feltételezés, nem igazolt teljes összeghez számított szolgálati idő.',
  'assumed-contribution-floor':'2020. szeptemberétől a külön jelölt, egyetlen teljes hónapot lefedő egyező munkaviszony és kereset esetén feltételezzük, hogy a közölt munkabér a teljes havi, alsó határ előtti járulékalap, és a Tbj. 27. § szerinti kivétel nem alkalmazható. Mindkét számításban legalább a minimálbér 30%-át használjuk kereseti alapként, az általános képzett levonással. Feltételezzük, hogy az így megállapított alap az arányos szolgálati időhöz is alkalmazható. Ez nem igazolja a tényleges járulékalapot vagy a mentesség hiányát.',
  'unresolved-contribution-floor':'A jelölt további 2020. szeptemberi vagy későbbi munkabérsorokból a havi járulékalap és az esetleges mentesség nem állapítható meg. Az eredeti egyszerűsített keresetet és a korábbi szolgálatiidő-feltételezést megtartjuk; nem osztjuk fel az éves keresetet hónapokra.',
  'unresolved-concurrent-proportional-service':'Párhuzamos jogviszonyok esetén az összeghez figyelembe vehető arányos szolgálati idő számítási módja még nem tisztázott. A jelölt években az egyedi, elismert biztosítási napokat csökkentés nélkül vesszük figyelembe mindkét módszerben. Ez feltételezés, nem igazolt teljes összeghez számított szolgálati idő. Más évek támogatott arányosítását ettől függetlenül alkalmazzuk.',
  'historical-profit-share':'1988–1991: feltételezzük, hogy a munkabér mellett külön közölt járulékköteles részesedés az adott év adóköteles, nem rendszeres jövedelme; a jutalomhoz adjuk. Nem növeljük az osztónapokat. A forrásmező történeti értelmezése még ellenőrzendő.',
  'standard-ordinary-netting':'A támogatott normál munkabéreknél az általános éves járulék- és képzettadó-szabályokat alkalmazzuk. Az üres opcionális jutalom- és adómentes mezőket nem közölt összegként kezeljük, nulla további összeggel.',
  'standard-reported-base':'2021-től az egyértelmű, járulékalapot közlő társas vállalkozói és biztosított megbízási éveknél a közölt alapot használjuk, az általános 18,5%-os járulékkal és képzett adóval. Feltételezzük, hogy nincs különleges adózási vagy járulékszabály, illetve szünetelés. A jogviszony megnevezése önmagában ezt nem igazolja.',
  'confirmed-1993-jenyi-sickness':'1993: a JENYI keresetet és jutalmat főfoglalkozású munkabérnek, a külön közölt táppénzes napokat kereset nélküli napoknak feltételezzük. A táppénzes napokat az osztó- és plafonnapokból kivonjuk, az elismert szolgálati idő változatlan. A tényleges havi plafonelszámolás nem igazolt.',
  'jenyi-salary':'1992. március–1996: a JENYI adatszolgáltatási lap, nem önálló jogviszony. Ha a kereseti sorok és a teljesen elismert munkaviszony időszakai átfedés nélkül egyeznek, feltételezzük, hogy a közölt kereset és jutalom beszámítható főfoglalkozású munkabér. A kereseti napokat plafonnapnak is tekintjük (1992–1993-ban a havi/napi határral), és az általános éves munkavállalói kulcsot alkalmazzuk. Az 1992. január–februári külön munkabér nem plafonozott. Ez nem igazolja a tényleges munkaidőt vagy járulékfizetést.',
  'primary-jel-base':'1989. július–1996: az egyértelmű főfoglalkozású társas vállalkozói (JEL) sor közölt alapját használjuk, ha a biztosítási időszakok megfelelnek a kereseti soroknak, nincs párhuzamos jogviszony és az alap belefér az összesített plafonba. Feltételezzük, hogy az alap beszámítható adóköteles jövedelem, a kereseti napok egyben plafonnapok és nincs különleges szabály. Az adott évi egyszerűsített levonást alkalmazzuk, nem a jogviszony szerinti történeti kulcsot. 1989–1991-ben évente egy biztosítási időszakkal és csak teljes kereseti hónapokkal, havi 20 000 Ft-os összesített határral számolunk. 1992-ben a január–februári társas vállalkozói alap is korlátozott, a két időszak összegeit külön ellenőrizzük.',
  'historical-sole-proprietor-base':'1992. március–2012: kizárólag egyéni vállalkozói, egyező biztosítási és kereseti időszakok esetén a közölt alapot használjuk. Feltételezzük, hogy az nyugdíjba beszámítható adóköteles alap; az adózási mód (például EVA vagy átalányadózás), a tényleges járulékfizetés nem állapítható meg ebből. 1997 előtt csak egy biztosítási időszakot fogadunk el, feltételezett főfoglalkozással: 1992 márciusától havi 48 000 Ft, 1993–1996-ban havi 75 000 Ft összesített határral, 1994–1996-ban az egyetlen pontosan egyező tört havi kereseti sornál napi 2 500 Ft-os kiegészítéssel, legfeljebb évi 900 000 Ft-tal, a megfelelő általános plafon ellenőrzésével is. A KATA előtti időszakra korlátozzuk ezt a becslést, részletes levonást nem alkalmazunk.',
  'capped-reported-base':'1997–2012: a közölt egyéni és társas vállalkozói, valamint biztosított megbízási járulékalapot változatlanul vesszük figyelembe, ha az összesített napi nyugdíjjárulék-plafonba belefér. Feltételezzük, hogy a közölt alap beszámítható rendszeres adóköteles jövedelem, a keresettel ellátott napok egyben plafonnapok, és nincs különleges szabály. Az adott év egyszerűsített járulékkulcsát alkalmazzuk; a közölt alap tényleges plafonozása és a jogviszony szerinti levonás nem igazolt.',
  'historical-reported-base':'2013–2019: a közölt járulékalapot az egyszerűsített éves módszer 18,5%-os levonásával vesszük figyelembe. A biztosított megbízási jogviszony általános történeti kulcsa 17% is lehet; a részletes tesztszámítás ezt feltételezésként alkalmazhatja. Feltételezzük, hogy a közölt alap beszámítható és nincs különleges adózási, járulék- vagy szünetelési szabály.',
  'transition-reported-base':'2020: a közölt járulékalapot az egyszerűsített éves 18,5%-os levonással vesszük figyelembe. A július 1. előtti külön közölt megbízási alapra a részletes mód feltételezheti a 17%-os kulcsot. A július 1-jén átnyúló megbízási alapot nem osztjuk fel. A forrássor időszaka nem igazolt fizetési időpont; különleges átmeneti, járványügyi vagy egyéb járulék- és adószabályt nem feltételezünk.',
  'confirmed-taxable-unemployment-efo-research':'Kutatási feltételezés: az adóköteles munkanélküli ellátás közölt alapját kizárjuk, az EFO-alapot megtartjuk, az ellátás alatti EFO-napokat egyszer számítjuk az osztóba. A bérsorok külön kifizetését, a táppénzes napok kizárását, a teljes összegszámítási szolgálati időt és az EFO egyszerűsített nettósítását feltételezzük. A kedvezőbb ellátásszámítás és az osztónapok jogi kezelése nem igazolt.',
  'confirmed-historical-unemployment-continuity':'A JENYI keresetet feltételesen főfoglalkozású munkabérként kezeljük, a történeti napi plafon ellenőrzésével. Az érintett év és a következő év azonos biztosítási sora, a hat hónapnál hosszabb nyilvántartott időszak és a következő év egyértelmű ellátási megnevezése alapján feltételezzük az ellátás folytonosságát; ez nem bizonyítja a korábbi ellátás jogcímét. Az ellátás összegét és napjait kizárjuk az átlagból, az elismert szolgálati idő megmarad. A kedvezőbb ellátásszámítás nem igazolt.',
  'confirmed-historical-unemployment-exclusion':'A külön, egymást nem átfedő munkabér és jutalom teljes beszámítható keresetnek minősül a feltételezett időszaki napi plafon ellenőrzése mellett. Az egyértelműen megjelölt munkanélküli járadék vagy járadék/keresetpótló juttatás közölt alapját és napjait kihagyjuk az átlagból, az elismert szolgálati idő megmarad. A közölt járulék ellenőrző adat; a tényleges történeti elszámolás és a kedvezőbb ellátásszámítás nem igazolt.',
  'historical-benefit-only-exclusion':'1990–1992: egyértelmű munkanélküli járadék vagy külön megjelölt munkanélküli ellátás (pontos típusa nem ismert); 1997–2000: egyértelmű GYES/GYED. Csak teljesen elismert, ellátással magyarázható napok, más közölt kereset nélkül. A hiányzó ellátási összeg nem igazolt nulla; az egyszerűsített átlagból az ellátást és napjait kihagyjuk, az elismert szolgálati idő megmarad. A kedvezőbb történeti számítás még nem érhető el.',
  'historical-gyes-exclusion':'1998–2000: egyértelműen azonosított GYES és külön, egyező, nem átfedő munkabér esetén az egyszerűsített átlagban csak a közölt, összesített napi plafon alatti vagy azzal egyező munkabér és napjai szerepelnek. Az elismert szolgálati idő megmarad. A történeti GYES beszámításával végzett kedvezőbb számítás még nem érhető el.',
  'mixed-benefit':'2021–2025: egymást nem átfedő munkabér és egy támogatott ellátás (GYED csak 2024-ig). Az egyszerűsített átlagban csak a munkabér és napjai szerepelnek. A részletes változatban a közölt ellátási alapot bruttó összegnek tekintjük, az adott évben fizetettnek feltételezzük, 10% nyugdíjjárulékkal és jogcím szerinti képzett adóval. A teljes éves képzett adót újraszámítjuk; a szolgálati idő nem változik.',
  'isolated-benefit':'2021–2025: más kereset nélküli, egyértelműen jelölt teljes éves GYES/GYET, 2021–2024 GYED vagy legfeljebb 90 napos álláskeresési járadék esetén az ellátást és napjait az egyszerűsített átlagban nem vesszük figyelembe (MÁK útmutatók). Az elismert szolgálati idő megmarad. A részletes számítás feltételezi, hogy a közölt alap az ellátás bruttó összege, a folyósítás és az adóév megegyezik, az általános 10%-os nyugdíjjárulék és a jogcím szerinti képzett adó alkalmazható.',
  'sequential-wage-mandate':'1997–2009 és 2011–2012: teljesen egyező, egymást nem átfedő munkaviszony és biztosított megbízás esetén a külön közölt összegeket változatlanul összeadjuk, ha beleférnek az összesített plafonba. Feltételezzük, hogy a kereseti napok plafonnapok is, és nincs különleges szabály.',
  'assumed-sequential-service':'1999–2009 és 2011–2012: egy-egy pontosan egyező, egymást nem átfedő munkaviszony és biztosított megbízás esetén külön számítjuk az arányos szolgálati időt. A közölt munkabért és megbízási alapot teljes nyugdíjjárulék-alapnak tekintjük, az általános minimálbért alkalmazzuk; feltételezzük, hogy a teljes munkaidős vagy más kivétel nem alkalmazható. A jogviszonyonkénti számítás és kerekítés még független ellenőrzést igényel.',
  'unresolved-sequential-service':'A többi egymást követő munkaviszony és megbízás esetén az arányos szolgálati idő nem számítható a támogatott feltételekkel; az elismert napokat csökkentés nélkül használjuk.',
  'concurrent-capped':'1997–2012: csak teljesen keresettel ellátott, egyértelmű párhuzamos időszakokat használunk. Feltételezzük, hogy az egyedi biztosítási napok plafonnapok is. A munkabér és a közölt járulékalap összege nem haladhatja meg az egyetlen közös plafont; az összegeket nem módosítjuk. A történeti eltérő járulékalapokat és mentességeket nem állapítjuk meg.',
  'concurrent-ordinary':'1997–2019 és 2021–2026: az egyértelmű párhuzamos jogviszonyok rendszeres keresetét és közölt járulékalapját összeadjuk, az általános járulékkulcs feltételezésével. Egy nap csak egyszer számít szolgálati időnek; osztónapként csak az összes fennálló jogviszonyban keresettel ellátott napokat vesszük figyelembe. A közölt alap beszámíthatósága és a különleges szabályok hiánya feltételezés.',
  'daily-aggregate-ceilings':'1994–2012: a plafon feletti, kizárólag rendszeres munkabérnél a keresettel ellátott naptári napok és a napi határ szorzatát alkalmazzuk. Ez egyszerűsített éves összesítés, nem a tényleges járulékalap igazolása.',
  'early-aggregate-ceilings':'1992–1993: az egyszerűsített számítás a teljes, keresettel ellátott hónapok és az alkalmazható napi határ alapján összesített járulékplafonnal számol. A történeti havi kifizetések pontos eloszlását nem rekonstruáljuk.',
  'ordinary-domestic-no-delay':'Feltételezés: szokásos belföldi öregségi nyugdíj, a jogosultság fennáll, nincs későbbi nyugdíjba vonulás miatti növelés vagy egyéb különleges szabály.',
};
const baselineBlockers:Record<BaselineBlocker,string>={
  'invalid-review':'A számítás időszaka vagy az éves adatsorok nem érvényesek.',
  'service-unavailable':'A szolgálati idő vagy a dokumentum szerkezete nem felel meg a jelenlegi automatikus számítás feltételeinek.',
  'unresolved-years':'A PDF egyes évei nem készíthetők elő a jelenleg támogatott szabályokkal. Ezeket nem hagyjuk ki a számításból.',
  'insufficient-coverage':'Nincs elegendő kereseti nap; a szükséges keresetpótlás nem készíthető elő automatikusan.',
  'engine-rejected':'Az előkészített adatokkal a jelenlegi számítási motor nem tud érvényes eredményt adni.',
};
// Keep each qualification beside its own amount, not in expert details.
// A detailed benefit choice does not retroactively qualify the simple amount.
function renderResultQualifications(q:PdfResultQualifications,mode:'simplified'|'detailed',compact=false):HTMLElement {
  const panel=el('div');panel.className='pdf-result-qualifications';
  const flags=q[mode];
  if(flags===null)return panel;
  const labels:Record<ResultQualification,string>={
    'unverified-benefit-efo-divisor':'Nem igazolt EFO-osztónapok és ellátáskizárás (2020): kutatási számítás, nem teljes nyugdíjbecslés.',
    'supported-estimate':'Becslés a támogatott szabályok és a rendelkezésre álló adatok alapján; nem hatósági számítás.',
    'conditional-assumptions':'Feltételezésen alapuló számítás; a feltételezések nem igazolt történeti tények.',
    'unverified-benefit-continuity':`Nem igazolt ellátási folytonosság (${q.benefitContinuityYears?.join(', ')}): a JENYI bér és a történeti ellátás kizárása feltételezés. Kutatási számítás, nem teljes nyugdíjbecslés.`,
    'incomplete-benefit-evidence':`Hiányos ellátási adatok (${q.incompleteBenefitYears?.join(', ')}): a hiányzó ellátási összeg ismeretlen, nem nulla.`,
    'known-earnings-only':`Hiányos kereseti adatok (${q.missingEarningsYears.join(', ')}): csak az ismert keresetekkel végzett kutatási számítás, nem teljes nyugdíjbecslés. A hiányzó kereset nem nulla.`,
    'deferred-favourable-calculation':`Kedvezőbb ellátásszámítás ebben a változatban nem történt (${q.benefitYears.join(', ')}); a kedvezőbb beszámítás nem eldöntött.`,
  };
  const lowWageWarning=q.partTimeBelowMinimumMonths?.length?`A megadott havi bér a munkaidővel arányos minimálbér alatt van (${q.partTimeBelowMinimumMonths.join(', ')}). A számítás feltételezi, hogy a megadott bér a teljes tényleges járulékalap. Ha ez eltér, a nyugdíj összege is eltérhet.`:undefined;
  if(lowWageWarning){const warning=el('p',lowWageWarning);warning.className='notice';panel.append(warning);}
  if(compact) {
    // Keep material qualifications visible, while moving their full wording
    // (including special-case exclusions) into a closed disclosure.
    const short:Record<ResultQualification,string>={
      'supported-estimate':'Becslés, nem hatósági számítás.',
      'conditional-assumptions':'Feltételezéseken alapuló számítás; az összeg eltérhet.',
      'known-earnings-only':`Hiányos kereseti adatok (${q.missingEarningsYears.join(', ')}); a hiányzó kereset nem nulla. Nem teljes nyugdíjbecslés.`,
      'deferred-favourable-calculation':`Az ellátások kedvezőbb beszámítása nem eldöntött (${q.benefitYears.join(', ')}).`,
      'unverified-benefit-efo-divisor':'Az EFO-osztónapok és az ellátáskizárás nem igazoltak.',
      'unverified-benefit-continuity':`Az ellátási folytonosság nem igazolt (${q.benefitContinuityYears?.join(', ')}).`,
      'incomplete-benefit-evidence':`Hiányos ellátási adatok (${q.incompleteBenefitYears?.join(', ')}); a hiányzó összeg nem nulla.`,
    };
    for(const flag of flags)panel.append(el('p',short[flag]));
    if(q.earlierHistory==='not-established')panel.append(el('p','A korábbi életpálya teljessége nem igazolt.'));
    if(q.uncoveredAfterStatementDays!==null&&q.uncoveredAfterStatementDays>0)panel.append(el('p',`A PDF vége utáni ${number.format(q.uncoveredAfterStatementDays)} nap nem szerepel a számításban.`));
    const details=el('details');details.append(el('summary','A számítás korlátai és hatóköre'),renderResultQualifications(q,mode));panel.append(details);
    return panel;
  }
  for(const flag of flags)panel.append(el('p',labels[flag]));
  if(q.earlierHistory==='not-established')panel.append(el('p','Nem igazolt, hogy a dokumentum kezdete előtti szolgálati idő és kereset teljes körűen szerepel-e a számításban. Korábban egyeztetett időszak hiányozhat; ez nem teljes életpályára igazolt becslés.'));
  panel.append(el('p','A rögzített nyugdíj, az egészségügyi többlet-szolgálati idő, a magánnyugdíjpénztári korrekció és a nemzetközi esetek nem részei ennek a számításnak. A PDF ezek hiányát nem igazolja.'));
  panel.append(el('p',q.history==='reported-history-only'?'Csak a nyilvántartott adatok alapján.':'A nyilvántartott adatok és a megadott későbbi béridőszakok alapján.'));
  if(q.uncoveredAfterStatementDays!==null&&q.uncoveredAfterStatementDays>0)panel.append(el('p',`A dokumentum vége után ${number.format(q.uncoveredAfterStatementDays)} nap nincs lefedve; erre nem számolunk keresetet vagy szolgálati időt.`));
  return panel;
}

type CooperativeProjection=NonNullable<ReturnType<typeof cooperativeConditionalProjection>>;
const cooperativeResearchExplanation='A közölt szövetkezeti kereseteket teljes, beszámítható adóköteles keresetnek feltételezzük. Az elismert szolgálati idő megmarad. A szövetkezeti időszakokra nulla kizárt osztónapot feltételezünk; ez nem igazolt tény, a 10 órás munkanapokból nem vezethető le. 1993 előtt a különleges 30 napos adószámítási változatot használjuk (a pontos értelmezés nem igazolt), a végső havi átlagnál a 365/12 szorzót. A járulékbesorolás és a tényleges plafonelszámolás nem igazolt.';
const cooperativeRangeExplanation='A legkisebb és legnagyobb tesztelt összeg nem jogi alsó és felső határ; a tényleges nyugdíj mindkettőtől eltérhet. Nem választjuk ki a magasabb összeget. A későbbi keresetek hozzáadása és a MÁK-export ebben a kutatási változatban nem támogatott.';
const cooperativeModelLabels:Record<string,string>={
  mixedTaxPeriod:'10%-os levonási feltételezés, vegyes különleges adóidőszak',
  'pensionOnly/thirtyDay':'10%-os levonás, különleges adóidőszak',
  'pensionAndWorker/thirtyDay':'10,2%-os levonás, különleges adóidőszak',
  'pensionHealth/thirtyDay':'10%-os levonás, különleges adóidőszak',
  'pensionHealthAndWorker/thirtyDay':'11%-os levonás, különleges adóidőszak',
  pensionHealth:'10% szövetkezeti, 11% munkaviszonyi levonás',
  pensionHealthAndWorker:'11%-os levonás',
  uniformWorkerLevy:'11% az összes közölt keresetre',
  cooperativeLevyExemptMinimumAllocation:'10% a feltételezett legkisebb szövetkezeti részre, 11% a fennmaradó részre',
  cooperativeLevyExemptMaximumAllocation:'10% a feltételezett legnagyobb szövetkezeti részre, 11% a fennmaradó részre',
};
function cooperativeQualifications(p:CooperativeProjection):PdfResultQualifications {
  const q=p.qualifications,flags:ResultQualification[]=['conditional-assumptions'];
  if(q.missingEarningsYears.length)flags.push('known-earnings-only');
  if(q.benefitContinuityYears.length)flags.push('unverified-benefit-continuity');
  if(q.incompleteBenefitYears.length)flags.push('incomplete-benefit-evidence');
  if(q.benefitEfo)flags.push('unverified-benefit-efo-divisor');
  if(q.deferredBenefitYears.length)flags.push('deferred-favourable-calculation');
  return {history:q.history,earlierHistory:q.earlierHistory,uncoveredAfterStatementDays:q.uncoveredAfterStatementDays,missingEarningsYears:q.missingEarningsYears,
    benefitYears:q.deferredBenefitYears,benefitContinuityYears:q.benefitContinuityYears,incompleteBenefitYears:q.incompleteBenefitYears,simplified:flags,detailed:flags};
}
function cooperativeDisclosure(p:CooperativeProjection,includeQualifications=true):HTMLElement {
  const details=el('div');details.append(el('p',`Érintett szövetkezeti évek: ${p.cooperativeYears.join(', ')}.`),el('p',cooperativeResearchExplanation));
  const years=p.cooperativeYears;
  if(years.some(y=>y<=1990))details.append(el('p','1988–1990 érintett évei: 10%-os levonást feltételezünk, a szövetkezeti és munkabért együtt adóztatjuk.'));
  if(years.includes(1991))details.append(el('p','1991: 10% és 10,2% levonási változat.'));
  if(years.includes(1992))details.append(el('p','1992: 10% és 11% levonási változat, az év közbeni járulékváltozással.'));
  if(years.includes(1993))details.append(el('p','1993: 10% vagy 11% szövetkezeti levonás, 11% munkaviszonyi levonás. Összesített JENYI-keresetnél az összeg feltételezett megoszlásának két szélső változatát és az egységes 11%-ot vizsgáljuk; a tényleges megoszlást nem ismerjük.'));
  details.append(el('p',cooperativeRangeExplanation));
  if(includeQualifications)details.append(renderResultQualifications(cooperativeQualifications(p),'simplified'));
  const assumptions=el('details');assumptions.append(el('summary','A kutatási számítás további feltételezései'));
  const list=el('ul');for(const a of p.assumptions.otherPreparationAssumptions)list.append(el('li',includeQualifications?baselineAssumptions[a]:baselineAssumptions[a].replace('Külön megerősített, hiányzó','Feltételezett, hiányzó')));assumptions.append(list);details.append(assumptions);
  return details;
}

/** Both modes and both hypotheses are equally prominent; no selected amount. */
function researchAmounts(modes:readonly (readonly [string,readonly (readonly [string,number])[],number])[],differenceLabel:string):HTMLElement {
  const cards=el('div');cards.className='pdf-research-amounts';
  for(const [mode,values,difference] of modes) {
    const card=el('div');card.className='pdf-research-mode';card.append(el('h5',mode));
    const endpoints=el('div');endpoints.className='pdf-research-endpoints';
    for(const [label,value] of values) {
      const endpoint=el('div'),amount=el('p',`${number.format(value)} Ft/hó`);amount.className='amount';endpoint.append(el('p',label),amount);endpoints.append(endpoint);
    }
    card.append(endpoints,el('p',`${differenceLabel}: ${number.format(difference)} Ft/hó.`));cards.append(card);
  }
  return cards;
}

// The original opt-in controls remain available to development/parity tests.
// A public-facing local preview is a separate presentation, not applicant
// consent. Hypothetical tokens are confined to that render; only a deliberate
// follow-on action can issue fresh accepted tokens for later earnings.
type BaselinePresentation='developer'|'result-first'|'hypothetical'|'accepted';
export function renderPdfResult(review:RegistryReview):HTMLElement {
  return renderBaseline(review,[],'result-first');
}
export function renderBaseline(review:RegistryReview,confirmedComponents:readonly AssumptionConfirmation[]=[],presentation:BaselinePresentation='developer',previewDisclosures:readonly string[]=[]):HTMLElement {
  const resultFirst=presentation!=='developer',hypothetical=presentation==='hypothetical';
  const section=el('section');section.className='pdf-baseline result';
  const acceptance:PreparationAcceptance={confirmations:confirmedComponents};
  const confirmedYears=[...new Set(confirmedComponents.map(c=>c.year))].sort((a,b)=>a-b);
  const scenario=confirmedYears.length>0;
  const assumptionText=(a:BaselineAssumption)=>hypothetical?baselineAssumptions[a].replace('Külön megerősített, hiányzó','Feltételezett, hiányzó'):baselineAssumptions[a];
  const estimate=estimatePdfComparison(review,acceptance);
  const eyebrow=el('p','TESZTEREDMÉNY · NEM NYUGDÍJBECSLÉS');eyebrow.className='eyebrow';
  const heading=el('h3','2. Számítás eredménye – PDF-alapösszeg');heading.tabIndex=-1;
  section.append(eyebrow,heading);
  const coverageInfo=el('div');coverageInfo.className='pdf-coverage-info';
  const coverageTarget=resultFirst?coverageInfo:section;
  if(review.coverage) {
    coverageTarget.append(el('p',`A PDF időszaka: ${review.coverage.start} – ${review.coverage.end}.`),
      el('p',`A dokumentumban elismert szolgálati idő: ${review.coverage.years} év ${review.coverage.days} nap.`));
    const end=validStart(review.start)?new Date(Date.parse(review.start)-86400000).toISOString().slice(0,10):undefined;
    if(end&&review.coverage.end<end) coverageTarget.append(el('p',`A PDF-alapösszeg a ${review.coverage.end} utáni időszakot nem tartalmazza. ${recentEmploymentWindow(review.coverage.end,review.start)?'A későbbi béreket lent adhatja meg, ha a számítás elérhető.':'A későbbi keresetek megadása még nem támogatott.'}`));
  }
  const scenarioTools=el('details');scenarioTools.className='pdf-scenario-tools';
  scenarioTools.append(el('summary','Feltételes fejlesztői tesztek'),el('p','Nem szükséges hiányzó történeti adatokat megadni. Ezek a tesztek csak külön megerősített feltételezésekkel futnak; az eredmény magasabb vagy alacsonyabb is lehet.'));
  const scenarioActions=el('div');scenarioActions.className='pdf-scenario-actions';
  type ScenarioOffer={explanation:string;scopes:readonly AssumptionScope[]};
  const availableOffers=new Map<number,ScenarioOffer>();
  const inventories=new Map<number,AnnualProposalInventory>();
  function offerComponents(year:number,explanation:string,scopes:readonly AssumptionScope[]) {
    if(!availableOffers.has(year))availableOffers.set(year,{explanation,scopes});
  }
  function showScenario(components:readonly AssumptionConfirmation[]) {
    const next=renderBaseline(review,components,resultFirst?'accepted':'developer',previewDisclosures);section.replaceWith(next);next.querySelector('h3')?.focus();
  }
  function showHypothetical(components:readonly AssumptionConfirmation[],years:readonly number[]) {
    return renderBaseline(review,components,'hypothetical',years.map(y=>`${y}: ${availableOffers.get(y)!.explanation}`));
  }
  if(scenario&&!resultFirst) {
    const warning=el('p',`Feltételes számítás: ${confirmedYears.join(', ')}. Az eredmény magasabb vagy alacsonyabb is lehet.`);warning.className='notice';section.append(warning,button('Vissza az automatikus tesztszámításhoz',()=>showScenario([])));
  }
  for(const entry of estimate.years) {
    const source=review.years.find(y=>y.year===entry.year);
    const inventory=source?annualProposalInventory(review,source):undefined;
    if(inventory)inventories.set(entry.year,inventory);
    const monthly=inventory?.get('monthly');
    if(monthly&&!entry.monthlyContributionFloor) {
      offerComponents(entry.year,monthlyFloorExplanation,monthly.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${monthlyFloorExplanation}`),button(`${entry.year}: havi járulékalap – feltételes számítás`,()=>showScenario([...confirmedComponents,...monthly.scopes.map(s=>confirmPreparationAssumption(review,s))])));
      continue;
    }
    if(entry.status!=='unavailable')continue;
    const mixedRegime=inventory?.get('mixed');
    if(mixedRegime) {
      const explanation='A külön közölt munkabér, megbízási, EFO- és EKHO-alapok nem azonos kifizetések (feltételezés). A munkaviszony napjait egyszer számoljuk.'+(mixedRegime.payload.trace.overlapDays?' Az egyidejű, külön kategóriájú elismert jogviszonyok mindegyikében keresetet feltételezünk; az átfedő napokat egyszer számoljuk. Az egyező közölt szolgálati idő nem igazolja önmagában a kereseti napokat.':'')+(mixedRegime.payload.trace.independentPeriods?.length?' A külön, pontosan egyező, elismert időszakokat keresettel fedezettnek feltételezzük. Az EKHO teljes összegszámítási szolgálati ideje és az EFO osztónapjai feltételezettek; a nem tartós megbízási összegszámítási időt a külön alapból számítjuk. Az EFO külön napjai nem növelik a történeti plafont; a más jogviszony által is fedezett napokat egyszer számoljuk.':'')+(mixedRegime.payload.trace.mandateBase>(mixedRegime.payload.trace.longTerm?.reduce((n,t)=>n+t.base,0)??0)?' A megbízás biztosítása, külön alapja és kifizetési éve feltételezett; a részletes levonás '+(entry.year<=2012?String(mixedRegime.payload.trace.mandateRateTenths!/10).replace('.',',')+'%':entry.year<2020?'17%':entry.year===2020?'július 1. előtt 17%, attól kezdve 18,5%':'18,5%')+'.'+(entry.year===2010?' A kifizetéseket január 10. utáninak feltételezzük.':'')+(entry.year<=2012?' A szokásos járulékrendet és a heti 36 órás mentesség hiányát feltételezzük.':'')+(entry.year===2020?' A közölt időszak szerinti kifizetést és a különleges átmeneti szabályok, kedvezmények hiányát külön feltételezzük.':'')+(entry.year===2026?' A rendes megbízási alap nem tartós jogviszonynak feltételezett.':''):'')+(mixedRegime.payload.trace.longTerm?.length?' A tartós megbízás közölt alapját teljes nyugdíjalapnak tekintjük, a havi alsó határ esetleges emelését már tartalmazónak feltételezzük. A külön elismert kereseti napjait nem arányosítjuk; a levonás 18,5%.':'')+(mixedRegime.payload.trace.efoBase?' Az EFO külön nettósítása nem igazolt; az egyszerűsített levonást használjuk.':'')+(mixedRegime.payload.trace.ekhoOriginalBase?' A közölt eredeti EKHO-alapot a 15%-os teljes EKHO alá tartozónak feltételezzük, '+(entry.year<=2007?'50%-át számítjuk be, feltételezett 4%-os':'61%-át számítjuk be, feltételezett 5,5%-os')+' levonással.':'')+(mixedRegime.payload.trace.historicalCeiling!==undefined?' A közös plafon ellenőrzésénél az EFO-alap nem számít bele; az EKHO eredeti alapjának '+(entry.year<=2007?'50%-át':'100%-át')+' vesszük figyelembe (feltételezett plafonelszámolás).':'')+(mixedRegime.payload.trace.assumedOrdinaryFloor?' A havi járulékalap-emelés hiányát is feltételezzük.':'');
      const disclosedExplanation=explanation+(mixedRegime.payload.trace.assumedOtherWorkRegime?' '+baselineAssumptions['confirmed-other-work-standard-mandate-regime']:'')+(mixedRegime.payload.trace.specialCrossRelationship?' '+specialCrossRelationshipExplanation:'')+(mixedRegime.payload.trace.specialAbsenceEnvelope?' '+specialAbsenceEnvelopeExplanation:'')+wageGroupDisclosure(mixedRegime.payload.trace)+(mixedRegime.payload.trace.sameWindowMandateGroups?' '+baselineAssumptions['confirmed-distinct-mandate-same-window']:'')+(mixedRegime.payload.trace.overlappingMandatePayments?' '+baselineAssumptions['confirmed-distinct-overlapping-mandate-payments']:'')+(mixedRegime.payload.trace.mandateWindowExcesses?.length?' '+baselineAssumptions['confirmed-mandate-reporting-window-ceiling']:'')+(mixedRegime.payload.trace.monthlyFloor?' '+mixedMonthlyFloorExplanation:'');
      offerComponents(entry.year,disclosedExplanation,mixedRegime.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${disclosedExplanation}`),button(`${entry.year}: vegyes keresetek feltételes számítása`,()=>showScenario([...confirmedComponents,...mixedRegime.scopes.map(s=>confirmPreparationAssumption(review,s))])));
      continue;
    }
    const composedEkho=inventory?.get('ekho');
    if(composedEkho) {
      const early=entry.year<=2007;
      const explanation=`A közölt összeget külön, eredeti 15%-os EKHO-alapnak feltételezzük; ${early?'50%-át':'61%-át'} számítjuk be, feltételezett ${early?'4':'5,5'}%-os levonással és közös adószámítással. Az átfedő napokat egyszer számoljuk, a szolgálati idő változatlan.`+(composedEkho.payload.trace.historicalCeiling!==undefined?` A ${early?'közölt eredeti alap felét':'teljes eredeti alapot'} és a munkabért a csökkentett közös járulékplafonhoz mérjük; rendes fizetési évet és teljes járulékrészt feltételezünk, a magánnyugdíjpénztári megoszlás és a tényleges plafonelszámolás nem igazolt.`:'')+(composedEkho.payload.trace.independentService?.length?' A külön, teljesen elismert EKHO-időszak minden napjára keresetet és teljes összegszámítási szolgálati időt feltételezünk; az átszámított alap eléri az időszaki minimálbért.':'')+(composedEkho.payload.trace.independentService?.some(t=>t.overlapDays>0)?' Az átfedés minden napján mindkét jogviszonyban keresetet feltételezünk; csak a munkabérrel nem fedett EKHO-napok növelik az osztószámot.':'')+(composedEkho.payload.trace.overlapDays?' Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.':'')+(composedEkho.payload.trace.assumedOrdinaryFloor?' A munkaviszony havi járulékalap-emelésének hiánya külön feltételezés.':'');
      const disclosed=explanation+(composedEkho.payload.trace.bonusService?' '+bonusServiceExplanation:'')+(composedEkho.payload.trace.specialCrossRelationship?' '+specialCrossRelationshipExplanation:'')+(composedEkho.payload.trace.specialAbsenceEnvelope?' '+specialAbsenceEnvelopeExplanation:'')+(composedEkho.payload.trace.sameWindowGroups?' '+(composedEkho.payload.trace.recognitionPreservedLeaveDays?sameWindowWageExplanation.replace('csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk','az elismert teljes időszak minimálbérét is vizsgáljuk'):sameWindowWageExplanation):'')+wageAbsenceDisclosure(composedEkho.payload.trace)+recognitionPreservationDisclosure(composedEkho.payload.trace.recognitionPreservedLeaveDays)+(composedEkho.payload.trace.assumedUnidentifiedAbsenceDays?' '+unidentifiedAbsenceExplanation:'')+(composedEkho.payload.trace.monthlyFloor?' '+mixedMonthlyFloorExplanation:'');
      offerComponents(entry.year,disclosed,composedEkho.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${disclosed}`),button(`${entry.year}: EKHO feltételes számítása`,()=>showScenario([...confirmedComponents,...composedEkho.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const taxableEfo=inventory?.get('taxableUnemploymentEfo');
    if(taxableEfo) {
      const explanation=baselineAssumptions['confirmed-taxable-unemployment-efo-research']+(taxableEfo.payload.trace.monthlyFloorAssumed?' A havi járulékalap-emelés hiánya külön feltételezés.':'');
      offerComponents(entry.year,explanation,taxableEfo.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${explanation}`),button(`${entry.year}: EFO és munkanélküli ellátás – kutatási számítás`,()=>showScenario([...confirmedComponents,...taxableEfo.scopes.map(s=>confirmPreparationAssumption(review,s))])));
      continue;
    }
    const composedEfo=inventory?.get('efo');
    if(composedEfo) {
      const explanation='A közölt EFO-alapokat külön kifizetéseknek tekintjük és beszámítjuk; az átfedő napokat egyszer számoljuk. Az EFO külön nettósítása nem igazolt, ezért az egyszerűsített éves levonást használjuk.'+(composedEfo.payload.trace.additionalEfoDays?' A munkaviszonyon kívüli, külön elismert EFO-napokat külön feltételezésként osztónapnak tekintjük; a szolgálati időt nem növeljük és nem arányosítjuk.':'')+(composedEfo.payload.trace.historicalCeiling?' Az EFO-alap és a külön EFO-napok nem részei a munkaviszony feltételezett történeti járulékplafonjának.':'')+(composedEfo.payload.trace.assumedOrdinaryFloor?' A munkaviszony havi járulékalapjának emelését külön feltételezésként kizárjuk.':'');
      const disclosed=explanation+wageGroupDisclosure(composedEfo.payload.trace)+(composedEfo.payload.trace.monthlyFloor?' '+mixedMonthlyFloorExplanation:'');
      offerComponents(entry.year,disclosed,composedEfo.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${disclosed}`),button(`${entry.year}: EFO feltételes számítása`,()=>showScenario([...confirmedComponents,...composedEfo.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const wageGroup=inventory?.get('wage');
    if(wageGroup) {
      const explanation='Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek; az egyező biztosítási időszakok napjait egyszer számoljuk. A levonások és a teljes összegszámítási szolgálati idő feltételezettek.'+(wageGroup.payload.trace.annualLimit!==null?' A történeti közös plafon elszámolása feltételezett.':'')+(wageGroup.payload.trace.assumedOrdinaryFloor?' A havi járulékalap-emelés hiánya külön feltételezés.':'')+(wageGroup.payload.trace.sameWindowGroups?' '+sameWindowWageExplanation:'')+wageAbsenceDisclosure(wageGroup.payload.trace)+(wageGroup.payload.trace.assumedUnidentifiedAbsenceDays?' '+unidentifiedAbsenceExplanation:'');
      offerComponents(entry.year,explanation,wageGroup.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${explanation}`),button(`${entry.year}: átfedő munkabérek – külön kifizetések`,()=>showScenario([...confirmedComponents,...wageGroup.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const composedMandate=inventory?.get('mandate');
    if(composedMandate) {
      const explanation=composedMandate.payload.trace.excludedSecondaryBase!==undefined?`A munkaviszonyt teljes törvényes munkaidős főfoglalkozásnak feltételezzük; az átfedő megbízás ${number.format(composedMandate.payload.trace.excludedSecondaryBase)} Ft alapját nem számítjuk be. A munkaidő és a jogviszony besorolása nem igazolt. Az átfedő napokat egyszer számoljuk. A beszámított kereset történeti levonása és plafonelszámolása feltételezett.${composedMandate.payload.trace.mandateBase?' A külön, nem átfedő megbízás alapját főfoglalkozásként beszámítjuk, feltételezett 10%-os levonással.':''}`:'A közölt megbízási alapot külön biztosított kifizetésnek feltételezzük. A biztosítás, a kifizetés éve és a mentességek hiánya nem igazolt. Az átfedő napokat egyszer számoljuk.'+(composedMandate.payload.trace.pre1997Primary?' A külön, nem átfedő jogviszonyokat főfoglalkozásnak feltételezzük; az elismert napokat nem arányosítjuk.':composedMandate.payload.trace.independentService?' A külön elismert megbízás osztónapjait és minimálbér-arányos szolgálati idejét külön feltételezéssel számítjuk.':'')+(entry.year<=2012?(composedMandate.payload.trace.historicalCeiling===undefined?' Az érintett időszakban nincs általános járulékplafon.':` A közös plafon ${number.format(composedMandate.payload.trace.historicalCeiling)} Ft; a plafonelszámolás nem igazolt.`)+` A részletes megbízási levonás feltételezetten ${composedMandate.payload.trace.rateTenths/10}%.`+(composedMandate.payload.trace.pre1997Primary?'':' A heti 36 órás mentesség nem igazolt.')+(entry.year===2010?' A megbízási kifizetéseket január 10. utáninak feltételezzük.':''):entry.year<2020?' A részletes levonás 17%.':entry.year===2020?' A július előtti külön alapra 17%, a többi alapra 18,5%; az időbeli besorolás feltételezett.':' A szokásos levonás 18,5%.')+(composedMandate.payload.trace.longTerm?' A külön tartós megbízás közölt alapját teljes nyugdíjalapnak feltételezzük, az alsó határral együtt. Havi bontást és kivételeket nem igazolunk; a tartós megbízás elismert kereseti napjait nem arányosítjuk.'+(composedMandate.payload.trace.mandateBase>composedMandate.payload.trace.longTerm.reduce((n,t)=>n+t.base,0)?' A többi megbízási címkét szokásos jogviszonynak feltételezzük.':''):entry.year===2026?' A megbízási címkét nem tartós jogviszonynak feltételezzük.':'')+(composedMandate.payload.trace.wageOverlapDays?' Az átfedő munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.':'')+(composedMandate.payload.trace.assumedOrdinaryFloor?' A munkaviszony havi alsó határ miatti többletalap hiánya külön feltételezés.':'');
      const disclosedExplanation=explanation+(composedMandate.payload.trace.assumedOtherWorkRegime?' '+baselineAssumptions['confirmed-other-work-standard-mandate-regime']:'')+(composedMandate.payload.trace.specialCrossRelationship?' '+specialCrossRelationshipExplanation:'')+(composedMandate.payload.trace.specialAbsenceEnvelope?' '+specialAbsenceEnvelopeExplanation:'')+(composedMandate.payload.trace.sameWindowGroups?' '+sameWindowWageExplanation:'')+wageAbsenceDisclosure(composedMandate.payload.trace)+recognitionDeficitDisclosure(composedMandate.payload.trace.unexplainedExcludedDays)+pooledMandateDisclosure(composedMandate.payload.trace.pooledService)+(composedMandate.payload.trace.assumedUnidentifiedAbsenceDays?' '+unidentifiedAbsenceExplanation:'')+(composedMandate.payload.trace.sameWindowMandateGroups?' '+baselineAssumptions['confirmed-distinct-mandate-same-window']:'')+(composedMandate.payload.trace.overlappingMandatePayments?' '+baselineAssumptions['confirmed-distinct-overlapping-mandate-payments']:'')+(composedMandate.payload.trace.mandateWindowExcesses?.length?' '+baselineAssumptions['confirmed-mandate-reporting-window-ceiling']:'')+(composedMandate.payload.trace.monthlyFloor?' '+mixedMonthlyFloorExplanation:'');
      offerComponents(entry.year,disclosedExplanation,composedMandate.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${disclosedExplanation}`),button(`${entry.year}: megbízás feltételes számítása`,()=>showScenario([...confirmedComponents,...composedMandate.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const absence=inventory?.get('absence');
    const cappedScope=absence?.scopes[0];
    if(cappedScope) {
      const explanation=cappedScope.rule===unidentifiedAbsenceRule?unidentifiedAbsenceExplanation+' A közölt munkabért és jutalmat teljes beszámítható alapnak feltételezzük, a csökkentett közös plafont ellenőrizzük.':cappedScope.rule==='modern-ordinary-absence'?'A közölt kereset teljes beszámítható alap. A távolléti napokat az osztónapokból levonjuk. Ha a havi adatok hiányoznak, feltételezzük, hogy a járulékfizetési alsó határ nem növeli a közölt alapot; a havi elszámolás nem igazolt.':cappedScope.rule==='transition-ordinary-absence'?'A közölt munkabér és jutalom beszámítható alap; a távollét járulékalap nélküli idő. Az egyes plafonrészekhez tartozó lehetséges legnagyobb összeg belefér az adott határba; a havi kifizetések nem igazoltak. A szolgálati idő változatlan.':'A közölt munkabér és jutalom teljes beszámítható alap; a távollét járulékalap nélküli idő. Az összesített kereset nem haladja meg az együttes járulékfizetési napok alapján csökkentett éves plafont. Az elismert szolgálati idő változatlan; a történeti kivételek nem igazoltak.';
      offerComponents(entry.year,explanation,[cappedScope]);
      scenarioActions.append(el('p',`${entry.year}: ${explanation}`),button(cappedScope.rule===unidentifiedAbsenceRule?`${entry.year}: nem azonosított távollét – feltételes számítás`:cappedScope.rule==='modern-ordinary-absence'?`${entry.year}: távollét és járulékalap – feltételes számítás`:`${entry.year}: távollét és történeti plafon – feltételes számítás`,()=>showScenario([...confirmedComponents,confirmPreparationAssumption(review,cappedScope)])));
    }
    const jenyi=inventory?.get('jenyi');
    if(jenyi) {
      const explanation='A JENYI keresetet és jutalmat főfoglalkozású munkabérnek, a táppénzes napokat kereset nélkülinek tekintjük. Az elismert szolgálati idő nem változik; a csökkentett történeti plafon feltételezett. Részleges januári vagy februári hónapnál szigorúbb összesített plafonellenőrzést használunk; a havi elszámolás nem ismert. A közölt befizetett járulék csak ellenőrző adat; a számított levonás mindkét módban feltételesen 12%. Plafont meghaladó keresetnél nincs automatikus csökkentés.';
      offerComponents(entry.year,explanation,jenyi.scopes);
      scenarioActions.append(el('p',`1993: ${explanation}`),button('1993: JENYI és táppénz feltételes számítása',()=>showScenario([...confirmedComponents,...jenyi.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const cooperative=inventory?.get('cooperative');
    if(cooperative) {
      const explanation='Az egyező szövetkezeti keresetet és járulékalapot egyszer számoljuk; a közölt 6%-os nyugdíjjárulék csak ellenőrző adat, nem a számított levonás. Az elismert napokat osztónapnak tekintjük, a szolgálati idő változatlan. A 11,5%-os egyszerűsített levonás, a kifizetés éve, a beszámíthatóság és a plafonelszámolás feltételezett; a jogviszony pontos típusa ismeretlen.';
      offerComponents(entry.year,explanation,cooperative.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${explanation}`),button(`${entry.year}: szövetkezeti kereset – feltételes teszt`,()=>showScenario([...confirmedComponents,...cooperative.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const sequential=inventory?.get('sequential');
    if(sequential) {
      const explanation='A közölt JENYI és JEL kereseteket főfoglalkozású jövedelemnek feltételezzük, külön kereseti időszakokkal és plafonokkal. Az egyszerűsített levonás 11,5%, a részletes módban a JEL alapra feltételesen 10%. A nem lefedett elismert napok keresete ismeretlen: nincs hozzájuk számított kereset, osztónap vagy plafonkeret. A közölt befizetett járulék nem igazolja a számított levonást.';
      offerComponents(entry.year,explanation,sequential.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${explanation}`),button('1996: JENYI / JEL – feltételes teszt',()=>showScenario([...confirmedComponents,...sequential.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const mixed1998=inventory?.get('mixed1998');
    if(mixed1998) {
      const explanation='A közölt megbízási alapot külön biztosítási sor hiányában beszámíthatónak feltételezzük. A GYES összegét és napjait kihagyjuk az átlagból, az elismert szolgálati idő megmarad. A munkabér és a megbízás közös plafonját a munkabéres napok alapján számítjuk. Plafon miatti csökkentés esetén annak megoszlása ismeretlen, ezért a részletes levonás és a GYES beszámítási kutatási változata nem alkalmazható. A tényleges biztosítás és plafonelszámolás nem igazolt.';
      offerComponents(entry.year,explanation,mixed1998.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${explanation}`),button('1998: munkabér / megbízás / GYES – feltételes teszt',()=>showScenario([...confirmedComponents,...mixed1998.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const historicalUnemployment=inventory?.get('historicalUnemployment');
    if(historicalUnemployment) {
      const payload=historicalUnemployment.payload;
      const explanation=payload.continuationHypothesis?`${baselineAssumptions['confirmed-historical-unemployment-continuity']} A megerősítés a ${entry.year} és ${entry.year+1}. év érintett forrássoraira vonatkozik.${payload.jenyiResearch?.missingBenefitDays?' Hiányzó pénzügyi sor: az ellátási összeg ismeretlen, nem nulla.':''}`:baselineAssumptions['confirmed-historical-unemployment-exclusion'];
      offerComponents(entry.year,explanation,historicalUnemployment.scopes);
      scenarioActions.append(el('p',`${entry.year}: ${explanation}`),button(`${entry.year}: ${payload.continuationHypothesis?'JENYI és éven átnyúló ellátás – kutatási számítás':'munkabér és munkanélküli ellátás – feltételes számítás'}`,()=>showScenario([...confirmedComponents,...historicalUnemployment.scopes.map(s=>confirmPreparationAssumption(review,s))])));
    }
    const missing=inventory?.get('missing');
    if(!missing)continue;
    offerComponents(entry.year,'A hiányzó kereset összege ismeretlen; csak az ismert keresetekkel és osztónapokkal számolunk. Az elismert szolgálati idő megmarad.',missing.scopes);
    scenarioActions.append(button(`${entry.year}: igazolhatatlan kereset – feltételes teszt`,()=>{
      if(window.confirm(`${entry.year}: a kereseti adatok nem állnak rendelkezésre, és a beszerzésük sem lehetséges? A feltételes teszt csak az ismert kereseteket és azok osztónapjait használja. Ez nem igazolt nulla kereset és nem hivatalos számítás; az eredmény magasabb vagy alacsonyabb is lehet.`))
        showScenario([...confirmedComponents,...missing.scopes.map(s=>confirmPreparationAssumption(review,s))]);
    }));
  }
  const calculationDetails=el('details');calculationDetails.className='pdf-calculation-details';calculationDetails.append(el('summary','Részletes számítás – éves adatok és feltételezések'));
  const expert=el('details');expert.className='pdf-expert-details';expert.append(el('summary','Szakértői nézet – kutatási diagnosztika'));
  if(estimate.status==='calculated') {
    const result=estimate.result.simplified;
    const amount=el('p',`${number.format(result.final)} Ft`);amount.className='amount';
    const comparison=el('div');comparison.className='pdf-estimate-comparison';
    const simplifiedPanel=el('div'),detailedPanel=el('div');
    const comparisonDetails=el('details');comparisonDetails.className='pdf-amount-details';
    comparisonDetails.append(el('summary','Részletes összehasonlítás'),detailedPanel);
    if(resultFirst&&scenario) {
      const notice=el('p',hypothetical?'Feltételes előnézet – a feltételezéseket nem tekintjük elfogadottnak vagy igazoltnak.':'Feltételes számítás – a feltételezések nem igazolt történeti tények.');notice.className='notice';section.append(notice);
    }
    if(resultFirst)comparison.className+=' pdf-result-first-comparison';
    simplifiedPanel.append(el('h4','Egyszerűsített számítás'),el('p','Havi tesztösszeg'),amount,renderResultQualifications(estimate.qualifications,'simplified',resultFirst));
    detailedPanel.append(el('h4',scenario?'Feltételes részletes összehasonlítás':'Részletes számítás'));
    comparison.append(simplifiedPanel,resultFirst?detailedPanel:comparisonDetails);section.append(comparison);
    const amountDays=estimate.amountServiceDays;
    const reduction=estimate.serviceDays-amountDays;
    section.append(el('p',`A nyugdíj összegéhez számított szolgálati idő: ${Math.floor(amountDays/365)} év ${amountDays%365} nap.`));
    calculationDetails.append(el('p',`Feltételezett arányos szolgálatiidő-csökkentés: ${number.format(reduction)} nap.`));
    const audit=el('details');audit.append(el('summary','Az egyszerűsített számítás pontos bemenete és éves eredményei'));
    const end=new Date(Date.parse(review.start)-86400000).toISOString().slice(0,10);
    audit.append(el('p',`Kereseti időszak vége: ${end}; az összeghez figyelembe vett teljes szolgálati évek: ${result.serviceYears}; szorzó: ${number.format(result.percent)}%.`),
      el('p',`Összes valorizált kereset: ${number.format(result.total)} Ft; osztónap: ${number.format(result.days)}; havi átlag: ${number.format(result.monthly)} Ft; degresszált átlag: ${number.format(result.degressed)} Ft.`),
      el('p','Csak a számításban ténylegesen szereplő kereseti sorok. A hiányzó vagy kizárt évek nem igazolt nulla keresetű évek. Az adatok helyben maradnak; ne ossza meg a személyes kereseti adatokat.'));
    const rows=baselineAuditRows(estimate)!;
    if(rows.some(r=>r.year===1992))audit.append(el('p','1992: az itt látható éves összeg nem osztható fel automatikusan a hivatalos kalkulátor január–februári és március–decemberi sorára.'));
    const scroll=el('div');scroll.className='table-scroll';
    const table=el('table');const head=el('thead'),headers=el('tr');
    for(const label of ['Év','Rendszeres (Ft)','Jutalom (Ft)','Adómentes (Ft)','Osztónap','Beszámított bruttó (Ft)','Nettó (Ft)','Valorizált (Ft)']) {
      const th=el('th',label);th.scope='col';headers.append(th);
    }
    head.append(headers);table.append(head);
    const body=el('tbody');
    for(const r of rows) {
      const tr=el('tr'),year=el('th',String(r.year));year.scope='row';tr.append(year);
      for(const value of [r.regular,r.bonus,r.exempt,r.days,r.eligibleGross,r.net,r.valorised])tr.append(el('td',number.format(value)));
      body.append(tr);
    }
    table.append(body);scroll.append(table);audit.append(scroll);calculationDetails.append(audit);
    const detailed=estimate.result.detailed;
    if(detailed.status==='calculated'||detailed.status==='conditional-calculated') {
      const detailedAmount=el('p',`${number.format(detailed.calculation.final)} Ft`);detailedAmount.className='amount';
      detailedPanel.append(el('p','Havi tesztösszeg (feltételezéssel)'),detailedAmount,renderResultQualifications(estimate.qualifications,'detailed',resultFirst),el('p',`Eltérés az egyszerűsített tesztszámítástól: ${detailed.difference>0?'+':''}${number.format(detailed.difference)} Ft/hó.`));
      const refinements=el('details');refinements.append(el('summary','Részletes mód: feltételezések és éves eltérések'));
      const fallbackCount=detailed.years.filter(y=>y.status==='simplified').length;
      refinements.append(el('p',`${fallbackCount} kereseti évben az egyszerűsített adatokat és szabályokat tartjuk meg.`));
      if(detailed.status==='conditional-calculated') {
        refinements.append(el('p','Csak a már támogatott kereseti finomításokkal végzett részleges teszt. A kiválasztott feltételezések, a szolgálati idő és az ellátások kizárása változatlan; ez nem teljes részletes nyugdíjszámítás.'));
        if(detailed.deferredBenefitYears.length) detailedPanel.append(el('p','Részleges teszt: az ellátások kedvezőbb beszámítása még nem teljes.'));
        if(detailed.deferredBenefitYears.length) refinements.append(el('p',`Kedvezőbb ellátásszámítás még nem készült: ${detailed.deferredBenefitYears.join(', ')}. Az ellátások összege és napjai továbbra sem szerepelnek az átlagban.`));
        if(detailed.benefitUpperBound) {
          const bound=detailed.benefitUpperBound, research=el('details');
          research.append(el('summary','Ellátások – matematikai felső korlát (kutatási teszt)'),
            el('p',`Ellátások nélkül a havi átlagkereset ${number.format(bound.baselineMonthly)} Ft. Feltételezzük, hogy a közölt alap teljes bruttó összeg és az évhez tartozik; az érintett év teljes keresetét levonás nélkül számítjuk. Ez nem nettó becslés vagy jogi csoportosítás.`));
          const list=el('ul');
          for(const row of bound.annual)list.append(el('li',`${row.year}: ${row.bound?`havi átlag felső korlátja ${number.format(row.bound.monthlyUpper)} Ft (+${row.additionalDays} osztónap); ${row.bound.status==='cannot-improve'?'az egész éves változat önmagában nem növelheti az átlagot':'nem eldönthető'}`:`hiányos alap vagy tisztázatlan plafon (+${row.additionalDays} osztónap); ha az egész éves beszámítható bruttó legfeljebb ${number.format(row.grossThreshold)} Ft, az éves változat önmagában nem növelheti az átlagot (nem igazolt összeg vagy jogszabályi plafon)`}.`));
          research.append(list,el('p',bound.all?`Minden felsorolt év együttes változata: legfeljebb ${number.format(bound.all.monthlyUpper)} Ft havi átlag; ${bound.all.status==='cannot-improve'?'ebben a feltételezett csoportban a beszámítás nem növelheti az átlagot':'nem eldönthető'}.`:'Az együttes változat hiányos adatok miatt nem határolható.'));
          if(bound.unresolved) {
            if(bound.knownOnly)research.append(el('p',`Csak a teljes felső korlátú évek együttes változata: legfeljebb ${number.format(bound.knownOnly.monthlyUpper)} Ft havi átlag; ${bound.knownOnly.status==='cannot-improve'?'nem növelheti az átlagot':'nem eldönthető'}. Ez nem jogi csoportosítás.`));
            const missing=bound.unresolved;
            research.append(el('p',`A hiányos évek (${missing.years.join(', ')}, +${missing.additionalDays} osztónap) teljes beszámított, valorizált éves nettó összegeire együtt: ${missing.maxCombinedIncludedValorised===null?'a már ismert felső korlátok mellett nincs nemnegatív elegendő határ':`legfeljebb ${number.format(missing.maxCombinedIncludedValorised)} Ft esetén a teljes változat biztosan nem növelheti az átlagot`}. Ez matematikai küszöb, nem becsült ellátásösszeg.`));
          }
          if(bound.contributionOnly) {
            const tight=bound.contributionOnly;
            const stage=el('details');stage.append(el('summary','Szorosabb felső korlát – történeti járuléklevonással'),
              el('p','Csak az egyeztetett 1998–2000. évi GYES-változatoknál alkalmazzuk a kutatási járuléklevonást (a kapcsolódó kereset feltételezett járulékaival együtt); képzett adót nem vonunk le. A többi év felső korlátja változatlan. Az eredmény a járulék-, folyósítási év- és plafonfeltételezésektől függ.'));
            const items=el('ul');
            for(const row of tight.annual)if(row.afterContributionsUpper!==undefined&&row.bound)items.append(el('li',`${row.year}: teljes éves járulékcsökkentett felső korlát ${number.format(row.afterContributionsUpper)} Ft; havi átlag legfeljebb ${number.format(row.bound.monthlyUpper)} Ft; ${row.bound.status==='cannot-improve'?'nem növelheti az átlagot':'nem eldönthető'}.`));
            stage.append(items);
            if(tight.knownOnly)stage.append(el('p',`A határolható évek együtt: legfeljebb ${number.format(tight.knownOnly.monthlyUpper)} Ft havi átlag; ${tight.knownOnly.status==='cannot-improve'?'nem növelheti az átlagot':'nem eldönthető'}.`));
            if(tight.unresolved)stage.append(el('p',`A továbbra is hiányos évek (${tight.unresolved.years.join(', ')}) együttes valorizált nettó küszöbe: ${tight.unresolved.maxCombinedIncludedValorised===null?'nincs nemnegatív elegendő határ':`${number.format(tight.unresolved.maxCombinedIncludedValorised)} Ft`}. A hiányzó összegeket továbbra sem becsüljük.`));
            research.append(stage);
          }
          if(bound.familyScenarios.length) {
            const groups=el('details');groups.append(el('summary','Ellátáscsoportok külön – matematikai kutatási változatok'),
              el('p','Külön vizsgáljuk a munkanélküliségi és a gyermekgondozási évek teljes éves változatait, mindig az eredeti, ellátások nélküli átlaghoz képest. Ez nem igazolt jogi csoportosítás, nem választunk kedvezőbb részhalmazt. Az egyik csoport tartaléka itt nem használható fel a másikhoz.'));
            const items=el('ul');
            for(const group of bound.familyScenarios) {
              const item=el('li',`${group.family==='childcare'?'Gyermekgondozási':'Munkanélküliségi'} ellátások (${group.years.join(', ')}):`);
              for(const [label,b,single] of [['Bruttó felső korlát',group.gross,group.grossSingleMissing],['Járulékcsökkentett felső korlát (feltételes)',group.contribution,group.contributionSingleMissing]] as const) {
                if(!b)continue;
                item.append(el('p',`${label}: ${b.all?`legfeljebb ${number.format(b.all.monthlyUpper)} Ft havi átlag; ${b.all.status==='cannot-improve'?'nem növelheti az átlagot':'nem eldönthető'}`:'a teljes csoport nem határolható'}.`));
                if(b.unresolved)item.append(el('p',`Hiányos évek (${b.unresolved.years.join(', ')}, +${b.unresolved.additionalDays} osztónap) teljes éves valorizált nettó küszöbe együtt: ${b.unresolved.maxCombinedIncludedValorised===null?'nincs nemnegatív elegendő határ':`${number.format(b.unresolved.maxCombinedIncludedValorised)} Ft`}.`));
                if(single)item.append(el('p',`${single.year}: ha a teljes éves beszámítható bruttó legfeljebb ${number.format(single.grossThreshold)} Ft, e csoport beszámítása nem növelheti az átlagot (nem becsült összeg vagy jogszabályi plafon).`));
                if(single?.remaining) {
                  const r=single.remaining;
                  item.append(el('p',`Közölt alap: ${number.format(r.knownGross)} Ft; hiányzó vagy nulla alapú napok: ${r.missingDays}. ${r.grossThreshold===null?'A közölt alap már meghaladja a csoport éves küszöbét; nem eldönthető.':`Ha a közölt alap a lefedett időszak teljes bruttó összege, a fennmaradó bruttó legfeljebb ${number.format(r.grossThreshold)} Ft (${number.format(r.dailyGrossThreshold!)} Ft/hiányzó nap közös határ esetén) lehet ahhoz, hogy e csoport beszámítása ne növelhesse az átlagot.`} A napi határ nem igazolt folyósítási összeg vagy jogszabályi plafon.`));
                }
                if(single?.taxable1997GrossThreshold!==undefined)item.append(el('p',`Feltételes 1997. évi GYED-adóteszt: ha a teljes éves összeg adóköteles, és a beszámítható bruttó legfeljebb ${number.format(single.taxable1997GrossThreshold)} Ft, e csoport beszámítása járuléklevonás nélkül, a legnagyobb képzett adójóváírással sem növelheti az átlagot. Az adóbesorolás és a tényleges bruttó felső határ még nem igazolt.`));
                if(single?.taxable1997Remaining) {
                  const r=single.taxable1997Remaining;
                  item.append(el('p',`Feltételes adóteszt a hiányzó 1997. évi GYED-re: ${r.grossThreshold===null?'A közölt alap már meghaladja az adóteszt éves küszöbét; nem eldönthető.':`a fennmaradó bruttó legfeljebb ${number.format(r.grossThreshold)} Ft (${number.format(r.dailyGrossThreshold!)} Ft/hiányzó nap közös határ esetén).`} Csak ha a közölt alap teljes bruttó a lefedett időszakra, minden összeg az adott évben adóköteles, és a hiányzó napokra esik az összes többi kifizetés. Az éves képzett adót együttesen számítjuk; ez nem becsült összeg vagy jogszabályi plafon.`));
                }
                if(single?.taxable1997DailyGrossThreshold!==undefined&&single.taxable1997DailyBaseThreshold!==undefined)item.append(el('p',`Napi matematikai küszöb (csak 365 napi kifizetés, egyéb vagy utólagos összeg nélkül): ${number.format(single.taxable1997DailyGrossThreshold)} Ft bruttó ellátás/nap; 75%-os mértékkel, egész forintra felfelé kerekített napi ellátással ${number.format(single.taxable1997DailyBaseThreshold)} Ft napi kereseti alap. Ezek nem igazolt jogszabályi maximumok.`));
              }
              items.append(item);
            }
            groups.append(items);research.append(groups);
          }
          if(bound.financialCoverage.length) {
            const coverage=el('details');coverage.append(el('summary','Ellátások – közölt és hiányzó pénzügyi adatok'),
              el('p','Az egyeztetett történeti ellátási időszakok nyilvántartási adatai. A közölt járulékalap nem feltétlenül a teljes bruttó ellátás; a közölt járulékot nem vonjuk le automatikusan: a Tny. 22. § (6)–(7) a kifizetéskori jogszabályok szerinti számított járulékot írja elő. A napok a sorok időszakát jelzik, nem igazolt folyósítási napokat. Üres vagy nulla alap nem bizonyít nulla ellátást.'));
            const items=el('ul');
            for(const c of bound.financialCoverage) {
              const item=el('li',`${c.year}: ${c.days} elismert nap; pénzügyi sorral lefedett ${c.recordDays}, pozitív alappal lefedett ${c.baseDays}, hiányzó vagy nulla alapú ${c.missingDays} nap. Közölt alap: ${c.baseDays?number.format(c.knownGross)+' Ft':'nincs pozitív adat'}. Közölt nyugdíjcélú járulék: ${c.recordedContribution===null?'nincs adat':number.format(c.recordedContribution)+' Ft ('+c.contributionDays+' nap)'}.`);
              if(c.missingDays&&c.baseDays) item.append(el('p',c.remainingGrossThreshold===null?'A közölt alap már meghaladja az éves bruttó küszöböt; nem eldönthető.':`Ha a közölt alap a lefedett időszak teljes bruttó összege, a fennmaradó éves bruttó legfeljebb ${number.format(c.remainingGrossThreshold)} Ft lehet (${number.format(c.remainingDailyGrossThreshold!)} Ft/hiányzó nap közös határ esetén) ahhoz, hogy az éves változat levonás nélkül se növelhesse az átlagot.`));
              items.append(item);
            }
            coverage.append(items);
            if(bound.financialCoverage.some(c=>c.contributionObservations.length)) {
              const observations=el('details');observations.append(el('summary','Közölt járulék és alap aránya – pénzügyi soronként'),
                el('p','Csak az azonos sorban szereplő pozitív alap és számszerű járulék hányadosa. Nem igazolt jogszabályi mérték, nem minősíti át a jogcímet és nem módosítja a levonást. A kerekítés és a történeti adatszolgáltatás eltérést okozhat.'));
              const entries=el('ul');
              for(const c of bound.financialCoverage)for(const o of c.contributionObservations)entries.append(el('li',`${o.start} – ${o.end}: ${benefitLabels[o.kind]}, ${number.format(o.contribution)} / ${number.format(o.base)} Ft ≈ ${observedPercent.format(o.ratio)}.`));
              observations.append(entries);coverage.append(observations);
            }
            if(bound.financialCoverage.some(c=>c.missingIntervals.length)) {
              const gaps=el('details');gaps.append(el('summary','Tisztázandó ellátási időszakok – pontos dátumok'),
                el('p','Csak az egyeztetett, elismert időszakok pénzügyi sorainak hiányait mutatjuk. A dátumok nem bizonyítják a folyósítás napjait vagy az ellátás összegét. A hiányzó adat adategyeztetéssel, illetve korabeli okirattal tisztázható (Tny. 43. § (3), 96/B. §). A minimálbérrel pótlás nem automatikus (Tny. 22. § (4)–(5)); az ellátások kedvezőbb beszámítását továbbra sem igazoltuk. Nem szükséges a kalkulátorhoz régi béradatokat rekonstruálni.'));
              const periods=el('ul'),reasons={'no-financial-row':'nincs pénzügyi sor','empty-base':'üres járulékalap','zero-base':'nulla közölt járulékalap'};
              for(const c of bound.financialCoverage)for(const gap of c.missingIntervals)periods.append(el('li',`${gap.start} – ${gap.end} (${gap.days} nap): ${reasons[gap.reason]}.`));
              gaps.append(periods);coverage.append(gaps);
            }
            const u=bound.earlyUnemploymentRemainingThreshold;
            if(u)coverage.append(el('p',`Munkanélküliségi csoport (${u.years.join(', ')}), ${u.missingDays} hiányzó vagy nulla alapú nap: ${u.dailyGrossThreshold===null?'a közölt alapok mellett már nulla további bruttó sem elegendő a teszthez':`közös fennmaradó bruttó küszöb ${number.format(u.dailyGrossThreshold)} Ft/nap, ha a közölt alapok teljesek a lefedett időszakokra és az összes többi bruttó ezen a határon belül marad`}. Nem becsült összeg, nem jogszabályi plafon.`));
            const tax=bound.earlyUnemploymentTaxThreshold;
            if(tax)coverage.append(el('p',`Feltételes 1991. évi adóteszt (${tax.years.join(', ')}): ${tax.dailyGrossThreshold===null?'a közölt alapok mellett már nulla további bruttó sem elegendő':`közös fennmaradó bruttó küszöb ${number.format(tax.dailyGrossThreshold)} Ft/hiányzó nap`}. Csak ha az 1991. évi teljes ellátás adóköteles, a közölt alapok teljesek a lefedett időszakokra, a folyósítási év és napok megfelelnek a feltételezésnek, és minden további bruttó a küszöbön belül marad, a feltételezett csoport beszámítása nem növelheti az átlagot. Járulékot nem vonunk le; csak 1991-re számítunk óvatos képzett adót (3000 Ft éves kedvezménnyel). Nem jogszabályi plafon, nem becslés.`));
            const tax1992=bound.earlyUnemploymentTax1992Threshold;
            if(tax1992)coverage.append(el('p',`Feltételes ${tax?'1991–1992.':'1992.'} évi adóteszt (${tax1992.years.join(', ')}): ${tax1992.dailyGrossThreshold===null?'a közölt alapok mellett már nulla további bruttó sem elegendő':`közös fennmaradó bruttó küszöb ${number.format(tax1992.dailyGrossThreshold)} Ft/hiányzó nap`}. Csak teljes adóköteles ellátás, teljes közölt alapok, megfelelő folyósítási év és napok, valamint a küszöbön belüli további bruttó esetén. 1992-re 366 napos évesítéssel számítunk képzett adót, járuléklevonás nélkül; ${tax?'1991-re a fenti óvatos adótesztet használjuk.':'a többi évben a teljes bruttót használjuk.'} Nem igazolt jogi csoportosítás, jogszabályi plafon vagy becslés.`));
            research.append(coverage);
          }
          if(bound.earlyUnemploymentDailyThreshold) {
            const u=bound.earlyUnemploymentDailyThreshold;
            const daily=el('details');daily.append(el('summary','Történeti munkanélküli ellátások – közös napi küszöb'),
              el('p',`${u.years.join(', ')}: ha az egyes évek teljes beszámítható bruttó összege nem haladja meg az adott év többlet-osztónapjainak és a közös ${number.format(u.dailyGrossThreshold)} Ft/nap határnak a szorzatát, a feltételezett munkanélküliségi csoport levonások nélkül sem növelheti az átlagot.`),
              el('p',`A napi határ harmincszorosa ${number.format(u.dailyGrossThreshold*30)} Ft. Ez nem igazolt havi ellátás, jogszabályi plafon vagy munkajogi átlagkereset. A folyósítási napok és év, az esetleges utólagos kifizetések és a jogi csoportosítás ellenőrzendők. A korábbi nyugdíjnyilvántartási keresetből nem állapítjuk meg az ellátás összegét.`));
            research.append(daily);
          }
          research.append(el('p',bound.wholeYearSubsetStatus==='cannot-improve'?
            'A teljes éves változatok külön-külön sem növelhetik az átlagot a megadott feltételek mellett, ezért ezek bármely egyesítése sem. Ez nem igazolja az éven belüli bontást vagy a jogi csoportosítást.':
            'Nem igazolt minden teljes éves változat külön-külön. Az együttes teszt sikere önmagában nem zárja ki egy kisebb csoport kedvezőbb eredményét.'));
          if(bound.independentUnemploymentThresholds.length) {
            const independent=el('details');independent.append(el('summary','Munkanélküliségi ellátások – külön éves küszöbök'),
              el('p','Az egyes évek saját keretével számolunk, más évből származó többlet nélkül. Feltételes, teljes éves változatok; a közölt alapok teljessége, a folyósítási év és napok, valamint az adótesztnél a teljes ellátás adókötelessége szükséges. Nem jogszabályi plafon, nem becslés.'));
            const list=el('ul'),format=(n:number|null)=>n===null?'nulla további bruttó sem elegendő':`${number.format(n)} Ft/hiányzó nap`;
            for(const row of bound.independentUnemploymentThresholds)list.append(el('li',`${row.year} (${row.missingDays} nap): bruttó ${format(row.grossDailyThreshold)}${row.taxableDailyThreshold===undefined?'':`; feltételes adóteszt: ${format(row.taxableDailyThreshold)}`}.`));
            independent.append(list);research.append(independent);
          }
          research.append(el('p','Az éves és együttes teszt nem dönti el a jogszabály szerinti csoportosítást, és nem módosítja a havi nyugdíj-tesztösszegeket.'));
          expert.append(research);
        }
        if(detailed.historicalGyesReferences.length) {
          const research=el('details');research.append(el('summary','Történeti GYES – éves kutatási változatok (nem beszámítva)'),
            el('p','Csak különálló, teljes közölt alapú 1998–2000. évi GYES-időszakok. Feltételezett folyósítási év, történeti nyugdíjjárulék és az általános képzett adójóváírás; a külön GYES-adócsökkentést nem alkalmazzuk. A jogi csoportosítás, a jóváírás és a plafonelszámolás még nem igazolt. Ezek az éves változatok nem módosítják egyik havi tesztösszeget sem.'));
          const alternatives=el('ul');
          for(const ref of detailed.historicalGyesReferences)alternatives.append(el('li',`${ref.year}: GYES-alap ${number.format(ref.benefit.gross)} Ft; ${ref.benefit.pensionContributionRate}% nyugdíjjárulék; ellátás nélkül ${ref.excluded?`${number.format(ref.excluded.net)} Ft nettó / ${ref.excluded.days} osztónap`:'nincs beszámított kereset vagy osztónap'}; ellátással ${number.format(ref.included.net)} Ft nettó / ${ref.included.days} osztónap (képzett adó: ${number.format(ref.included.tax)} Ft).`));
          research.append(alternatives);expert.append(research);
        }
        if(!detailed.years.some(y=>y.status==='estimated'||y.status==='pdf-data')) refinements.append(el('p','Nincs alkalmazható részletes kereseti finomítás; a két összeg ezért azonos.'));
      }
      const list=el('ul');
      for(const decision of detailed.years.filter(y=>detailed.status==='conditional-calculated'||y.status!=='simplified')) {
        const annual=detailed.calculation.annual.find(a=>a.year===decision.year);
        const trace=annual?.assumedMandateContribution??annual?.assumedEarlyEntrepreneurContribution??annual?.assumedHistoricalContribution;
        const sequential=annual?.assumedSequentialHistoricalContributions?.map(c=>`${c.kind==='standard-entrepreneur'?'Társas vállalkozói':'Megbízási'} alap: ${number.format(c.gross)} Ft; levonás: ${number.format(c.contributions)} Ft.`).join(' ');
        list.append(el('li',`${decision.year}: ${decision.reason}${sequential?` ${sequential}`:trace?` Közölt alap: ${number.format(trace.gross)} Ft; levonás: ${number.format(trace.contributions)} Ft.`:''}`));
      }
      refinements.append(list);calculationDetails.append(refinements);
    } else if(detailed.status==='favourable-calculated') {
      const c=detailed.comparison,chosen=c.preferred==='included'?c.included:c.excluded;
      const amount=el('p',`${number.format(chosen.final)} Ft`);amount.className='amount';
      detailedPanel.append(el('p','Havi tesztösszeg (feltételezéssel)'),amount,renderResultQualifications(estimate.qualifications,'detailed',resultFirst),el('p',`Eltérés az egyszerűsített tesztszámítástól: ${detailed.difference>0?'+':''}${number.format(detailed.difference)} Ft/hó.`),el('p',`Osztónap: ${number.format(chosen.days)}.`));
      const details=el('details');details.append(el('summary',`Kedvezőbb számítás – ${benefitLabels[c.netting.kind]}`),
        el('p',`${c.netting.year}: közölt járulékalap ${number.format(c.netting.gross)} Ft; feltételezett nyugdíjjárulék ${number.format(c.netting.pensionContribution)} Ft; ${c.mixedAnnual?`éves képzett adó ellátással ${number.format(c.mixedAnnual.included.tax)} Ft, nélküle ${number.format(c.mixedAnnual.excluded.tax)} Ft`:`képzett adó ${number.format(c.netting.tax!)} Ft`}.`),
        el('p',`Ellátással együtt: ${number.format(c.included.final)} Ft/hó (${number.format(c.included.days)} osztónap); ellátás nélkül: ${number.format(c.excluded.final)} Ft/hó (${number.format(c.excluded.days)} osztónap).`),
        el('p',c.preferred==='included'?'Az ellátás beszámítása kedvezőbb.':c.preferred==='excluded'?'Az ellátás kihagyása kedvezőbb.':'A két változat azonos havi összeget ad; a kihagyott változatot jelenítjük meg.'));
      details.append(el('p',`${detailed.years.filter(y=>y.status==='simplified'&&(!c.mixedAnnual||y.year!==c.netting.year)).length} egyéb kereseti évben az egyszerűsített adatokat és szabályokat tartjuk meg.`));
      for(const decision of detailed.years.filter(y=>y.status==='estimated'))details.append(el('p',`${decision.year}: ${decision.reason} Mindkét változatban alkalmazva.`));
      calculationDetails.append(details);
    } else if(detailed.status==='favourable-unavailable') detailedPanel.append(el('p',`${detailed.reason} Az egyszerűsített eredmény érvényben marad.`));
    else detailedPanel.append(el('p',detailed.status==='unavailable'?'A részletes tesztszámítás nem áll rendelkezésre; az egyszerűsített eredmény érvényben marad.':'Ehhez a PDF-hez még nincs alkalmazható részletes finomítás.'));
    if(detailed.status==='favourable-unavailable'||(detailed.status==='conditional-calculated'&&detailed.deferredBenefitYears.length)) {
      const favourable=el('div');favourable.className='pdf-favourable-notice';
      favourable.append(el('h4','Lehetséges kedvezőbb számítás'),el('p','Egyes ellátások (például GYES vagy álláskeresési járadék) beszámítása még növelheti az összeget.'));
      section.append(favourable);
    }
  } else {
    const blockerTarget=hypothetical?calculationDetails:section;
    const blocked=el('h4',hypothetical?'Feltételezés nélküli számítás nem érhető el':'Az automatikus számítás nem végezhető el');
    if(!hypothetical)blocked.className='pdf-blocked-heading';
    blockerTarget.append(blocked,el('p','Nem szükséges hiányzó történeti adatokat megadni.'));
    const list=el('ul');for(const code of estimate.blockers)list.append(el('li',baselineBlockers[code]));blockerTarget.append(list);
    const unavailable=estimate.years.filter(year=>year.status==='unavailable').map(year=>year.year);
    if(unavailable.length)blockerTarget.append(el('p',`Nem előkészíthető évek: ${unavailable.join(', ')}. A részletek az alábbi részletes nézetben olvashatók.`));
    // This is a whole-career research alternative, not an annual proposal or
    // a successful ordinary preparation. Keep both attribution hypotheses visible.
    const researchScopes=unavailable.includes(2010)&&estimate.blockers.every(b=>b==='unresolved-years')
      ?followingYearOtherWorkCareerScopes(review):undefined;
    if(researchScopes) {
      const explanation='A 2010-ben közölt egyéb munkavégzés alapját külön, biztosított megbízási díjnak, a 10%-os közölt nyugdíjjárulékot 2011. évi fizetés jelének feltételezzük. Mindkét változatban 16% a feltételezett teljes levonás (10% + 6%), a 2010. évi plafonfeltételezést megtartjuk. A fizetés időpontja, az éves jövedelem-hozzárendelés, a mentességek és a tényleges plafonelszámolás nem igazoltak. A napok változatlanok. Nem választjuk ki a magasabb összeget.';
      const renderResearchAssumptions=(result:NonNullable<ReturnType<typeof followingYearOtherWorkCareerReferences>>)=>{
        const details=el('details');details.append(el('summary','A kutatási számítás további feltételezései'));
        const items=el('ul');for(const a of result.assumptions)items.append(el('li',assumptionText(a)));details.append(items);return details;
      };
      const research=followingYearOtherWorkCareerReferences(review,acceptance);
      if(research) {
        const panel=el('div');panel.className='pdf-other-work-research-result';
        if(resultFirst) {
          panel.append(el('h4','Feltételes számítás – éven átnyúló megbízási díj'),el('p','Két lehetséges éves elszámolást vizsgálunk. Feltételes előnézet, nem teljes nyugdíjbecslés; egyik változatot sem választjuk ki. A tényleges összeg mindkettőtől eltérhet.'));
          panel.append(researchAmounts([
            ['Egyszerűsített számítás',[['2010. évi jövedelemként',research.simplified.reportedYear],['2011. évi jövedelemként',research.simplified.paymentYear]],research.simplified.difference],
            ['Részletes számítás',[['2010. évi jövedelemként',research.detailed.reportedYear],['2011. évi jövedelemként',research.detailed.paymentYear]],research.detailed.difference],
          ],'Eltérés (2011 − 2010)'));
          panel.append(renderResultQualifications(research.qualifications,'simplified',true),el('p','A későbbi keresetek megadása ebben a kutatási változatban nem támogatott.'));
          const disclosure=el('details');disclosure.append(el('summary','Alkalmazott feltételezések és a két változat magyarázata'),el('p','Az előnézet nem jelent felhasználói elfogadást vagy történeti igazolást.'),el('p',explanation),el('p','A két összeg nem jogi alsó és felső határ. A későbbi keresetek hozzáadása és a MÁK-export ebben a kutatási változatban nem támogatott.'),el('p',`Elismert szolgálati idő: ${number.format(research.recognisedServiceDays)} nap; az összeghez számított szolgálati idő: ${number.format(research.amountServiceDays)} nap. Osztónap: ${number.format(research.simplified.divisorDays)}.`),renderResearchAssumptions(research));panel.append(disclosure);
        } else {
        panel.append(el('h4','Éven átnyúló megbízási díj – kutatási számítás, nem teljes nyugdíjbecslés'),el('p',explanation),
          el('p','Csak a nyilvántartott adatok alapján. A két összeg nem jogi alsó és felső határ; a tényleges nyugdíj mindkettőtől eltérhet. A későbbi keresetek hozzáadása és a MÁK-export ebben a kutatási változatban nem támogatott.'),
          el('p',`Elismert szolgálati idő: ${number.format(research.recognisedServiceDays)} nap; az összeghez számított szolgálati idő: ${number.format(research.amountServiceDays)} nap.`),renderResultQualifications(research.qualifications,'simplified'));
        for(const [label,values] of [['Egyszerűsített kutatási változat',research.simplified],['Részletes kutatási változat',research.detailed]] as const) {
          panel.append(el('h5',label),el('p',`2010. évi jövedelemként: ${number.format(values.reportedYear)} Ft/hó; 2011. évi jövedelemként: ${number.format(values.paymentYear)} Ft/hó. Eltérés (2011 − 2010): ${number.format(values.difference)} Ft/hó. Osztónap: ${number.format(values.divisorDays)}.`));
        }
        panel.append(renderResearchAssumptions(research));
        }
        section.append(panel);
      } else if(unavailable.filter(y=>y!==2010).every(y=>availableOffers.has(y))) {
        const otherYears=unavailable.filter(y=>y!==2010);
        const selected=()=>[...confirmedComponents,...[...researchScopes,...otherYears.flatMap(y=>availableOffers.get(y)!.scopes)].map(s=>confirmPreparationAssumption(review,s))];
        const hypothetical=followingYearOtherWorkCareerReferences(review,{confirmations:selected()});
        if(hypothetical) {
          if(presentation==='result-first')return showHypothetical(selected(),otherYears);
          const offer=el('div');offer.className='pdf-other-work-research-offer';
          offer.append(el('h4','Éven átnyúló megbízási díj – feltételes kutatási számítás elérhető'),el('p',explanation));
          const items=el('ul');for(const y of otherYears)items.append(el('li',`${y}: ${availableOffers.get(y)!.explanation}`));offer.append(items);
          if(hypothetical.missingEarningsYears.length)offer.append(el('p','A hiányzó kereset nem tekinthető nullának; csak az ismert keresetekkel számolunk.'));
          if(hypothetical.deferredBenefitYears.length)offer.append(el('p','Az ellátások kedvezőbb beszámítása mindkét változatban elmarad.'));
          offer.append(renderResultQualifications(hypothetical.qualifications,'simplified'),renderResearchAssumptions(hypothetical),el('p','A gombra kattintva elfogadja a felsorolt feltételezéseket, beleértve a 2010. és 2011. évi forrássorokat érintő külön megerősítéseket. Csak helyi kutatási eredmény készül.'),button('Két kutatási változat kiszámítása',()=>showScenario(selected())));section.append(offer);
        }
      }
    }
    // Phase 379: distinct research projection, never an ordinary estimate.
    if(unavailable.length&&estimate.blockers.every(b=>b==='unresolved-years')) {
      const projection=cooperativeConditionalProjection(review,acceptance);
      if(projection) {
        const panel=el('div');panel.className='pdf-cooperative-research-result';
        if(resultFirst) {
          panel.append(el('h4','Feltételes számítás – mezőgazdasági szövetkezet'),el('p','Feltételes előnézet, nem teljes nyugdíjbecslés. A szövetkezeti időszakokra nulla kizárt osztónapot feltételezünk; ez nem igazolt. A tesztelt összegek nem jogi alsó és felső határok; a tényleges nyugdíj a tartományon kívül is lehet. Egyik összeget sem választjuk ki.'));
          panel.append(researchAmounts([
            ['Egyszerűsített számítás',[['Legkisebb tesztelt összeg',projection.simplified.lowestTested.monthlyPension],['Legnagyobb tesztelt összeg',projection.simplified.highestTested.monthlyPension]],projection.simplified.spread],
            ['Részletes számítás',[['Legkisebb tesztelt összeg',projection.detailed.lowestTested.monthlyPension],['Legnagyobb tesztelt összeg',projection.detailed.highestTested.monthlyPension]],projection.detailed.spread],
          ],'Eltérés'));
          panel.append(renderResultQualifications(cooperativeQualifications(projection),'simplified',true),el('p','A későbbi keresetek megadása ebben a kutatási változatban nem támogatott.'));
          const disclosure=el('details');disclosure.append(el('summary','Alkalmazott feltételezések és a tesztelt változatok'),el('p','Az előnézet nem jelent felhasználói elfogadást vagy történeti igazolást.'),cooperativeDisclosure(projection,false),el('p',`${projection.evaluatedCount} tesztelt változat.`));
          for(const [label,range] of [['Egyszerűsített számítás',projection.simplified],['Részletes számítás',projection.detailed]] as const) {
            const endpoints=el('details');endpoints.append(el('summary',`${label} – végpontok feltételezései`));
            for(const [name,endpoint] of [['Legkisebb',range.lowestTested],['Legnagyobb',range.highestTested]] as const) {
              endpoints.append(el('p',name));const list=el('ul');for(const {year,model} of endpoint.hypotheses)list.append(el('li',`${year}: ${cooperativeModelLabels[model]??model}`));endpoints.append(list);
            }disclosure.append(endpoints);
          }panel.append(disclosure);
        } else {
        panel.append(el('h4','Mezőgazdasági szövetkezet – kutatási számítás, nem teljes nyugdíjbecslés'),cooperativeDisclosure(projection),
          el('p',`${projection.evaluatedCount} tesztelt változat.`));
        for(const [label,range] of [['Egyszerűsített kutatási változat',projection.simplified],['Részletes kutatási változat',projection.detailed]] as const) {
          panel.append(el('h5',label),el('p',`Legkisebb tesztelt összeg: ${number.format(range.lowestTested.monthlyPension)} Ft/hó; legnagyobb tesztelt összeg: ${number.format(range.highestTested.monthlyPension)} Ft/hó. Eltérés: ${number.format(range.spread)} Ft/hó.`));
          const endpoints=el('details');endpoints.append(el('summary','A két tesztelt végpont feltételezései'));
          for(const [name,endpoint] of [['Legkisebb',range.lowestTested],['Legnagyobb',range.highestTested]] as const) {
            endpoints.append(el('p',name));const list=el('ul');for(const {year,model} of endpoint.hypotheses)list.append(el('li',`${year}: ${cooperativeModelLabels[model]??model}`));endpoints.append(list);
          }panel.append(endpoints);
        }
        }
        section.append(panel);
      } else {
        const cooperativeYears=unavailable.filter(y=>review.years.find(e=>e.year===y)?.issues.includes('agricultural-cooperative-unresolved'));
        const otherYears=unavailable.filter(y=>!cooperativeYears.includes(y));
        if(cooperativeYears.length>=2&&otherYears.every(y=>availableOffers.has(y))) {
          // Preflight tokens stay local to the feasibility check. Issue fresh
          // review-bound tokens for the disclosed scopes only on user click.
          const otherScopes=otherYears.flatMap(y=>availableOffers.get(y)!.scopes);
          const selectedOther=()=>[...confirmedComponents,...otherScopes.map(s=>confirmPreparationAssumption(review,s))];
          const preflight=selectedOther();
          const scopes=combinedCooperativeCareerScopes(review,{confirmations:preflight});
          const hypothetical=scopes&&cooperativeConditionalProjection(review,{confirmations:[...preflight,...scopes.map(s=>confirmPreparationAssumption(review,s))]});
          if(hypothetical&&scopes) {
            if(presentation==='result-first')return showHypothetical([...preflight,...scopes.map(s=>confirmPreparationAssumption(review,s))],otherYears);
            const offer=el('div');offer.className='pdf-cooperative-research-offer';
            offer.append(el('h4','Mezőgazdasági szövetkezet – feltételes kutatási számítás elérhető'),cooperativeDisclosure(hypothetical));
            const items=el('ul');for(const y of otherYears)items.append(el('li',`${y}: ${availableOffers.get(y)!.explanation}`));offer.append(items);
            offer.append(el('p','A gombra kattintva elfogadja a felsorolt, az érintett forrássorokra vonatkozó kutatási feltételezéseket. A belső érzékenységi teszt a naptári adóidőszakot és a feltételezett 30 kizárt napot is vizsgálja; ezek nem részei a megjelenített eredménynek. Csak helyi kutatási eredmény készül.'),button('Szövetkezeti kutatási változatok kiszámítása',()=>showScenario([...selectedOther(),...scopes.map(s=>confirmPreparationAssumption(review,s))])));section.append(offer);
          }
        }
      }
    }
    // Offer only the existing narrowly supported scenarios, and only if their
    // combination actually passes every preparation and calculation gate.
    if(unavailable.length&&unavailable.every(y=>availableOffers.has(y))&&estimate.blockers.every(b=>b==='unresolved-years')) {
      // Hypothetical feasibility only; issue fresh confirmations on explicit click.
      const selected=()=>[...confirmedComponents,...unavailable.flatMap(y=>availableOffers.get(y)!.scopes.map(s=>confirmPreparationAssumption(review,s)))];
      if(estimatePdfComparison(review,{confirmations:selected()}).status==='calculated') {
        if(presentation==='result-first')return showHypothetical(selected(),unavailable);
        const offer=el('div');offer.className='pdf-scenario-offer';
        offer.append(el('h4','Feltételes tesztszámítás elérhető'),el('p','Az ismert adatokkal folytathatja a számítást. Az összeg magasabb vagy alacsonyabb is lehet.'));
        const items=el('ul');for(const y of unavailable)items.append(el('li',`${y}: ${availableOffers.get(y)!.explanation}`));offer.append(items);
        if(unavailable.some(y=>inventories.get(y)?.get('missing')!==undefined))
          offer.append(el('p','Ha a hiányzó adat nem szerezhető be, folytathatja a tesztet. A hiányzó kereset nem tekinthető nullának.'));
        offer.append(el('p','A gombra kattintva elfogadja a felsorolt feltételezéseket.'));
        const action=button('Feltételes tesztszámítás indítása',()=>showScenario(selected()));
        action.className='primary pdf-scenario-primary';offer.append(action);section.append(offer);
      }
    }
  }
  if(estimate.status==='calculated'&&estimate.assumptions.length) {
    const warning=el('p','Számítási bizonytalanság: a hiányzó adatok és a feltételezések miatt a tényleges összeg magasabb vagy alacsonyabb is lehet.');warning.className='notice';section.append(warning);
  }
  if(resultFirst&&previewDisclosures.length) {
    const disclosure=el('details');disclosure.className='pdf-preview-assumptions';disclosure.append(el('summary',`Alkalmazott éves feltételezések (${previewDisclosures.length} év)`));
    const items=el('ul');for(const text of previewDisclosures)items.append(el('li',text));disclosure.append(items);section.append(disclosure);
  }
  if(resultFirst&&coverageInfo.childElementCount) {
    const details=el('details');details.append(el('summary',`A PDF időszaka és szolgálati idő (${review.coverage!.start} – ${review.coverage!.end})`),coverageInfo);section.append(details);
  }
  if(estimate.status==='calculated'&&review.coverage) {
    const window=recentEmploymentWindow(review.coverage.end,review.start);
    if(window&&hypothetical) {
      // Do not install an extension or export workflow with preview tokens.
      // Issue fresh scoped confirmations only after a specific user action.
      const next=el('details');next.className='pdf-preview-continuation';next.append(el('summary','A PDF utáni keresetek megadása'),el('p','A további számításhoz fogadja el az itt ismertetett történeti feltételezéseket. Az előnézet megtekintése önmagában nem jelent elfogadást.'));
      const items=el('ul');for(const text of previewDisclosures)items.append(el('li',text));for(const a of estimate.assumptions)items.append(el('li',assumptionText(a)));
      const assumptions=el('details');assumptions.append(el('summary','Alkalmazott feltételezések'),items);next.append(assumptions,button('Feltételezések elfogadása és a későbbi bérek megadása',()=>showScenario(confirmedComponents.map(s=>confirmPreparationAssumption(review,s)))));section.append(next);
    } else if(window)section.append(renderRecentEmployment(review,acceptance,window,estimate.result,resultFirst));
  }
  if(scenarioActions.childElementCount&&!hypothetical&&!resultFirst) {
    scenarioTools.append(scenarioActions);
    section.append(scenarioTools);
  }
  const assumptions=el('details');assumptions.append(el('summary',`Feltételezések és a számítás hatóköre (${estimate.assumptions.length})`));
  const list=el('ul');for(const assumption of estimate.assumptions)list.append(el('li',assumptionText(assumption)));assumptions.append(list);calculationDetails.append(assumptions);
  if(review.coverage)calculationDetails.append(el('p','Az adategyeztetési dokumentum a jogosultsági szolgálati időt közli; az összeghez szükséges arányos szolgálati időt külön becsüljük.'));
  if(estimate.status==='calculated'&&(estimate.assumptions.includes('concurrent-ordinary')||estimate.assumptions.includes('confirmed-ekho-overlap-paid')||estimate.assumptions.includes('confirmed-mandate-pre1997-secondary-exclusion')&&review.concurrentService)) {
    section.append(el('p',`A biztosítási sorok összege (${number.format(review.insuranceDaySum)} nap) átfedéseket tartalmaz. Az egyszer számított ${number.format(review.concurrentService!.uniqueDays)} nap egyezik a közölt szolgálati idővel.`));
  } else for(const code of review.serviceIssues)section.append(el('p',messages[code]));
  const details=el('details');details.append(el('summary','Az automatikus éves előkészítés részletei'));
  const years=el('ul');
  for(const year of estimate.years) {
    let text:string;
    if(year.status==='missing-earnings-scenario') {
      text=`${hypothetical?'Feltételezett':'Külön megerősített'} hiányzó kereseti adat: ${year.recognisedDays} elismert nap megmarad. A feltételes teszt nem használ erre az évre kereseti összeget vagy osztónapot; a tényleges kereset ismeretlen.`;
    } else if(year.status==='composed-mandate-scenario') {
      const t=year.trace;
      text=`Megbízás (feltételes): ${number.format(t.salary)} Ft munkabér, ${number.format(t.bonus)} Ft jutalom, ${number.format(t.mandateBase)} Ft beszámított megbízási alap; ${t.days} osztónap.${t.assumedUnidentifiedAbsenceDays?` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}`:''}${recognitionDeficitDisclosure(t.unexplainedExcludedDays)}${pooledMandateDisclosure(t.pooledService)}${t.wageOverlapDays?` ${t.wageOverlapDays} átfedő munkabérnap; a munkabérsorokat külön kifizetésnek tekintjük, nem helyesbítésnek.`:""}${t.excludedSecondaryBase!==undefined?` Kizárt mellékfoglalkozás: ${number.format(t.excludedSecondaryBase)} Ft (feltételezés).`:""}${t.historicalCeiling!==undefined?` Közös plafon: ${number.format(t.historicalCeiling)} Ft.`:''} Az elismert szolgálati idő változatlan.${t.longTerm?` Tartós megbízás: ${number.format(t.longTerm.reduce((n,s)=>n+s.base,0))} Ft közölt alap; ${t.longTerm.reduce((n,s)=>n+s.additionalDays,0)} további osztónap, arányosítás nélkül (feltételezés).`:''}${t.independentService?` Külön megbízás: ${t.independentService.reduce((n,s)=>n+s.insuredDays,0)} osztónap, az összeghez ${t.independentService.reduce((n,s)=>n+s.amountDays,0)} szolgálati nap (feltételezés).`:''}`;
      if(t.sameWindowMandateGroups)text+=' '+baselineAssumptions['confirmed-distinct-mandate-same-window'];
      if(t.sameWindowGroups)text+=' '+sameWindowWageExplanation;
      text+=wageAbsenceDisclosure(t);
    } else if(year.status==='concurrent-efo-scenario') {
      const t=year.trace;
      text=`EFO (feltételes): ${number.format(t.salary)} Ft munkabér, ${number.format(t.bonus)} Ft jutalom, ${number.format(t.efoBase)} Ft EFO-alap (${t.efoDays} nap). Összesen ${t.days} osztónap; az elismert szolgálati idő nem változik. Az EFO külön nettósítása nem igazolt.${t.additionalEfoDays?` Ebből ${t.additionalEfoDays} külön elismert EFO-nap feltételezett osztónap; az EFO szolgálati idejét nem arányosítjuk.`:''}${t.historicalCeiling?` A munkaviszony ${t.historicalCeiling.ordinaryDays} járulékplafon-napja, plafonja ${number.format(t.historicalCeiling.ordinaryLimit)} Ft; az EFO-alap külön feltételezéssel a plafonon kívül marad.`:''}${t.assumedOrdinaryFloor?' A havi járulékalap-emelés hiánya feltételezett.':''}`;
      text+=wageGroupDisclosure(t);
    } else if(year.status==='overlapping-wage-scenario') {
      const t=year.trace;
      text=`Átfedő munkabér (feltételes): ${t.records} külön kifizetésnek tekintett sor, ${number.format(t.regular)} Ft rendszeres kereset${t.bonus?`, ${number.format(t.bonus)} Ft jutalom`:""}; ${t.days} osztónap, ebből ${t.overlapDays} átfedő nap egyszer számolva. ${t.annualLimit===null?"Nincs járulékfizetési felső határ.":`Éves közös plafon: ${number.format(t.annualLimit)} Ft.`} A szolgálati idő változatlan.${t.assumedOrdinaryFloor?' A havi járulékalap-emelés hiánya feltételezett.':''}`;
      if(t.sameWindowGroups)text+=' '+sameWindowWageExplanation;
      text+=wageAbsenceDisclosure(t);
      if(t.assumedUnidentifiedAbsenceDays)text+=` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}`;
    } else if(year.status==='mixed-regime-scenario') {
      const t=year.trace;
      text=`Feltételes vegyes keresetek: ${number.format(t.salary)} Ft munkabér, ${number.format(t.mandateBase)} Ft megbízási alap, ${number.format(t.efoBase)} Ft EFO-alap, ${number.format(t.ekhoOriginalBase)} Ft eredeti EKHO-alap (${number.format(t.ekhoGross)} Ft átszámítva); ${year.row.days} osztónap. Az elismert szolgálati idő változatlan.${t.independentPeriods?.length?` Ebből ${t.independentPeriods.reduce((n,p)=>n+p.additionalDays,0)} további elismert nap; ${t.independentPeriods.reduce((n,p)=>n+p.days-p.amountDays,0)} nap feltételezett összegszámítási csökkentés.`:""}${t.overlapDays?` ${t.overlapDays} átfedő nap egyszer számolva.`:""}${t.longTerm?.length?` Tartós megbízás (a megbízási alapon belül): ${number.format(t.longTerm.reduce((n,p)=>n+p.base,0))} Ft, ${t.longTerm.reduce((n,p)=>n+p.days,0)} elismert jogviszonynap (átfedés esetén nem adódik hozzá újra); a közölt alap alsóhatár-ellenőrzése feltételes.`:""}${t.historicalCeiling!==undefined?` Közös járulékplafon: ${number.format(t.historicalCeiling)} Ft.`:""}${t.oldLawBase!==undefined?` A július 1. előtti megbízási alap ${number.format(t.oldLawBase)} Ft (feltételezett 17%-os részletes levonás), a későbbi alap ${number.format(t.mandateBase-t.oldLawBase)} Ft (18,5%).`:""}`;
      if(t.sameWindowMandateGroups)text+=' '+baselineAssumptions['confirmed-distinct-mandate-same-window'];
      text+=wageGroupDisclosure(t);
    } else if(year.status==='ekho-scenario') {
      const t=year.trace;
      text=`EKHO (feltételes): ${number.format(t.originalBase)} Ft alap, ${number.format(t.gross)} Ft beszámított bruttó, ${number.format(t.afterContributions)} Ft járuléktalanított kereset; ${t.days} osztónap a munkabérrel együtt.${t.assumedUnidentifiedAbsenceDays?` ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét; ${unidentifiedAbsenceExplanation}`:''}${t.independentService?.length?` Ebből ${t.independentService.reduce((n,r)=>n+r.additionalDays,0)} nap külön EKHO-időszak; teljes kereseti és összegszámítási szolgálati napokat feltételezünk.${t.independentService.some(r=>r.overlapDays>0)?` ${t.independentService.reduce((n,r)=>n+r.overlapDays,0)} átfedő nap egyszer számolva.`:""}`:""}${t.overlapDays?` Ebből ${t.overlapDays} átfedő munkabérnap egyszer számolva, a sorok külön kifizetésnek tekintve.`:""}${t.historicalCeiling!==undefined?` Közös járulékplafon: ${number.format(t.historicalCeiling)} Ft (${year.year<=2007?'az eredeti EKHO-alap 50%-ával':'az eredeti EKHO-alappal'} ellenőrizve).`:""} A szolgálati idő változatlan.`;
      if(t.sameWindowGroups)text+=' '+(t.recognitionPreservedLeaveDays?sameWindowWageExplanation.replace('csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk','az elismert teljes időszak minimálbérét is vizsgáljuk'):sameWindowWageExplanation);
      text+=wageAbsenceDisclosure(t)+recognitionPreservationDisclosure(t.recognitionPreservedLeaveDays);
      if(t.bonusService)text+=' '+bonusServiceExplanation;
    } else if(year.status==='mixed-1998-scenario') {
      const t=year.trace;
      text=`Feltételes munkabér / megbízás: ${number.format(t.salary)} + ${number.format(t.mandateBase)} Ft közölt kereset; közös plafon ${number.format(t.combinedLimit)} Ft, feltételezetten kizárt ${number.format(t.excludedByCeiling)} Ft; ${number.format(year.row.regular)} Ft beszámított kereset, ${year.row.days} osztónap (ebből ${t.mandateDays} megbízási nap). GYES: ${number.format(t.benefitBase)} Ft és ${t.benefitDays} nap kizárva az átlagból; ${t.recognisedDays} elismert nap megmarad. Nem igazolt plafonelszámolás.`;
    } else if(year.status==='cooperative-scenario') {
      text=`Szövetkezeti kereset (feltételes): ${number.format(year.row.regular)} Ft egyező kereset és járulékalap egyszer számolva, ${year.row.days} osztónap; összesített határ ${number.format(year.trace.ceiling)} Ft. Egyszerűsített levonás: ${year.trace.rate}%; a tényleges jogviszonyt és levonást nem igazoljuk. A szolgálati idő változatlan.`;
    } else if(year.status==='sequential-1996-scenario') {
      const t=year.trace;
      text=`Feltételes JENYI / JEL: ${number.format(t.salary)} Ft kereset, ${number.format(t.bonus)} Ft jutalom, ${number.format(t.reportedBase)} Ft járulékalap; ${t.salaryDays} + ${t.baseDays} = ${year.row.days} osztónap; ${t.recognisedDays} elismert nap megmarad, ebből ${t.uncoveredDays} naphoz nincs közölt kereset. Nem igazolt nulla kereset.`;
    } else if(year.status==='taxable-unemployment-efo-scenario') {
      const t=year.trace;
      text=`EFO és adóköteles munkanélküli ellátás (kutatási változat): ${number.format(t.ordinaryGross)} Ft munkabér és jutalom, ${number.format(t.efoBase)} Ft EFO-alap; ${number.format(t.excludedBenefitBase)} Ft ellátási alap kizárva. ${t.ordinaryDays} + ${t.benefitEfoDays} = ${year.row.days} feltételezett osztónap; ${t.recognisedDays} elismert szolgálati nap megmarad. A kedvezőbb ellátásszámítás nem igazolt.${t.monthlyFloorAssumed?' A havi járulékalap-emelés hiánya feltételezett.':''}`;
    } else if(year.status==='historical-unemployment-scenario') {
      text=`Feltételes történeti munkabér: ${number.format(year.row.regular)} Ft és ${number.format(year.row.bonus)} Ft jutalom, ${year.row.days} osztónap. ${benefitLabels[year.trace.kind]}: ${number.format(year.trace.gross)} Ft közölt járulékalap és ${year.trace.days} nap kizárva; ${year.recognisedDays} elismert nap megmarad. A kedvezőbb ellátásszámítás nem igazolt.${year.continuationHypothesis?" A folytonosság és a JENYI bérbesorolás nem igazolt.":""}${year.trace.reportedBaseIncomplete?` A közölt alap nem teljes összeg; ${year.jenyiResearch?.missingBenefitDays??0} naphoz nincs pénzügyi sor, az összeg ismeretlen.`:""}`;
    } else if(year.status==='mixed-benefit-baseline') {
      text=`${number.format(year.row.regular)} Ft munkabér, ${year.row.days} osztónap; ${benefitLabels[year.trace.kind]} ${number.format(year.trace.gross)} Ft közölt járulékalap és ${year.trace.days} nap ${year.trace.exclusionOnly?'nem szerepel az egyszerűsített átlagban; a történeti részletes összehasonlítás még nem érhető el.':'csak a részletes összehasonlításban.'} A szolgálati időt nem csökkentjük.`;
    } else if(year.status==='benefit-baseline') {
      text=`${(year.trace.kinds??[year.trace.kind]).map(k=>benefitLabels[k]).join(" / ")}: ${year.trace.reportedBaseIncomplete&&year.trace.gross===0?"nincs közölt pozitív járulékalap (a teljes összeg nem ismert)":`közölt járulékalap ${number.format(year.trace.gross)} Ft${year.trace.reportedBaseIncomplete?" (hiányos közlés, nem igazolt teljes összeg)":""}`}, ${year.trace.days} elismert nap; az egyszerűsített átlagban 0 Ft és 0 osztónap. A szolgálati időt nem csökkentjük.`;
    } else if(year.status==='concurrent-baseline'||year.status==='sequential-wage-mandate-baseline') {
      const t=year.trace;
      text=`${year.status==='concurrent-baseline'?'Párhuzamos jogviszonyok':'Egymást követő munkaviszony és megbízás'}: közölt munkabér ${number.format(t.reportedRegular)} Ft, járulékalap ${number.format(t.reportedBase)} Ft; ${t.insuredDays} egyedi biztosítási nap, ebből ${t.concurrentDays} átfedő, ${t.excludedDays} kizárt nap; ${year.row.days} osztónap. Egyszerűsített levonás: ${t.rate}%.${t.ceiling?` Közös plafon: ${number.format(t.ceiling.dailyLimit)} Ft × ${t.ceiling.days} nap = ${number.format(t.ceiling.amount)} Ft; a közölt összegeket változatlanul vesszük figyelembe.`:''}`;
    } else if(year.status==='jenyi-baseline') {
      const t=year.trace;
      text=`${t.assumedSicknessDays!==undefined?`Feltételes 1993: ${t.assumedSicknessDays} táppénzes napot kizárunk az osztó- és plafonnapokból, a szolgálati idő változatlan. `:''}JENYI: ${t.sources.length} kereseti forrássor, egyező munkaviszony-időszakok; ${number.format(year.row.regular)} Ft kereset, ${number.format(year.row.bonus)} Ft jutalom, ${year.row.days} osztónap. Összesített határ: ${t.earlyLimit?`${t.earlyLimit.cappedPeriodMonths} teljes hónap${t.earlyLimit.partialMonthDays?`, ${t.earlyLimit.partialMonthDays} részleges havi kereseti nap (${number.format(t.earlyLimit.partialMonthCeiling!)} Ft feltételezett határ)`:""} és ${t.earlyLimit.dailyPeriodDays} napi határú nap; plafon ${number.format(t.ceiling)} Ft, plafon nélküli kereset és jutalom ${number.format(t.earlyLimit.uncappedEarnings)} Ft`:`${number.format(t.dailyLimit!)} Ft × ${year.row.days} nap = ${number.format(t.ceiling)} Ft`}. A közölt kereseti összegeket nem módosítjuk. Feltételezett főfoglalkozású munkabér, egyszerűsített levonás: ${t.rate}%.`;
    } else if(year.status==='reported-base-baseline') {
      const t=year.trace;
      text=`${t.sources.some(s=>s.category==='self-employed')?'Egyéni vállalkozó – feltételezett beszámítható alap. ':''}Közölt járulékalap: ${number.format(t.reportedBase)} Ft (${t.sources.length} forrássor); egyszerűsített járulékkulcs: ${t.rate}%, ${year.row.days} osztónap. Nem munkabérként azonosított forrásadat, hanem egyszerűsített adóköteles számítási alap.${t.sources.some(s=>s.standardRate!==null&&s.standardRate!==t.rate)?` Az eltérő általános történeti kulcs (${[...new Set(t.sources.filter(s=>s.standardRate!==null&&s.standardRate!==t.rate).map(s=>s.standardRate))].join(', ')}%) az egyszerűsített módban nincs alkalmazva.`:''}${t.sources.some(s=>s.standardRate===null)?(year.year===2020?' A július 1-jén átnyúló megbízási alap felosztása nem ismert; a teljes éves egyszerűsített adatot megtartjuk.':' A jogviszony teljes évre érvényes általános történeti kulcsa nincs tisztázva; az egyszerűsített kulcsot alkalmazzuk.'):''}${t.ceiling?` A közölt alap nem haladja meg az összesített határt: ${number.format(t.ceiling.dailyLimit)} Ft × ${t.ceiling.days} nap = ${number.format(t.ceiling.amount)} Ft. Az alapot nem módosítjuk.`:''}${t.earlyCeiling?` Összesített történeti határ: ${number.format(t.earlyCeiling.amount)} Ft (${t.earlyCeiling.periods.map(p=>`${p.label}: ${number.format(p.amount)} Ft${p.reportedBase!==undefined?`, közölt alap ${number.format(p.reportedBase)} Ft`:''}`).join('; ')}). Az alapot nem módosítjuk.`:''}`;
    } else if(year.status==='daily-ceiling-baseline') {
      const t=year.trace;
      text=`Egyszerűsített plafonszámítás: közölt kereset ${number.format(t.reportedRegular)} Ft; napi határ ${number.format(t.dailyLimit)} Ft × ${t.ceilingDays} nap = ${number.format(t.ceiling)} Ft. Beszámított kereset ${number.format(year.row.regular)} Ft, ${year.row.days} osztónap.`;
    } else if(year.status==='early-ceiling-baseline') {
      const t=year.trace;
      text=`Egyszerűsített plafonszámítás: közölt kereset ${number.format(t.reportedRegular)} Ft, jutalom ${number.format(t.reportedBonus)} Ft; a korlátozott időszak határa ${t.ceiling===null?'nincs':number.format(t.ceiling)+' Ft'} (${t.cappedPeriodMonths} teljes hónap, ${t.dailyPeriodDays} napi határú nap). Beszámított kereset ${number.format(year.row.regular)} Ft, jutalom ${number.format(year.row.bonus)} Ft, ${year.row.days} osztónap.${t.unsplit1992?' A március 1-jén átnyúló adat a teljes összeggel sem lépi túl a korlátozott időszak határát; felosztást nem feltételezünk.':''}`;
    } else if(year.status==='passive-sickness'||year.status==='mixed-passive-sickness') {
      text=`Passzív táppénz: ${year.trace.passiveDays} elismert szolgálati nap, 0 Ft beszámított kereset és 0 osztónap az ellátásra. ${year.status==='mixed-passive-sickness'?`${number.format(year.row.regular)} Ft külön munkabér, ${year.row.days} osztónap.`:'Nincs külön munkabérsor.'}`;
    } else if(year.status==='full-year-sickness') {
      text=`Teljes éves táppénz / baleseti táppénz: ${year.trace.sicknessDays} táppénzes nap (${year.trace.absenceRows} forrássor), ${year.trace.recognisedDays} elismert szolgálati nap; 0 Ft beszámított kereset, 0 osztónap. ${year.trace.explicitZeroWage?'Közölt nulla munkabér.':'Nincs külön munkabérsor; a teljes táppénzes (vagy baleseti táppénzes) időszak alapján nem számolunk további keresetet.'}`;
    } else if(year.status==='partial-insurance-baseline') {
      const t=year.trace;
      text=`Egyeztetett távollét: ${t.calendarDays} naptári nap, ${t.unpaidLeaveDays} fizetés nélküli nap, ${t.sicknessDays} táppénzes nap, ${t.recognisedDays} közölt elismert nap, ${year.row.days} osztónap; ${number.format(year.row.regular)} Ft változatlan kereset.`;
      if(t.relationships)text+=` ${t.relationships.length} egymást nem átfedő, külön egyeztetett munkaviszony; a kereseteket az éves adószámítás előtt összegezzük.`;
      if(t.paidPeriodMinimum!==undefined)text+=` ${t.minimumIsUpperBound?'A teljes időszak minimálbére (felső becslés)':'Kereseti időszakra számított minimálbér'}: ${Number.isInteger(t.paidPeriodMinimum)?'':'kb. '}${number.format(t.paidPeriodMinimum)} Ft.`;
      if(year.row.bonus>0)text+=` ${number.format(year.row.bonus)} Ft jutalom és részesedés.`;
      if(year.row.exempt>0)text+=` ${number.format(year.row.exempt)} Ft adómentes kereset.`;
      if(t.countOnlyAbsenceDays!==undefined)text+=` ${t.countOnlyAbsenceDays} közölt távolléti nap, pontos dátumok nélkül${t.minimumIsUpperBound?'; a munkabér a teljes időszak minimálbérét is eléri':''}.`;
      if(t.assumedUnidentifiedAbsenceDays!==undefined)text+=` Ebből ${t.assumedUnidentifiedAbsenceDays} nap nem azonosított távollét, feltételesen fizetés nélküli és nem elismert időszak.`;
      if(t.modernFloor)text+=t.modernFloor.mode==='pre-floor'?' A 2020. szeptember előtti időszakra nincs alsóhatár-korrekció.':t.modernFloor.mode==='single-month-no-uplift'?` Az egyhavi alsó határ: ${number.format(t.modernFloor.floor)} Ft; a munkabér eléri.`:t.modernFloor.mode==='composed-no-uplift'?' Az egyhavi alsó határokat jogviszonyonként ellenőriztük; egyikhez sem kell többletalapot feltételezni.':' A havi alsó határ miatti többletalap hiánya feltételezett; éves összegből nem igazolható.';
      if(t.relationships&&t.modernFloor)for(const r of t.relationships) {
        const f=r.modernFloor;if(!f)continue;
        text+=` Kereseti sor (${r.wage.page}. oldal, ${r.wage.serial}. sorszám): ${f.mode==='pre-floor'?'alsó határ előtti időszak':f.mode==='single-month-no-uplift'?`egy hónap, ellenőrzött alsó határ ${number.format(f.floor)} Ft`:'havi többletalap hiánya feltételezett'}.`;
      }
      if(t.transitionCeiling)text+=` Feltételes 1992–1993-as plafonellenőrzés: ${t.transitionCeiling.cappedPeriodMonths} teljes plafonos hónap, ${t.transitionCeiling.dailyPeriodDays} napi plafonos nap. ${t.transitionCeiling.allocationSafeCeiling===null?'A vizsgált időszak plafon nélküli.':t.transitionCeiling.allocationBuckets?'A lehetséges keresetösszegeket plafonrészenként ellenőriztük; tényleges havi felosztás nem ismert.':`Minden lehetséges plafonrészbe beleférő összeg határa: ${number.format(t.transitionCeiling.allocationSafeCeiling)} Ft.`}`;
      if(t.transitionCeiling?.allocationBuckets)for(const b of t.transitionCeiling.allocationBuckets)text+=` ${b.period}: legfeljebb ${number.format(b.possibleGross)} Ft / ${number.format(b.ceiling)} Ft feltételezett határ.`;
      if(t.historicalCeiling!==undefined)text+=` Feltételes történeti plafon: ${number.format(t.historicalCeiling)} Ft (${t.ceilingDays??year.row.days} plafonnap × ${number.format(t.historicalCeiling/(t.ceilingDays??year.row.days))} Ft).`;
    } else if('row' in year)text=`${number.format(year.row.regular)} Ft kereset, ${number.format(year.row.bonus)} Ft jutalom, ${number.format(year.row.exempt)} Ft adómentes, ${year.row.days} osztónap${year.status==='reported-partial-year'?' (a PDF által lefedett évrész)':''}.`;
    else if(year.status==='unavailable') {
      text=year.issues.map(code=>messages[code]).join(' ')||'Nem támogatott éves adat.';
      if(year.absenceFailure==='ambiguous-owner')text+=' Nem állapítható meg egyértelműen, melyik jogviszonyhoz tartozik a távollét.';
      if(year.absenceFailure==='multiple-service-unresolved')text+=' Több munkaviszony arányos szolgálati idejének együttes számítása még nem igazolt.';
      if(year.absenceFailure==='bonus-service-base-unresolved')text+=' A munkabér önmagában nem éri el a minimálbért; a jutalom figyelembevétele az arányos szolgálati időnél külön vizsgálatot igényel.';
      if(year.absenceFailure==='above-daily-ceiling')text+=' A kereset meghaladja a feltételezett csökkentett plafont; az összeg felosztása nem igazolt.';
      if(year.absenceFailure==='historical-low-pay')text+=' A történeti járulékalap és az arányos szolgálati idő nem igazolt.';
      if(year.absenceFailure==='monthly-floor-unresolved')text+=' A járulékfizetési alsó határ alkalmazása a közölt adatokból nem állapítható meg.';
      if(year.absenceFailure==='missing-date-for-minimum')text+=' A pontos távolléti napok hiányában az arányos szolgálati idő nem állapítható meg.';
      if(year.issues.includes('no-earnings-record')&&year.issues.includes('missing-earnings')&&!year.issues.includes('conditional-benefit'))text+=' Az elismert szolgálati idő önmagában nem igazolja a kereset összegét. A hiányzó kereseti adat nem nulla kereset; okirati igazolás és adategyeztetés lehetséges (Tny. 43. § (3)). A minimálbérrel történő pótlás nem automatikus, a Tny. 22. § (4)–(5) szerinti feltételektől függ.';
      if(year.year<1997&&(review.concurrentService?.overlapYears.includes(year.year)||year.issues.includes('overlapping-earnings')||year.issues.includes('overlapping-insurance')||year.issues.includes('insured-income-regime')))text+=' 1997 előtt a főfoglalkozás és a mellékfoglalkozás beszámíthatósága külön szabálytól függ; a szükséges munkaidő, jogviszonybesorolás vagy történeti szabály nem minden esetben állapítható meg. Nem választunk a keresetek közül találgatással.';
    }
    else text=year.status==='outside-document'?'A dokumentum időszakán kívül; nincs beszámított további kereset.':'Nincs forrássor; nincs beszámított további kereset.';
    if((year.status==='reported'||year.status==='reported-partial-year')&&year.profitShareGross)text+=` A jutalom összege tartalmazza a külön közölt ${number.format(year.profitShareGross)} Ft részesedést (feltételezett adóköteles, nem rendszeres kereset).`;
    if(year.status==='concurrent-baseline')text+=' Párhuzamos jogviszonyok arányos szolgálati ideje: nem számítottuk ki; feltételezésként az egyedi biztosítási napokat csökkentés nélkül használjuk.';
    if(year.monthlyContributionFloor) {
      const t=year.monthlyContributionFloor;
      text+=` Havi járulékalap (feltételezés): közölt munkabér ${number.format(t.reportedWage)} Ft, többletalap ${number.format(t.adjustment)} Ft, figyelembe vett alap ${number.format(t.pensionBase)} Ft.`;
      for(const m of t.months)text+=` ${m.month}: ${number.format(m.reportedWage)} / ${number.format(m.floor)} / ${number.format(m.pensionBase)} Ft (bér / alsó határ / alap).`;
    }
    if(year.contributionFloor) {
      const t=year.contributionFloor;
      text+=` Járulékfizetési alsó határ (feltételezés, ${t.month}): közölt munkabér ${number.format(t.reportedWage)} Ft, alsó határ ${number.format(t.floor)} Ft, figyelembe vett alap ${number.format(t.pensionBase)} Ft.`;
    }
    if(year.contributionFloorUnresolved)text+=' A havi járulékfizetési alsó határ nem ellenőrizhető; a korábbi egyszerűsített alapot megtartjuk.';
    if(year.ordinarySoleProprietorService)text+=' Általános biztosított egyéni vállalkozói jogviszonyt feltételezve a Tny. 39. § (1) szerinti arányos csökkentés nem alkalmazandó; az elismert napok változatlanok.';
    if(year.ordinaryCompanyService)text+=' Általános társas vállalkozói jogviszonyt feltételezve a Tny. 39. § (1) szerinti arányos csökkentés nem alkalmazandó; az elismert napok változatlanok.';
    if(year.mandateServiceUnresolved)text+=' Megbízási arányos szolgálati idő: nem számítottuk ki, az elismert napokat csökkentés nélkül használjuk.';
    if(year.status==='reported-base-baseline'&&year.proportionalService)text+=' A közölt megbízási járulékalapból számított szolgálati idő (feltételezés).';
    if(year.sequentialService) {
      const t=year.sequentialService;
      text+=' Jogviszonyonkénti arányos szolgálati idő (feltételezés):';
      for(const p of t.periods)text+=` ${p.category==='employee'?'Munkaviszony':'Megbízás'} (${p.start}–${p.end}): ${number.format(p.service.gross)} Ft / ${number.format(p.service.minimumWageTotal)} Ft minimálbér × ${p.service.insuredDays} nap, legfeljebb ${p.service.insuredDays} nap, felfelé kerekítve: ${p.service.amountDays} nap.`;
      text+=` Összesen ${t.amountDays} nap (−${t.insuredDays-t.amountDays} nap).`;
    } else if(year.status==='sequential-wage-mandate-baseline')text+=' Arányos szolgálati idő: nem számítottuk ki, az elismert napokat csökkentés nélkül használjuk.';
    if(year.proportionalService) {
      const t=year.proportionalService,p=t.paidPeriod;
      text+=` Arányos szolgálati idő (feltételezés): ${number.format(t.gross)} Ft / ${Number.isInteger(t.minimumWageTotal)?'':'kb. '}${number.format(t.minimumWageTotal)} Ft minimálbér × ${p?.days??t.insuredDays} nap, legfeljebb a kereseti napok száma, felfelé kerekítve: ${p?.amountDays??t.amountDays} nap.`;
      if(p)text+=` ${t.months} teljes kereseti hónap, ${p.partialMonthDays} tört havi kereseti nap; ${p.sicknessDays} táppénzes nap teljes értékkel beszámítva.`;
      text+=` Összesen ${t.amountDays} nap (−${t.insuredDays-t.amountDays} nap).`;
    }
    years.append(el('li',`${year.year}: ${text}`));
  }
  details.append(years);calculationDetails.append(details);section.append(calculationDetails);
  if(expert.childElementCount>1)section.append(expert);
  return section;
}

interface ReviewForm {
  readFields(): FormFields;
  writeRows(rows: readonly RowFields[]): void;
  invalidate(): void;
  focusYear(year:number): void;
  focusOrdinary(year:number): void;
  resetAll(): void;
}
const stateLabels:Record<YearStatus,string>={
  pending:'Ellenőrzésre vár', changed:'Módosítva – újra ellenőrizendő', unsupported:'Nem támogatott eset',
  imported:'Átvéve és ellenőrizve', manual:'Kézzel ellenőrizve', 'no-earnings':'Kereset nélküli évként ellenőrizve', partial:'Részleges javaslat átvéve', 'simplified-manual':'Részleges kézi adat elfogadva', omitted:'Kihagyva a hiányos tesztszámításból',
};
/** Separate in-memory scenario; never changes the PDF-only audit or export. */
function renderRecentEmployment(review:RegistryReview,years:PreparationAcceptance,window:{from:string;to:string},baseline:ReturnType<typeof estimateSupplementedPdf>['result'],resultFirst:boolean):HTMLElement {
  const panel=el('section');panel.className='pdf-recent-employment';
  const forecastWindow=review.coverage&&forecastEmploymentWindow(review.coverage.end);
  panel.append(el('h3','3. A PDF utáni keresetek megadása'),
    el('p',`Adja meg havi bruttó bérét. Bér- vagy munkaidőváltozáskor vegyen fel új sort. Teljes hónapok: ${window.from} – ${forecastWindow?.to??window.to}.`));
  const employmentScope=el('details');employmentScope.className='scope';
  employmentScope.append(el('summary','Milyen keresetet adhat meg?'),
    el('p','Egyetlen folyamatos munkaviszony, teljes hónapokkal. A PDF-ben részben szereplő év, tört hónap, más jogviszony vagy ellátás még nem adható meg.'),
    el('p','Csak rendszeres, teljes havi bruttó munkabér (egyben a teljes járulékalap), fizetés nélküli nap, külön jutalom, egyéb jövedelem vagy eltérő járulékszabály nélkül. A szokásos levonásokkal számolunk.'));
  panel.append(employmentScope,el('p','Egy folyamatos munkaviszony, jutalom, egyéb jövedelem és fizetés nélküli napok nélkül. A meg nem adott hónapokra nem számolunk bért vagy szolgálati időt.'));
  const rows=el('div'),result=el('div');result.setAttribute('aria-live','polite');
  const forecastResult=el('div');forecastResult.setAttribute('aria-live','polite');
  type Entry={node:HTMLElement;from:HTMLInputElement;to:HTMLInputElement;gross:HTMLInputElement;hours:HTMLInputElement};
  const entries:Entry[]=[];
  const testHint=el('p');testHint.className='muted';testHint.setAttribute('role','status');
  const testAction=button(resultFirst?'Újraszámítás a megadott bérekkel (2026)':'Kiegészített tesztszámítás',()=>apply());
  if(resultFirst)testAction.className='primary';
  const updateTestAvailability=()=>{
    const beyond=entries.some(e=>e.from.value>window.to||e.to.value>window.to);
    testAction.disabled=beyond;
    testHint.textContent=beyond?`A 2026. évi teszt csak ${window.to}-ig számolhat. A későbbi bérsorokat a 2027. évi előrejelzés használja; a 2026. évi teszthez módosítsa az időszakot.`:`2026. évi összehasonlító teszt: legfeljebb ${window.to}-ig.`;
  };
  const invalidate=()=>{result.replaceChildren();forecastResult.replaceChildren();updateTestAvailability();};
  const forecastFields=el('div');forecastFields.className='pdf-forecast-fields';
  const field=(node:HTMLElement,title:string,type:string,value:string)=>{
    const label=el('label',title),input=el('input');input.type=type;input.value=value;
    if(type==='month'){input.min=window.from;input.max=forecastWindow?.to??window.to;input.placeholder='ÉÉÉÉ-HH';}
    else if(type==='number') {input.inputMode='numeric';input.min='1';input.step='1';}
    label.append(input);node.append(label);input.addEventListener('input',node===forecastFields?()=>forecastResult.replaceChildren():invalidate);return input;
  };
  const add=()=>{
    if(entries.length>=24)return;
    invalidate();
    const last=entries.at(-1)?.to.value;
    const next=last&&/^202[56]-(0[1-9]|1[0-2])$/.test(last)?new Date(Date.UTC(Number(last.slice(0,4)),Number(last.slice(5)),1)).toISOString().slice(0,7):window.from;
    const from=next<=(forecastWindow?.to??window.to)?next:'',end=from?(from>window.to?from:from.slice(0,4)===window.to.slice(0,4)?window.to:`${from.slice(0,4)}-12`):'';
    const node=el('div');node.className='pdf-recent-row';
    const entry:Entry={node,from:field(node,'Kezdő hónap','month',from),to:field(node,'Utolsó hónap','month',end),gross:field(node,'Havi bruttó (Ft)','number',''),hours:field(node,'Napi munkaóra','number','8')};
    entry.hours.max='8';entry.gross.max='1000000000';
    node.append(button('Sor törlése',()=>{entries.splice(entries.indexOf(entry),1);node.remove();invalidate();}));
    entries.push(entry);rows.append(node);updateTestAvailability();
  };
  const detailedAmount=(r:typeof baseline):number|undefined=>{
    const d=r.detailed;
    if(d.status==='calculated'||d.status==='conditional-calculated')return d.calculation.final;
    if(d.status==='favourable-calculated')return (d.comparison.preferred==='included'?d.comparison.included:d.comparison.excluded).final;
  };
  const apply=()=>{
    result.replaceChildren();updateTestAvailability();
    if(testAction.disabled)return;
    try {
      const periods:RecentEmploymentPeriod[]=entries.map(e=>({from:e.from.value,to:e.to.value,monthlyGross:Number(e.gross.value),dailyHours:Number(e.hours.value)}));
      const {supplement,result:r,qualifications}=estimateSupplementedPdf(review,periods,years);
      const diff=(n:number)=>`${n>0?'+':''}${number.format(n)} Ft/hó`;
      const format=(n:number)=>`${number.format(n)} Ft`;
      const amount=el('p',format(r.simplified.final));amount.className='amount';
      const cards=el('div');cards.className='pdf-estimate-comparison';const simple=el('div'),detail=el('div');
      simple.append(el('h4','Kiegészített egyszerűsített teszt'),amount,renderResultQualifications(qualifications,'simplified'),el('p',`Változás a PDF-alapösszeghez képest: ${diff(r.simplified.final-baseline.simplified.final)}.`));
      const d=detailedAmount(r),before=detailedAmount(baseline);
      detail.append(el('h4','Kiegészített részletes teszt'));
      if(d!==undefined){const a=el('p',format(d));a.className='amount';detail.append(a,renderResultQualifications(qualifications,'detailed'));if(before!==undefined)detail.append(el('p',`Változás a PDF-alapösszeghez képest: ${diff(d-before)}.`));}
      else detail.append(el('p','A részletes változat nem érhető el.'));
      const comparisonDetails=el('details');comparisonDetails.className='pdf-amount-details';comparisonDetails.append(el('summary','Részletes összehasonlítás'),detail);
      cards.append(simple,comparisonDetails);result.append(cards,el('p',`További szolgálati idő: ${supplement.addedServiceDays} nap; az összeghez ${supplement.addedAmountDays} nap. Az összeghez figyelembe vett teljes szolgálati évek: ${r.simplified.serviceYears}; szorzó: ${number.format(r.simplified.percent)}%; osztónap: ${number.format(r.simplified.days)}.`));
      const annual=el('ul');for(const a of supplement.annual){const net=r.simplified.annual.find(n=>n.year===a.row.year)!;annual.append(el('li',`${a.row.year}: ${format(a.row.regular)} bruttó, ${format(net.net)} számított nettó, ${a.row.days} osztónap, ${a.service.amountDays} összeghez figyelembe vett szolgálati nap.`));}result.append(annual);
      if(supplement.uncoveredDays)result.append(el('p',`A PDF vége után még ${supplement.uncoveredDays} nap nincs lefedve; erre nem számolunk további keresetet vagy szolgálati időt.`));
      const notice=el('p','Feltételes, 2026. évi teszteredmény, nem nyugdíjbecslés. Az előző eredmények és szakértői részletek továbbra is csak a PDF-re vonatkoznak. Ez a teszt nem 2027. évi előrejelzés.');notice.className='notice';result.append(notice);
    } catch(error) {
      const message=el('p',error instanceof RangeError?error.message:'A kiegészített tesztszámítás nem végezhető el.');message.className='pdf-blocked-heading';message.setAttribute('role','alert');result.append(message);
    }
  };
  const actions=el('div');actions.className='pdf-scenario-actions';actions.append(button('Új béridőszak',add));
  const legacyDetails=resultFirst?undefined:el('details');
  const testSection=legacyDetails??el('section');testSection.className='pdf-recent-test';
  if(legacyDetails){legacyDetails.open=!forecastWindow;legacyDetails.append(el('summary','2026. évi összehasonlító teszt (nem előrejelzés)'));}
  testSection.append(testHint,testAction,result);
  add();panel.append(rows,actions);
  if(resultFirst)panel.append(testSection);
  if(forecastWindow) {
    const forecast=el('section');forecast.className='pdf-retirement-forecast';
    forecast.append(el('h3','4. Tervezett nyugdíj 2027-ben – feltételes előrejelzés'),
      el('p','A fenti bérekkel számolunk. 2027-re csak szolgálati idő adható meg, kereset és ellátás nem.'));
    const date=field(forecastFields,'Tervezett kezdőnap','date','2027-01-01');date.min='2027-01-01';date.max='2027-12-31';
    const growth=field(forecastFields,'Várható országos nettó bérnövekedés 2026-ban (%)','number','10');growth.min='-50';growth.max='100';growth.step='0.1';growth.inputMode='decimal';
    const extra=field(forecastFields,'Várható szolgálati napok 2027-ben (kereset nélkül)','number','0');extra.min='0';extra.max='364';
    forecast.append(forecastFields,el('p','A 2027-es hivatalos szorzók helyett a megadott bérnövekedéssel, a 2026-os szabályok szerint számolunk.'));
    const forecastScope=el('details');forecastScope.className='scope';forecastScope.append(el('summary','Hogyan számolunk 2027-re?'),el('p','A 10% csak módosítható példafeltevés, nem hivatalos adat. A 2025-ig terjedő valorizációs szorzókat ezzel módosítjuk; a 2026. évi keresetet nem valorizáljuk. A 2026. évi számítási szabályokat használjuk szemléltetésként, a 2027. évi minimumot, jogszabályváltozásokat és új szorzókat még nem alkalmazzuk.'));forecast.append(forecastScope);
    const forecastAction=button('2027. évi előrejelzés',()=>{
      forecastResult.replaceChildren();
      try {
        if(!/^-?\d+(?:\.\d)?$/.test(growth.value)||!extra.value.trim())throw new RangeError('Adja meg a feltételezett növekedést és szolgálati napokat.');
        const periods=entries.map(e=>({from:e.from.value,to:e.to.value,monthlyGross:Number(e.gross.value),dailyHours:Number(e.hours.value)}));
        const sensitivity=forecastPdf2027Sensitivity(review,periods,{start:date.value,growthTenths:Math.round(Number(growth.value)*10),extraServiceDays:Number(extra.value)},years);
        const r=sensitivity.central;
        forecastResult.append(el('h4',`Havi előrejelzés – ${date.value}`));
        const format=(n:number)=>`${number.format(n)} Ft`;
        const signed=(n:number)=>`${n>0?'+':''}${format(n)}`;
        const first=r.supplement.annual[0]!,last=r.supplement.annual.at(-1)!;
        forecastResult.append(el('p',`Megadott béridőszak: ${first.from.slice(0,7)} – ${last.to.slice(0,7)}.`));
        if(r.supplement.uncoveredDays){
          const gap=el('p',`${r.supplement.uncoveredDays} nap nincs lefedve a PDF vége és 2026 vége között. Ezekre nem számolunk bért vagy szolgálati időt. Ha dolgozott, adja meg a hiányzó hónapokat.`);gap.className='notice';forecastResult.append(gap);
        }
        const cards=el('div');cards.className='pdf-estimate-comparison';
        const card=el('div');card.append(el('h4','Egyszerűsített előrejelzés'));
        const amount=el('p',`${number.format(r.simplified.final)} Ft/hó`);amount.className='amount';card.append(amount,renderResultQualifications(r.qualifications,'simplified'));
        const range=el('p',`${number.format(sensitivity.rates.lower/10)}–${number.format(sensitivity.rates.upper/10)}% bérnövekedéssel: ${number.format(sensitivity.lower.simplified.final)} – ${number.format(sensitivity.upper.simplified.final)} Ft/hó.`);range.className='pdf-forecast-range';card.append(range);
        cards.append(card);forecastResult.append(cards);
        const warning=el('p','Ez előrejelzés, nem hivatalos nyugdíjszámítás. A hiányzó adatok, a feltételezések és a még nem vizsgált ellátások miatt az összeg eltérhet. A jogosultságot nem vizsgáljuk.');warning.className='notice';forecastResult.append(warning);
        const section=el('details');section.className='pdf-forecast-sensitivity';
        section.append(el('summary','Részletes összehasonlítás és további változatok'),el('p',`Részletes előrejelzés: ${r.detailed?format(r.detailed.final)+'/hó':'nem érhető el'}.`),el('p','A megadott bérnövekedés mellett alacsonyabb és magasabb értékkel is számolunk (legfeljebb 2 százalékpont eltéréssel). Csak a bérnövekedés változik; a hiányzó adatok és a jövőbeli szabályok hatását ez nem mutatja.'),el('p',`Teljes szolgálati évek az összeghez: ${r.simplified.serviceYears}; szorzó: ${number.format(r.simplified.percent)}%; osztónap: ${number.format(r.simplified.days)}. 2027-ben feltételezett szolgálati idő: ${r.simplified.extraServiceDays} nap.`));
        const scroll=el('div');scroll.className='table-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Keresetnövekedési forgatókönyvek, görgethető táblázat');const table=el('table'),head=el('thead'),headers=el('tr');
        for(const label of ['Forgatókönyv','Keresetnövekedés','Egyszerűsített (Ft/hó)','Részletes (Ft/hó)']){const th=el('th',label);th.scope='col';headers.append(th);}
        head.append(headers);table.append(head);const body=el('tbody');
        for(const [title,key] of [['Alacsonyabb növekedés','lower'],['Megadott növekedés','central'],['Magasabb növekedés','upper']] as const){
          const tr=el('tr'),th=el('th',title);th.scope='row';tr.append(th,el('td',`${number.format(sensitivity.rates[key]/10)}%`),el('td',number.format(sensitivity[key].simplified.final)),el('td',sensitivity[key].detailed?number.format(sensitivity[key].detailed.final):'Nem érhető el'));body.append(tr);
        }
        table.append(body);scroll.append(table);section.append(scroll);forecastResult.append(section);
        const b=sensitivity.breakdown,explanation=el('details');explanation.className='pdf-forecast-breakdown';
        explanation.append(el('summary','Miből áll össze az összeg?'),el('p','Először a béreket, majd a szolgálati időt, végül a bérnövekedést vesszük figyelembe. Más sorrendben az egyes hatások eltérhetnek.'));
        const parts=el('dl');for(const [label,value] of [['PDF-alapösszeg (2026)',format(b.baseline)],['További keresetek hatása',signed(b.earnings)],['További szolgálati idő hatása',signed(b.service)],['Bérnövekedés hatása',signed(b.valorisation)],['Egyszerűsített előrejelzés',format(b.final)]])parts.append(el('dt',label!),el('dd',value!));
        explanation.append(parts);forecastResult.append(explanation);
      } catch(error) {const message=el('p',error instanceof RangeError?error.message:'Az előrejelzés nem végezhető el.');message.className='pdf-blocked-heading';message.setAttribute('role','alert');forecastResult.append(message);}
    });forecastAction.className='primary';forecast.append(forecastAction,forecastResult);panel.append(forecast);
  }
  if(!resultFirst)panel.append(testSection);
  return panel;
}

function button(text:string,action:()=>void) {
  const b=el('button',text);b.type='button';b.className='secondary';b.addEventListener('click',action);return b;
}
export function installPdfReview(form:ReviewForm) {
  const file=document.querySelector<HTMLInputElement>('#pdf-file')!;
  const start=document.querySelector<HTMLInputElement>('#start')!;
  const pdfStatus=document.querySelector<HTMLElement>('#pdf-status')!;
  const baselineOutput=document.querySelector<HTMLElement>('#pdf-estimate')!;
  const status=el('p');status.setAttribute('role','status');
  const output=document.querySelector<HTMLElement>('#pdf-review')!;
  const clear=document.querySelector<HTMLButtonElement>('#pdf-clear')!;
  const sourceDialog=installSourceDialog();
  let current:AbortController|undefined,session:PrefillSession|undefined;
  const controls=new Map<number,{state:HTMLElement;select?:HTMLInputElement;manual:HTMLButtonElement;empty:HTMLButtonElement}>();
  let summary:HTMLElement|undefined,transfer:HTMLButtonElement|undefined,batch:HTMLButtonElement|undefined;
  function reset() {
    sourceDialog.reset();
    current?.abort();current=undefined;session=undefined;controls.clear();summary=undefined;transfer=undefined;batch=undefined;
    file.value='';file.disabled=false;start.disabled=false;output.replaceChildren();output.hidden=true;baselineOutput.replaceChildren();baselineOutput.hidden=true;status.textContent='';pdfStatus.textContent='';clear.disabled=true;
  }
  function refresh() {
    if(!session)return;
    const fields=form.readFields();
    for(const [year,c] of controls) {
      const state=session.status(fields,year), row=fields.rows.find(r=>r.year===year)!;
      const filled=hasEnteredValues(row);
      c.state.textContent=stateLabels[state];c.state.className=['pending','changed','unsupported','partial','simplified-manual','omitted'].includes(state)?'pdf-warning':'pdf-candidate';
      c.manual.disabled=state==='unsupported'||!filled;c.empty.disabled=state==='unsupported'||filled;
      const entry=session.review.years.find(y=>y.year===year)!;
      const incomplete=session.simplified&&entry.issues.length>0&&(entry.sources.length>0||entry.insuranceSources.length>0);
      c.manual.textContent=incomplete?'Részleges kézi adat elfogadása':'Megadott adat ellenőrizve';
      c.empty.textContent=incomplete?'Év kihagyása (részleges)':'Nincs kereset';
      c.manual.setAttribute('aria-label',`${year}: ${c.manual.textContent}`);c.empty.setAttribute('aria-label',`${year}: ${c.empty.textContent}`);
      if(c.select){c.select.disabled=filled||state==='unsupported'||(!entry.candidate&&!session.simplified);if(c.select.disabled)c.select.checked=false;}
    }
    const pending=session.pending(fields).length;
    summary!.textContent=pending?`${pending} év ellenőrzése még szükséges. A kézi tesztszámítás addig nem indítható.`:(session.simplified?'Minden évhez rögzített döntés tartozik. A hiányos tesztszámítás nem nyugdíjbecslés. ':'Minden év ellenőrzött. ')+'Ellenőrizze a teljes szolgálati időt és erősítse meg a számítás feltételeit.';
    batch!.disabled=!session.blankReviewYears(fields).length;
    transfer!.disabled=![...controls.values()].some(c=>c.select?.checked&&!c.select.disabled);
  }
  function apply() {
    if(!session)return;
    const selected=[...controls].filter(([,c])=>c.select?.checked&&!c.select.disabled).map(([year])=>year);
    if(!selected.length)return;
    const partial=selected.filter(year=>!session!.review.years.find(y=>y.year===year)!.candidate);
    if(partial.length&&!window.confirm(`Részleges javaslatok: ${partial.join(', ')}. A ki nem választott forrássorok jövedelme és esetleges további osztónapjai kimaradnak. Ez nem kedvezőbb vagy teljes jogszabály szerinti számítás; az összeg magasabb vagy alacsonyabb is lehet. Átveszi a forrással ellenőrzött részleges adatokat?`))return;
    if(!window.confirm('A kijelölt éves javaslatokat összevetette a forrásdokumentummal, és a normál keresetként való besorolásukat, valamint az osztónapokat is ellenőrizte? Csak üres sorokba kerülnek adatok.'))return;
    try {
      const proposed=session.planTransfer(form.readFields(),selected);
      form.writeRows(proposed);session.confirmTransfer(form.readFields(),selected);
      status.textContent=`${proposed.length} év átvéve (${partial.length} részleges). A többi évet és a szolgálati időt külön ellenőrizze.`;
    } catch {status.textContent='Az átvétel nem igazolható. Ellenőrizze a kalkulátor mezőit; meglévő adatokat nem írunk felül.';}
    refresh();
  }
  function manual(year:number,kind:'manual'|'no-earnings') {
    if(!session)return;
    const entry=session.review.years.find(y=>y.year===year)!;
    const incomplete=session.simplified&&entry.issues.length>0&&(entry.sources.length>0||entry.insuranceSources.length>0);
    const message=incomplete?`${year}: ${kind==='manual'?'Csak az önállóan ellenőrzött, normál számításhoz alkalmas keresetet és hozzá tartozó osztónapokat használja?':'Kihagyja az egész év keresetét és osztónapjait?'} A fennmaradó tételek nem tekinthetők nulla keresetnek vagy jogszerűen kizárt ellátásnak. Az eredmény hiányos, magasabb vagy alacsonyabb is lehet.`:kind==='manual'
      ? `${year}: a kalkulátorban szereplő keresetet, osztónapokat és a történeti felső határt (ha szükséges) független forrásból ellenőrizte? Az adott év teljes, és nem igényel a felület által nem támogatott különleges számítást?`
      : `${year}: függetlenül ellenőrizte, hogy erre az évre nincs figyelembe veendő kereset vagy osztónap, és nincs megoldatlan különleges eset? Az üres PDF-mező önmagában nem elegendő.`;
    if(!window.confirm(message))return;
    try {if(incomplete)session.resolveSimplified(form.readFields(),year,kind==='manual'?'simplified-manual':'omitted');else session.resolveManually(form.readFields(),year,kind);form.invalidate();status.textContent=`${year}. év ellenőrzése rögzítve.`;}
    catch {status.textContent='Az év nem jelölhető ellenőrzöttnek. Ellenőrizze az adatokat és a támogatott eseteket.';}
    refresh();
  }
  function render(review:RegistryReview) {
    const count=review.years.filter(y=>y.candidate!==null).length,partialCount=review.years.filter(y=>y.partialCandidate).length;
    baselineOutput.replaceChildren(renderPdfResult(review));baselineOutput.hidden=false;
    output.replaceChildren(el('h3','Éves adatok ellenőrzése – kézi fejlesztői teszt'),el('p',`Kiolvasott forrássorok a számítás időszakából: ${review.sourceRecords.insurance.length} jogviszony, ${review.sourceRecords.earnings.length} jövedelmi vagy bér nélküli sor.`),el('p',`${count} teljes és ${partialCount} részleges javaslat készült; ${review.years.length-count-partialCount} évhez nincs átvehető javaslat. A részleges és hiányzó adatok külön ellenőrzést igényelnek. Jelölje ki a forrással összevetett javaslatokat. Már kitöltött sorokat nem írunk felül.`));
    if(review.coverage) output.append(el('p',`A határozatban talált időszak: ${review.coverage.start} – ${review.coverage.end}; jogosultsági szolgálati idő: ${review.coverage.years} év ${review.coverage.days} nap. A nyugdíj kezdőnapjáig és az összeghez elismert időt kézzel adja meg; ezt nem másoljuk át.`));
    for(const code of review.serviceIssues) output.append(el('p',messages[code]));
    if(review.layoutIssues.length) {
      const details=el('details');details.append(el('summary','Szerkezeti hibák helye és típusa'));
      const list=el('ul');
      const descriptions:Record<string,string>={'invalid-page':'Érvénytelen oldalméret','unrecognised-header':'Ismeretlen táblázatfejléc','unrecognised-page':'Nem azonosítható oldal','no-rows':'Nincs azonosítható adatsor','invalid-row':'Érvénytelen adatsor vagy számmező','column-boundary':'Dátum vagy szám átnyúlik egy oszlophatáron','unowned-continuation':'Nem azonosítható sorhoz tartozó folytatás','unanchored-cell':'Nem egyértelmű sorhoz tartozó dátum vagy számmező','unanchored-serial':'Dátum nélküli sorszám','missing-table':'Hiányzó táblázat','serial-sequence':'Hiányzó vagy ismétlődő sorszám'};
      for(const {page,code} of review.layoutIssues) list.append(el('li',`${page?`${page}. oldal`:'Dokumentum'}: ${descriptions[code]??'Ismeretlen szerkezeti hiba'}`));
      details.append(list);output.append(details);
    }
    if(review.years.some(y=>y.conditionalSources.length)) output.append(el('p','Kedvezőbb számítás: az ellátások és az alattuk szerzett keresetek jogi ellenőrzést igényelnek. A teljes jogszabály szerinti kedvezőbb számítás még nem támogatott.'));
    const enable=button('Hiányos tesztszámítás engedélyezése',()=>{
      if(!session||!window.confirm('A részleges számítás nem nyugdíjbecslés. A nem támogatott tételek kihagyása felfelé vagy lefelé torzíthatja az eredményt. Az éves hiányokat egyenként kell elfogadni. A mód a PDF törléséig aktív. Folytatja?'))return;
      session.enableSimplified();enable.disabled=true;enable.textContent='Hiányos tesztmód aktív';form.invalidate();refresh();
    });
    output.append(enable,el('p','Alapértelmezésben csak teljes javaslat vehető át. A részleges javaslatok külön engedélyezéssel vehetők át. A szerkezeti hibák és a nem azonosítható dokumentumidőszak továbbra is kizárják a számítást.'));
    output.append(el('p','A hiányzó vagy eltérő adatokat a lenti kézi kereseti táblázatban adja meg. Utána itt jelölje az évet ellenőrzöttnek. Kereset nélküli év csak külön megerősítéssel fogadható el. A kezdőnap módosításához törölje az adatokat, majd importálja újra a PDF-et.'));
    summary=el('p');summary.setAttribute('role','status');output.append(summary,status);
    output.append(el('p','Az éves javaslat hiánya önmagában nem jelenti, hogy a kiolvasás sikertelen volt vagy nincs kereset. A Forrássorok gombbal a nem átvehető évek kiolvasott adatai is megtekinthetők.'));
    const toolbar=el('div');toolbar.className='toolbar';
    const selectAll=button('Minden átvehető javaslat kijelölése',()=>{for(const c of controls.values())if(c.select&&!c.select.disabled)c.select.checked=true;refresh();});
    transfer=button('Kijelölt adatok átvétele',apply);transfer.disabled=true;
    batch=button('Üres, forrássor nélküli évek ellenőrzése',()=>{
      if(!session)return;
      const years=session.blankReviewYears(form.readFields());
      if(!years.length||!window.confirm(`Ezekben az években nincs azonosított forrássor: ${years.join(', ')}. Ez önmagában NEM igazolja a kereset hiányát. Független forrásból mindegyik évre ellenőrizte, hogy nincs figyelembe veendő kereset vagy osztónap, illetve különleges eset?`))return;
      try {session.resolveBlankYears(form.readFields(),years);form.invalidate();status.textContent=`${years.length} kereset nélküli év ellenőrzése rögzítve.`;}
      catch {status.textContent='A csoportos ellenőrzés nem rögzíthető.';}
      refresh();
    });
    toolbar.append(selectAll,transfer,batch);output.append(toolbar);
    const wrapper=el('div');wrapper.className='table-wrap pdf-table';wrapper.tabIndex=0;wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label','PDF éves adatok ellenőrzése');
    const table=el('table');const thead=el('thead'),tr=el('tr');
    for(const label of ['Év','Javasolt kereset (Ft)','Javasolt jutalom (Ft)','Javasolt adómentes (Ft)','Javasolt osztónap','Ellenőrzés és átvétel']) {const th=el('th',label);th.scope='col';tr.append(th);}
    thead.append(tr);const body=el('tbody');
    for(const y of review.years) {
      const tr=el('tr'),th=el('th',String(y.year));th.scope='row';tr.append(th);
      const c=y.candidate??y.partialCandidate;
      for(const value of c?[c.regular,c.bonus,c.exempt,c.days]:[null,null,null,null]) tr.append(el('td',value===null?'—':number.format(value)));
      const cell=el('td');
      cell.append(el('span',y.candidate?'Teljes javaslat (ellenőrizendő)':`${c?'Részleges javaslat.':'Nincs átvehető javaslat.'} ${y.issues.map(i=>messages[i]).join(' ')}`));
      cell.append(el('small',`Kiolvasott forrássorok: ${y.insuranceSources.length} jogviszony, ${y.sources.length} jövedelem vagy bér nélküli időszak.`));
      if(y.insuranceSources.length) cell.append(el('small',`Jogviszony (oldal/sorszám): ${y.insuranceSources.map(s=>`${s.page}/${s.serial}`).join(', ')}`));
      if(y.sources.length) cell.append(el('small',`Jövedelem (oldal/sorszám): ${y.sources.map(s=>`${s.page}/${s.serial}`).join(', ')}`));
      if(y.conditionalSources.length) cell.append(el('small',`Ellátásra utaló sorok (tábla, oldal/sorszám): ${y.conditionalSources.map(s=>`${s.table==='insurance'?'jogviszony':'jövedelem'} ${s.page}/${s.serial}`).join(', ')}`));
      const state=el('small');cell.append(state);
      const actions=el('div');actions.className='pdf-row-actions';
      let select:HTMLInputElement|undefined;
      if(c){select=el('input');select.type='checkbox';select.addEventListener('change',refresh);const label=el('label','Átveszem');label.className='check';select.setAttribute('aria-label',`${y.year}. évi javaslat átvétele`);label.prepend(select);actions.append(label);}
      const inspect=button(`Forrássorok (${y.insuranceSources.length+y.sources.length})`,()=>sourceDialog.show(review,y.year,y.issues.map(i=>messages[i])));
      inspect.setAttribute('aria-haspopup','dialog');inspect.setAttribute('aria-controls','pdf-source-dialog');
      const edit=button('Kereseti sorhoz',()=>form.focusYear(y.year));
      const checked=button('Megadott adat ellenőrizve',()=>manual(y.year,'manual'));
      const empty=button('Nincs kereset',()=>manual(y.year,'no-earnings'));
      for(const b of [inspect,edit,checked,empty]) b.setAttribute('aria-label',`${y.year}: ${b.textContent}`);
      const draft=ordinaryBaseDraft(review,y.year);
      if(draft){
        const stage=button('Jövedelemalap előtöltése (ellenőrizendő)',()=>{
          if(!session)return;
          const fields=form.readFields(),row=fields.rows.find(r=>r.year===y.year)!;
          if(!window.confirm('Csak a kiolvasott járulékalapot és szükség esetén a lehetséges járulékszabályt töltjük elő. A jogosult alapot, fizetési időszakot, jogcímet, plafont és osztónapokat külön ellenőrizze; ez nem az év jóváhagyása. Folytatja?'))return;
          try {form.writeRows([planOrdinaryDraft(session.review,fields.start,row)]);form.focusOrdinary(y.year);status.textContent='A jövedelemalap előtöltve; a többi mező és az év ellenőrzése még szükséges.';}
          catch {status.textContent='Az előtöltés nem lehetséges. A már kitöltött jövedelemalap mezőket nem írjuk felül.';}
          refresh();
        });
        cell.append(el('small',`Ellenőrizendő forrásalap: ${number.format(draft.gross)} Ft (${draft.page}/${draft.serial}).`));actions.append(stage);
      }
      const jenyi=jenyiSalaryDraft(review,y.year);
      if(jenyi){
        cell.append(el('small','A JENYI történeti adatszolgáltatási lap, nem önálló járulékszabály. A kereset csak a tényleges jogviszony ellenőrzése után kezelhető munkabérként.'));
        const stage=button('JENYI kereset előtöltése (ellenőrizendő)',()=>{
          if(!session)return;
          const fields=form.readFields(),row=fields.rows.find(r=>r.year===y.year)!;
          if(!window.confirm('Független forrásból ellenőrizte, hogy ez a JENYI sor főfoglalkozású munkaviszonyból származó, a normál munkavállalói levonással számítható kereset? Csak a kereset és jutalom mezőt másoljuk át; az osztónapokat, a plafont és az év többi jövedelmét külön ellenőrizze.'))return;
          try {form.writeRows([planJenyiSalaryDraft(session.review,fields.start,row)]);form.focusYear(y.year);status.textContent='A JENYI kereset előtöltve; az éves adatok ellenőrzése továbbra is szükséges.';}
          catch {status.textContent='A JENYI előtöltés nem lehetséges. Meglévő kereseti mezőket nem írunk felül.';}
          refresh();
        });
        actions.append(stage);
      }
      const divisor=divisorDraft(review,y.year);
      if(divisor){
        cell.append(el('small',`Ellenőrizendő osztónap: ${divisor.days}; biztosítási naptári nap: ${divisor.insuredDays}, párhuzamos: ${divisor.concurrentDays}, kereset hiánya miatt kizárt: ${divisor.excludedDays}. Nem szolgálati idő és nem járulékplafon.`));
        actions.append(button('Osztónap előtöltése (ellenőrizendő)',()=>{
          if(!session)return;
          const fields=form.readFields(),row=fields.rows.find(r=>r.year===y.year)!;
          if(!window.confirm('Ellenőrizte a jogviszonyok és a kereseti, bér nélküli időszakok összerendelését? Minden párhuzamos jogviszonyban keresettel ellátott napok számítanak. Ez az összes figyelembe veendő keresethez tartozó javaslat, részleges kereseti adatokhoz nem használható ellenőrzés nélkül. Csak az osztónap mezőt töltjük elő; a keresetet, járulékszabályt és plafont külön ellenőrizze. Ez nem az év jóváhagyása.'))return;
          try {form.writeRows([planDivisorDraft(session.review,fields.start,row)]);form.focusYear(y.year);status.textContent='Az osztónap előtöltve; az éves jövedelem és a számítási feltételek ellenőrzése még szükséges.';}
          catch {status.textContent='Az osztónap előtöltése nem lehetséges. Meglévő értéket nem írunk felül.';}
          refresh();
        }));
      }
      actions.append(inspect,edit,checked,empty);cell.append(actions);controls.set(y.year,{state,select,manual:checked,empty});
      tr.append(cell);body.append(tr);
    }
    table.append(thead,body);wrapper.append(table);output.append(wrapper);output.hidden=false;refresh();
  }
  file.addEventListener('change',async()=>{
    if(session)return;
    const selected=file.files?.[0];reset();if(!selected)return;
    if(!validStart(start.value)){pdfStatus.textContent='Előbb adjon meg egy 2026. évi nyugdíjkezdő napot.';return;}
    const controller=new AbortController();current=controller;clear.disabled=false;form.invalidate();pdfStatus.textContent='A helyi PDF ellenőrzése folyamatban…';
    try {
      const review=await readPdfReview(selected,start.value,controller.signal);
      if(current!==controller)return;
      session=new PrefillSession(review);start.disabled=true;file.disabled=true;
      render(review);pdfStatus.textContent='A helyi PDF-feldolgozás elkészült. Az automatikus tesztszámítás eredménye vagy a korlátai alább láthatók.';
    } catch {
      if(current===controller) {reset();pdfStatus.textContent='A PDF nem olvasható biztonságosan vagy nem támogatott. Ellenőrizze, hogy a fájl támogatott PDF-kimutatás-e.';}
    } finally {if(current===controller) current=undefined;}
  });
  clear.addEventListener('click',()=>{
    if(!session){reset();return;}
    if(window.confirm('A PDF ellenőrzésének törlése a kalkulátor összes adatát is törli, hogy ne maradjon hiányos kereseti előzmény. Folytatja?'))form.resetAll();
  });
  start.addEventListener('input',()=>{if(!session)reset();});
  window.addEventListener('pagehide',()=>form.resetAll());
  file.disabled=false;
  return {reset,refresh,incompleteYears(fields:FormFields){return session?.incompleteYears(fields)??[];},assertReady(fields:FormFields){
    if(current)throw new FormError('Várja meg a PDF ellenőrzésének végét, vagy törölje a PDF-et.','pdf-file');
    if(!session)return;
    if(fields.start!==session.review.start)throw new FormError('A kezdőnap eltér a PDF ellenőrzésétől. Törölje az adatokat és importálja újra.','pdf-review');
    const pending=session.pending(fields);
    if(pending.length)throw new FormError(`A PDF alapján ${pending.length} év még ellenőrizendő vagy nem támogatott a kézi tesztben. A kézi tesztszámítás nem végezhető el.`, 'pdf-review');
  }};
}
