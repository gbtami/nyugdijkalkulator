# Nyugdíjkalkulátor

Független, magyar nyelvű, helyben futó öregségi nyugdíjkalkulátor. A nyugdíjbiztosítási adategyeztetési kimutatás (PDF) adataiból próbálja kiszámítani a havi összeget, kézi adatbevitel nélkül. Nincs szükség regisztrációra vagy külön alkalmazásszerverre.

**Fejlesztői tesztverzió, nem hivatalos nyugdíjbecslés.** A számítás a 2026-os szabályokra épül. A 2027-es előrejelzés feltételezett bérnövekedéssel és a 2026-os szabályokkal számol; a végleges 2027-es szabályok és valorizációs szorzók még nincsenek beépítve. A program egyes történeti jogviszonyoknál feltételezéseket alkalmaz, más esetekben nem tud eredményt adni.

## Futtatás saját számítógépen

Szükséges: Git, Node.js (legalább 22.13; a 24-es LTS ajánlott), npm és Python 3.

Terminálban (Linux/macOS; Windows alatt a Git és a szükséges programok telepítése után):

```sh
git clone REPOSITORY_URL nyugdijkalkulator
cd nyugdijkalkulator
npm ci
npm run dev
```

A `REPOSITORY_URL` helyére a tároló GitHub-oldalán a **Code** gombbal kimásolt HTTPS-címet írja. Privát tároló esetén hozzáférés is szükséges.

Nyissa meg a böngészőben: <http://127.0.0.1:8000>. Ha Windows alatt a `python3` parancs nem érhető el, a `npm run dev` helyett a következő két parancs használható:

```sh
npm run build
py -3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

A szerver leállítása: `Ctrl+C` a terminálban. Frissítéshez a tároló könyvtárában futtassa a `git pull`, `npm ci`, majd `npm run dev` parancsokat.

## Használat és adatvédelem

- Válassza ki a 2026-os számítási kezdőnapot, majd töltsön be egy kitalált teszt-PDF-et. A program az egyszerűsített tesztösszeg mellett elérhetővé teheti a részletes összehasonlítást és a feltételes számítást.
- A PDF időszaka utáni, támogatott munkabérek külön megadhatók; a 2027-es előrejelzés csak tájékoztató jellegű forgatókönyv.
- A függőségek telepítéséhez internetkapcsolat kell. A futó alkalmazás helyi fájlokat használ, a PDF feldolgozása a böngészőben történik; nincs adatfeltöltési végpont, külső számítási szolgáltatás vagy tartós alkalmazásoldali adattárolás. A helyi szerver csak a saját gépről érhető el.
- A valódi személyes dokumentumok feldolgozására és nyilvános használatra vonatkozó ellenőrzés még nem zárult le. Ezért a tesztverzió kitalált adatokkal használható; a helyi futtatás önmagában nem jelent adatvédelmi vagy számítási garanciát. Ne küldjön PDF-et, jövedelmi adatot vagy ilyen adatokat tartalmazó naplót a fejlesztőknek, és ne tegye fel a GitHubra.

## Development

Plain TypeScript, HTML and CSS; local PDF.js assets. No backend. Run `npm test` and `npm run build` before submitting changes. To generate synthetic PDFs, see [PDF import](docs/PDF-IMPORT.md) (optional Python ReportLab dependency).

Start with the [maintenance roadmap](docs/ROADMAP.md), [legal evidence](docs/LEGAL-EVIDENCE.md), [algorithm](docs/ALGORITHM.md), [estimation modes](docs/ESTIMATION-MODES.md), [privacy](docs/PRIVACY.md) and [MÁK comparison tests](docs/ORACLE-TESTING.md). See [2027 changes](docs/2027-CHANGES.md) for future-year gates. Detailed development documentation is in English. No license selected yet.
