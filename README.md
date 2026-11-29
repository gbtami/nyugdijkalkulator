# Nyugdíjkalkulátor

Független, magyar nyelvű, helyben futó öregségi nyugdíjkalkulátor. A nyugdíjbiztosítási adategyeztetési kimutatás (PDF) adataiból automatikusan készít számítást, így nem kell évenként kézzel begépelni a kereseteket és az osztónapokat. Nincs szükség regisztrációra vagy külön alkalmazásszerverre.

**Fejlesztői tesztverzió, nem hivatalos nyugdíjbecslés.** A számítás a 2026-os szabályokra épül. A 2027-es előrejelzés feltételezett bérnövekedéssel és a 2026-os szabályokkal számol; a végleges 2027-es szabályok és valorizációs szorzók még nincsenek beépítve. A program egyes történeti jogviszonyoknál feltételezéseket alkalmaz, más esetekben nem tud eredményt adni.

## Futtatás saját számítógépen

Szükséges: Git, Node.js (legalább 22.13; a 24-es LTS ajánlott), npm és Python 3.

Terminálban (Linux/macOS; Windows alatt a Git és a szükséges programok telepítése után):

```sh
git clone https://github.com/gbtami/nyugdijkalkulator.git
cd nyugdijkalkulator
npm ci
npm run dev
```

Nyissa meg a böngészőben: <http://127.0.0.1:8000>. Ha Windows alatt a `python3` parancs nem érhető el, a `npm run dev` helyett a következő két parancs használható:

```sh
npm run build
py -3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

A szerver leállítása: `Ctrl+C` a terminálban. Frissítéshez a tároló könyvtárában futtassa a `git pull`, `npm ci`, majd `npm run dev` parancsokat.

## Használat saját PDF-fel

A program elsődleges célja a saját nyugdíjbiztosítási adategyeztetési kimutatás feldolgozása. A jelenlegi fejlesztői változat magáncélú, helyi kipróbálásra alkalmas, nem ellenőrzött nyilvános nyugdíjbecslő szolgáltatás.

1. A telepítés után indítsa el a programot a fenti módon, nyissa meg a helyi oldalt, és a saját PDF kiválasztása előtt bontsa az internetkapcsolatot. A helyi szerver internet nélkül is működik.
2. Válassza ki a nyugdíj 2026-os tervezett kezdőnapját.
3. Válassza ki a hatóságtól kapott, szolgálati időt és kereseti adatokat tartalmazó PDF-kimutatást. Nem kell feltölteni semmilyen internetes szolgáltatásba.
4. Ha elérhető, tekintse meg az automatikus tesztszámítás eredményét. A **Feltételes tesztszámítás indítása** gomb olyan esetekben jelenik meg, amikor dokumentált feltételezésekkel elvégezhető a számítás. A **Részletes összehasonlítás** további információkat mutathat.

A PDF időszaka utáni, támogatott munkabérek külön megadhatók. A 2027-es előrejelzés csak tájékoztató jellegű forgatókönyv. Nem minden PDF vagy történeti jogviszony támogatott; hiányzó adatok miatt a program megtagadhatja a számítást. A kapott összeg eltérhet a tényleges nyugdíjtól, és nem igazolja a jogosultságot.

## Adatvédelem

A PDF feldolgozása és a számítás a böngészőben történik. Az alkalmazásnak nincs adatfeltöltési végpontja, külső számítási szolgáltatása vagy tartós adattárolása. A helyi szerver csak a saját gépről érhető el. A függőségek telepítéséhez internetkapcsolat kell, a futtatáshoz nem.

A biztonsági és adatvédelmi ellenőrzés még nem zárult le. Saját, valódi PDF-et csak magáncélú kísérletként, saját megbízható eszközön, internetkapcsolat nélkül használjon; az eredmény nem hivatalos nyugdíjbecslés. Használat után törölje a PDF-adatokat, zárja be az oldalt és állítsa le a szervert. Nyilvános vagy megosztott teszteléshez kizárólag kitalált adatokat használjon. Ne küldjön személyes PDF-et, jövedelmi adatot vagy ilyen adatokat tartalmazó naplót a fejlesztőknek, és ne tegye fel a GitHubra.

## PDF-adatmentesítés (kísérleti fejlesztői eszköz)

Az opcionális helyi Python-eszköz eltávolítja a felismert azonosítókat és a
munkáltatói oszlop adatait, miközben megtartja az eredeti táblázatok minden
fejlécét és a többi oszlop adatait. A korábbi fejlécszótárban nem szereplő
szavakat külön felsorolja; ezeket nem törli.
A mentés előtt kötelező a helyi előnézet ellenőrzése és jóváhagyása. A keresetek
és dátumok továbbra is személyes adatnak minősülhetnek; az eredmény nem garantáltan
anonim, és egyelőre nem küldhető be a projektnek. Az eszköz futtatásához az
opcionális [uv](https://docs.astral.sh/uv/) szükséges.
Telepítés (a projekt könyvtárában, internetkapcsolattal):

```sh
uv sync --group redact
npm ci
npm run build
```

Ezután internetkapcsolat nélkül:

```sh
uv run --offline --no-sync python scripts/anonymize-pdf.py eredeti.pdf adatmentesitett.pdf
```

További tudnivalók és korlátozások:
[PDF-adatmentesítési útmutató](docs/PDF-DEIDENTIFICATION.md) (angolul).

## Development

Plain TypeScript, HTML and CSS; local PDF.js assets. No backend. Run `npm test` and `npm run build` before submitting changes. To generate synthetic PDFs, see [PDF import](docs/PDF-IMPORT.md) (optional `uv` dependency group `fixtures`).

Start with the [maintenance roadmap](docs/ROADMAP.md), [legal evidence](docs/LEGAL-EVIDENCE.md), [algorithm](docs/ALGORITHM.md), [estimation modes](docs/ESTIMATION-MODES.md), [privacy](docs/PRIVACY.md) and [MÁK comparison tests](docs/ORACLE-TESTING.md). See [2027 changes](docs/2027-CHANGES.md) for future-year gates. Detailed development documentation is in English.
