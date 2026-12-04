/** Static Hungarian guidance for the supported 2026 preview. No input values or network access. */
export interface HelpTopic {
    title: string;
    short: string;
    paragraphs: readonly string[];
    source: string;
}
export const helpTopics = {
    start: {
        title: 'Nyugdíj kezdőnapja',
        short: 'A nyugdíj megállapításának kért kezdőnapja.',
        paragraphs: [
            'A kereseteket a megadott kezdőnapot megelőző napig vesszük figyelembe. Például 2026. december 1-jei kezdőnap esetén november 30. az utolsó nap.',
            'Az előnézet csak 2026. évi kezdőnapot kezel. A jogosultságot és a tényleges kezdőnapot nem állapítja meg.',
        ],
        source: 'Tny. 18. és 22. §; MÁK önkiszolgáló nyugdíjkalkulátor.',
    },
    service: {
        title: 'Elismert szolgálati idő',
        short: 'A hatóság által elismert idő, teljes évben és további napban.',
        paragraphs: [
            'A szolgálati időt a nyugdíjbiztosítási iratok alapján adja meg, ne a kereseti sorok osztónapjainak összegéből számítsa ki. A teljes évek számításakor egy év 365 nap.',
            'Például 40 év és 120 nap esetén az év mezőbe 40, a további nap mezőbe 120 kerül. A szolgálati idő szerinti százalékos szorzó a teljes évek számától függ.',
        ],
        source: 'Tny. 20. §, 43. § és 2. melléklet.',
    },
    reduced: {
        title: 'Arányos szolgálati idő',
        short: 'A nyugdíj összegéhez elismert idő rövidebb is lehet.',
        paragraphs: [
            'Bizonyos alacsony járulékalapú időszakoknál a jogosultság és a nyugdíj összegének megállapításához eltérő szolgálati idő tartozhat.',
            'A kézi tesztűrlapon az iratokban szereplő két külön időtartam megadható. Az automatikus PDF-teszt egyes munkaviszonyoknál feltételezéssel számol arányos időt; a többi időszakot nem arányosítja. A 15 évnél rövidebb, összeghez elismert idő esetén a törvény szerinti csökkentett szorzót alkalmazzuk; a jogosultság szolgálatiidő-feltétele nem változik.',
        ],
        source: 'Tny. 39. §; MÁK: A nyugdíj összegének meghatározása.',
    },
    regular: {
        title: 'Kereset jutalom nélkül',
        short: 'A nyugdíjalapba beszámító bruttó kereset, jutalom nélkül.',
        paragraphs: [
            'A nyugdíjalapot képező, megfelelően besorolt bruttó keresetet adja meg forintban. Nem a kézhez kapott nettó fizetést kell beírni: a jogszabály szerinti levonásokat a kalkulátor végzi.',
            'Ha a nyilvántartás teljes összege jutalmat is tartalmaz, azt ne számítsa be kétszer. Például 300 000 Ft rendes kereset és 20 000 Ft jutalom esetén a két mezőbe 300 000, illetve 20 000 kerül.',
        ],
        source: 'Tny. 22. §; 168/1997. (X. 6.) Korm. rendelet 14–15. §.',
    },
    bonus: {
        title: 'Jutalom',
        short: 'A külön besorolt jutalomjellegű, beszámítható bruttó jövedelem.',
        paragraphs: [
            'A jutalmat külön mezőben kell megadni, mivel a történeti adószámításban eltérő kezelés vonatkozhat rá. A pontos besorolást a nyilvántartás és az alkalmazandó jogszabály alapján kell ellenőrizni.',
            'A járulékfizetési felső határt meghaladó, rendes keresetet és jutalmat egyaránt tartalmazó összeg felosztása külön ellenőrzést igényel. Az előnézet nem találgatja ezt a felosztást.',
        ],
        source: '168/1997. (X. 6.) Korm. rendelet 15. §; MÁK számítási példák.',
    },
    exempt: {
        title: 'Adómentes járulékköteles kereset',
        short: 'A külön kezelt adómentes járulékalap 1988–1990-ben.',
        paragraphs: [
            'Az 1988–1990 közötti években külön mezőben adható meg az adómentes, de járulékfizetési kötelezettség alá eső, nyugdíjalapot képező kereset.',
            'Ne ide írja az összes adómentes jövedelmet: csak az e kategóriába jogszerűen besorolt összeget. Ha ilyen nem volt, a mező üresen hagyható.',
        ],
        source: 'Tny. 22. §; MÁK önkiszolgáló nyugdíjkalkulátor.',
    },
    days: {
        title: 'Osztónapok',
        short: 'A nyugdíj átlagkeresetéhez figyelembe vehető naptári napok.',
        paragraphs: [
            'Az osztónapok nem azonosak a tényleges munkanapokkal vagy az összes elismert szolgálati nappal. A megfelelő időszakban a pihenőnapok és munkaszüneti napok is számítanak, a jogszabály szerint kizárt, kereset nélküli időszakok viszont nem.',
            'Egy teljes, figyelembe vehető szökőévben 366 nap lehet. Párhuzamos jogviszonyok esetén nem szabad egyszerűen összeadni az osztónapokat. Az előnézet nem rendezi a párhuzamos időszakokat és nem pótolja a hiányzó keresetet.',
        ],
        source: 'Tny. 22. § (4), (10); 168/1997. (X. 6.) Korm. rendelet 16. §.',
    },
    ceiling: {
        title: 'Járulékfizetési felső határ – 1992 és 1993',
        short: 'A történeti felső határ miatt eltérő időszakokat kell megadni.',
        paragraphs: [
            '1992 januárjában és februárjában még nem volt felső határ. 1992 márciusától 1993 februárjáig havi 75 000 Ft, 1993 márciusától napi 2 500 Ft volt a határ. Például egy teljes, 1992. márciusi, 90 000 Ft rendes keresetű hónapból a jelenlegi normalizáló 75 000 Ft-ot vesz figyelembe.',
            'Az időszakos mód a havi plafonnál teljes hónapokat, valamint 1993 március–decemberére egy összevont napi plafonos időszakot kezel. Az 1992. januári és februári, még plafon nélküli hónapok lehetnek törtek. Az éves adó számítása az összevonás után történik. A napi plafonhoz tartozó napoknak meg kell egyezniük az osztónapokkal.',
            'Havi plafon alá eső tört hónap vagy plafon feletti, jutalmat is tartalmazó kereset esetén a pontos történeti szabály még ellenőrzésre szorul. Csak függetlenül ellenőrzött, már plafonozott éves összegekkel használható az alternatív mód. A nyers éves bruttó összeg önmagában nem elegendő.',
        ],
        source: 'MÁK 1. melléklet: Járulékfizetési felsőhatár; 1992. évi IX. törvény 21. §; a projekt történeti normalizálója (fejlesztői előnézet).',
    },
    valorisation: {
        title: 'Valorizáció',
        short: 'A korábbi nettó keresetek igazítása a nyugdíjazás előtti év kereseti szintjéhez.',
        paragraphs: [
            'Az adott év keresetét először a történeti járulékokkal és a jogszabály szerint számított személyi jövedelemadóval csökkentjük. A korábbi évek nettó összegét a megállapítás évére kihirdetett szorzóval igazítjuk.',
            'Például 1 000 000 Ft nettó kereset és egy szemléltető 2,5-es szorzó esetén az igazított összeg 2 500 000 Ft. Ez csak példa, nem egy adott év hivatalos szorzója. 2026-os megállapításnál a 2025. és 2026. évi keresetet nem kell felértékelni.',
        ],
        source: 'Tny. 22. § (9); 168/1997. (X. 6.) Korm. rendelet 2. melléklet.',
    },
    degression: {
        title: 'Degresszió',
        short: 'A magasabb havi átlagkereset egy részének korlátozott beszámítása.',
        paragraphs: [
            'A 2026. évi szabály szerint 372 000 Ft-ig a havi átlagkereset teljesen beszámít, 372 000 és 421 000 Ft között a többlet 90%-a, az e feletti rész 80%-a.',
            'Például 400 000 Ft havi átlag esetén 372 000 + 28 000 × 90% = 397 200 Ft lesz a degresszált átlag. Csak ezután következik a szolgálati időhöz tartozó százalékos szorzó.',
        ],
        source: 'Tny. 22. § (11); MÁK 6. melléklet.',
    },
    minimum: {
        title: 'Nyugdíjminimum',
        short: 'A teljes öregségi nyugdíj 2026. évi minimumszabálya, kivételekkel.',
        paragraphs: [
            'A 2026-os szabály szerint az alkalmazható teljes öregségi nyugdíjminimum 28 500 Ft. Ha az alapul szolgáló havi átlagkereset ennél alacsonyabb, az átlagkereset összege lehet a megállapított nyugdíj.',
            'A résznyugdíjra és a 20 évnél rövidebb, az összeghez figyelembe vett arányos szolgálati időre nem vonatkozik ez a minimumszabály. A MÁK online kalkulátorának két tesztje eltért ezen a ponton; az előnézet a 2026-os törvényi szabályt követi.',
        ],
        source: 'Tny. 20. § (3)–(4); 168/1997. (X. 6.) Korm. rendelet 11. §.',
    },
    documents: {
        title: 'Honnan származnak a szükséges adatok?',
        short: 'Nyugdíjbiztosítási határozat, hatósági bizonyítvány és kereseti adatok.',
        paragraphs: [
            'A nyugdíjbiztosítási adategyeztetési eljárásban hozott határozat, a hatósági bizonyítvány és a kapcsolódó nyilvántartási adatok segíthetnek az elismert szolgálati idő és a kereseti időszakok azonosításában.',
            'Nem minden irat tartalmazza az összes számításhoz szükséges adatot. A jutalom, osztónapok és járulékplafon szerinti besorolást külön ellenőrizni kell. A fenti PDF-betöltés automatikus tesztszámítást készíthet; a kézi fejlesztői tesztekhez kizárólag kitalált adatokat használjon.',
        ],
        source: 'MÁK: Önkiszolgáló nyugdíjkalkulátor – tájékoztató.',
    },
} satisfies Record<string, HelpTopic>;
export type HelpKey = keyof typeof helpTopics;
