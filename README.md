# Nyugdíjkalkulátor

Independent, privacy-first Hungarian old-age pension calculator. **Interactive development preview; synthetic test data only, not a public pension estimator.** Target: 2026 commencement dates; Hungarian UI, English developer documentation. No backend.

## Goal

Two estimates from the data available to the applicant: a simplified MÁK-method baseline and a detailed PDF-informed calculation, both using one statutory engine. Either may differ from the pension authority's official determination. No requirement to reconstruct missing historical payroll data; document defensible assumptions and fallbacks or explain when an estimate is unavailable. See [ESTIMATION-MODES](docs/ESTIMATION-MODES.md). The comparison API, narrow automatic record-only simplified PDF test and first assumption-labelled detailed refinement (2013–19 insured mandates) are implemented. The PDF-first UI shows both test amounts where a distinct refinement is supported.

## Research milestone

The first user-reported authentic-document conditional simplified calculation matched the official MÁK calculator exactly for the prepared inputs. See [ORACLE-TESTING](docs/ORACLE-TESTING.md), phase 111, for the scope and limitations. The result is not proof of PDF preparation correctness, an official pension award, or a release approval. The detailed calculation remains under development.

## Development

Node.js 22+, npm. `npm install`, `npm test`, `npm run build`, `npm run dev`. Open `http://localhost:8000`. The primary workflow is selecting the commencement date and importing a fictional PDF; the supported automatic result (or its limitations) is displayed directly below. The collapsed developer tools retain manual annual earnings, review, example loading and confirmation of fictitious data and supported conditions. The calculation engine is independent of the UI. See [UI-PREVIEW](docs/UI-PREVIEW.md) for the supported subset and browser checks.

Start with [LEGAL](docs/LEGAL.md), [ALGORITHM](docs/ALGORITHM.md), [SOURCES](docs/SOURCES.md), [PRIVACY](docs/PRIVACY.md) and [ROADMAP](docs/ROADMAP.md). No real personal data belongs in this repository, issues or tests. No license selected yet; choose one before publishing as open source.
