# Nyugdíjkalkulátor

Független, magyar nyelvű, helyben futó öregségi nyugdíjkalkulátor. A nyugdíjbiztosítási adategyeztetési kimutatás (PDF) adataiból automatikusan készít számítást, így nem kell évenként kézzel begépelni a kereseteket és az osztónapokat. Nincs szükség regisztrációra vagy külön alkalmazásszerverre.

**A nyugdíjkalkulátor használatához senkivel sem kell megosztania a kereseti adatait. A PDF feldolgozása és a teljes számítás az Ön saját számítógépén történik.**

**Fejlesztői tesztverzió, nem hivatalos nyugdíjbecslés.** A számítás a 2026-os szabályokra épül. A 2027-es előrejelzés feltételezett bérnövekedéssel és a 2026-os szabályokkal számol; a végleges 2027-es szabályok és valorizációs szorzók még nincsenek beépítve. A program egyes történeti jogviszonyoknál feltételezéseket alkalmaz, más esetekben nem tud eredményt adni.

## Futtatás saját számítógépen – Windows

A letölthető, önálló fejlesztői tesztverzió elkészítése támogatott. Ha a
[kiadások között](https://github.com/gbtami/nyugdijkalkulator/releases) már elérhető ellenőrzött tesztkiadás:

1. Töltse le a `Nyugdijkalkulator-windows-x64.exe` fájlt (a legtöbb Windows géphez; ARM-alapú géphez az `arm64` változatot).
2. Kattintson kétszer a letöltött fájlra. A program megnyitja az alapértelmezett böngészőt.
3. Válassza ki a PDF-et a helyi alkalmazásban.
4. Használat után zárja be a böngészőlapot és a program kis parancsablakát.

Nem kell telepíteni Git, Node.js, npm vagy Python programot, és nincs szükség rendszergazdai jogosultságra. A böngészőben megjelenő `127.0.0.1` cím (a portszám indulásonként változhat) a saját számítógépét jelöli, nem internetes szolgáltatást. A számításhoz nincs szükség internetkapcsolatra.

A tesztprogram nincs digitálisan aláírva; a Windows biztonsági figyelmeztetést jeleníthet meg. Ne kapcsolja ki a biztonsági védelmet. Csak a projekt hivatalos kiadásaiból töltsön le fájlt. A letöltési lehetőség még nem jelent hivatalos nyugdíjbecslést vagy lezárt biztonsági ellenőrzést. Az új változatot külön kell letölteni; nincs automatikus frissítés.

## Futtatás forráskódból (fejlesztőknek)

Szükséges: Git, Node.js (legalább 22.13; a 24-es LTS ajánlott), npm.

Terminálban (Linux/macOS; Windows alatt a Git és a szükséges programok telepítése után):

```sh
git clone https://github.com/gbtami/nyugdijkalkulator.git
cd nyugdijkalkulator
npm ci
npm run dev
```

Nyissa meg a böngészőben: <http://127.0.0.1:8000/>.

**Ez nem egy internetes weboldal címe.** A `127.0.0.1` cím mindig a saját számítógépét jelöli. Bár a program a böngészőben jelenik meg, helyben fut, és az adatai feldolgozásához nem használja az internetet. A telepítéshez és a frissítéshez szükség van internetkapcsolatra, a számításhoz nem.

A helyi fejlesztői szerver Node.js-t használ, a standalone kiadással azonos tartalombiztonsági házirenddel (CSP).

A szerver leállítása: `Ctrl+C` a terminálban. Frissítéshez a tároló könyvtárában futtassa a `git pull`, `npm ci`, majd `npm run dev` parancsokat.

## Használat saját PDF-fel

A program elsődleges célja a saját nyugdíjbiztosítási adategyeztetési kimutatás feldolgozása. A jelenlegi fejlesztői változat magáncélú, helyi kipróbálásra alkalmas, nem ellenőrzött nyilvános nyugdíjbecslő szolgáltatás.

1. Indítsa el a letöltött programot, vagy kövesse a forráskódból való futtatás lépéseit.
2. Válassza ki a nyugdíj 2026-os tervezett kezdőnapját.
3. Válassza ki a hatóságtól kapott, szolgálati időt és kereseti adatokat tartalmazó PDF-kimutatást. Nem kell feltölteni semmilyen internetes szolgáltatásba.
4. Ha elérhető, az egyszerűsített és a részletes tesztszámítás eredménye közvetlenül a PDF beolvasása után jelenik meg. Dokumentált feltételezésekkel feltételes előnézet is készülhet; a számítás korlátai és az érintett évek lenyithatók. Nem kell a történeti feltételezéseket elfogadnia ahhoz, hogy az előnézetet megtekintse.

Egyes történeti jogviszonyoknál külön kutatási számítás érhető el (például éven átnyúló megbízási díj vagy mezőgazdasági szövetkezeti tagság esetén). A program közvetlenül megjeleníti a tesztelt összegeket, a feltételezésekkel és korlátokkal együtt. Az előnézet nem jelent felhasználói elfogadást vagy történeti igazolást. Nem választ közülük nyugdíjösszeget. A tesztelt legkisebb és legnagyobb összeg nem jogi alsó és felső határ; a tényleges nyugdíj ezeken kívül is lehet.

A PDF időszaka utáni, támogatott munkabérek csak az erre alkalmas számítási útvonalakon adhatók meg. A feltételes előnézet alapján történő további számításhoz a dokumentált feltételezéseket külön el kell fogadni. A külön kutatási számításokhoz nem adhatók hozzá későbbi keresetek, és ezekből nem készül MÁK-export. A 2027-es előrejelzés csak tájékoztató jellegű forgatókönyv. Nem minden PDF vagy történeti jogviszony támogatott; hiányzó adatok miatt a program megtagadhatja a számítást. A kapott összeg eltérhet a tényleges nyugdíjtól, és nem igazolja a jogosultságot.

## Adatvédelem

A program nem küldi el a PDF-et vagy a kereseti adatokat, nem használ külső számítási szolgáltatást, és nem tárolja tartósan a bevitt adatokat. A helyi szerver csak a saját gépről érhető el.

A biztonsági és adatvédelmi ellenőrzés még nem zárult le. Saját PDF-et a jelenlegi fejlesztői változatban csak magáncélú, helyi kipróbálásra, saját megbízható eszközén használjon. Használat után törölje a PDF-adatokat, zárja be az oldalt és állítsa le a szervert. Nyilvános vagy megosztott teszteléshez kizárólag kitalált adatokat használjon. Ne küldjön személyes PDF-et, jövedelmi adatot vagy ilyen adatokat tartalmazó naplót a fejlesztőknek, és ne tegye fel a GitHubra.

## PDF-adatmentesítés (kísérleti fejlesztői eszköz)

Az opcionális helyi Python-eszköz eltávolítja a felismert azonosítókat és a
munkáltatói oszlop adatait, miközben megtartja az eredeti táblázatok minden
fejlécét és a többi oszlop adatait. A korábbi fejlécszótárban nem szereplő
szavakat külön felsorolja; ezeket nem törli.
A mentés előtt a program megkísérli megnyitni a helyi PDF-előnézetet egy ismert
PDF-olvasóban (Windows alatt SumatraPDF, ennek hiányában Microsoft Edge).
Személyes adatok ellenőrzése előtt válassza le az internetkapcsolatot.
Ha az automatikus megnyitás nem sikerül, a kiírt útvonalon nyissa meg kézzel, vagy adja
meg a megbízható helyi olvasót a `--viewer` kapcsolóval. Csak az összes oldal
ellenőrzése után hagyja jóvá. A keresetek
és dátumok továbbra is személyes adatnak minősülhetnek; az eredmény nem garantáltan
anonim, és egyelőre nem küldhető be a projektnek. Az eszköz futtatásához az
opcionális [uv](https://docs.astral.sh/uv/) szükséges.
Telepítés (a projekt könyvtárában):

```sh
uv sync --group redact
npm ci
npm run build
```

Futtatás helyben (a parancs nem tölt le függőségeket):

```sh
uv run --offline --no-sync python scripts/anonymize-pdf.py eredeti.pdf adatmentesitett.pdf
```

További tudnivalók és korlátozások:
[PDF-adatmentesítési útmutató](docs/PDF-DEIDENTIFICATION.md) (angolul).

## Development

Plain TypeScript, HTML and CSS; local PDF.js assets. No backend. Run `npm test` and `npm run build` before submitting changes. To generate synthetic PDFs, see [PDF import](docs/PDF-IMPORT.md) (optional `uv` dependency group `fixtures`).

Start with the [maintenance roadmap](docs/ROADMAP.md), [legal evidence](docs/LEGAL-EVIDENCE.md), [algorithm](docs/ALGORITHM.md), [estimation modes](docs/ESTIMATION-MODES.md), [privacy](docs/PRIVACY.md) and [MÁK comparison tests](docs/ORACLE-TESTING.md). See [2027 changes](docs/2027-CHANGES.md) for future-year gates. Detailed development documentation is in English.

Standalone development preview builds: see [launcher documentation](release_make/README.md) and the [v0.2.0 candidate checklist](docs/RELEASE-0.2.0.md).
