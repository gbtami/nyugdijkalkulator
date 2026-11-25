# Nyugdíjkalkulátor

Independent, privacy-first Hungarian old-age pension calculator. **Interactive development preview; synthetic test data only, not a public pension estimator.** Target: 2026 commencement dates; Hungarian UI, English developer documentation. No backend.

## Development

Node.js 22+, npm. `npm install`, `npm test`, `npm run build`, `npm run dev`. Open `http://localhost:8000`. The preview supports editing annual earnings, loading a synthetic example, inspecting calculation details and clearing the form. It requires explicit confirmation of fictitious data and supported conditions. The calculation engine is independent of the UI. See [UI-PREVIEW](docs/UI-PREVIEW.md) for the supported subset and browser checks.

Start with [LEGAL](docs/LEGAL.md), [ALGORITHM](docs/ALGORITHM.md), [SOURCES](docs/SOURCES.md), [PRIVACY](docs/PRIVACY.md) and [ROADMAP](docs/ROADMAP.md). No real personal data belongs in this repository, issues or tests. No license selected yet; choose one before publishing as open source.
