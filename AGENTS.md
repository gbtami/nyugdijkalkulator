# Project instructions

Read [LEGAL](docs/LEGAL.md), [ALGORITHM](docs/ALGORITHM.md), [PRIVACY](docs/PRIVACY.md) and [LEGAL-EVIDENCE](docs/LEGAL-EVIDENCE.md) before modifying calculation or import. Check [ROADMAP](docs/ROADMAP.md) for release gates.

## Product scope and missing data

- Follow [ESTIMATION-MODES](docs/ESTIMATION-MODES.md): simplified MÁK-method baseline and PDF-informed detailed estimate, sharing one statutory engine. Both are estimates, not official determinations; preserve documented statutory differences from the MÁK online calculator.
- Never require applicants to reconstruct missing historical payroll data (weekly hours, payment dates, exemptions, etc.). Research legal rules in conjunction with the availability and meaning of PDF inputs. Prefer verified reported bases and reliably derived data over unnecessary payroll reconstruction.
- Use only documented, defensible assumptions or explicit baseline fallbacks at the preparation layer, with affected years/components and reasons. If neither is available, withhold that estimate; never silently omit earnings or treat missing data as zero. Keep structural parsing errors distinct from genuinely absent historical information.
- Existing synthetic review/manual input controls are development tools, not the intended public workflow. An incomplete debugging calculation is not the simplified estimate. Maintain the synthetic-only public release gate. Private, self-directed local PDF trials are distinct from public release; never collect or share authentic inputs or outputs.

## Legal correctness

- Keep historical income/payment-date rules separate from pension commencement-date rules. Check the exact applicable date, including mid-year changes, transitional clauses and exceptions; a year of enactment is not an effective date.
- Never extrapolate a rate, exemption, benefit classification or formula into an unverified period. An original act may have been amended before its scheduled provisions entered into force. Audit the effective text and amendment chain, not just the original publication or today's consolidated text.
- Distinguish gross contribution base, actual contributions/tax, pension-specific statutory deductions and notional tax. Do not conflate tax exemption, pension-equivalent taxation and income subject to a special tax reduction.
- Applicable promulgated legislation (Magyar Közlöny and the applicable historical text in Nemzeti Jogszabálytár) is the final authority for legal rules, rates and effective dates. KSH statistical series, MÁK/NAV guidance and worked examples, commercial compilations and professional explanations are supporting evidence only; they cannot establish a legal rate or resolve a conflict with legislation. Cite the actual provision and effective interval before treating a legal value as verified. AI output is a research lead, not legal authority. Record conflicts and missing sources explicitly; do not resolve them by guessing or fitting a single expected result.
- For each new or changed rule, record its source, section, exact effective interval (or explicitly unknown boundary), award-date applicability, category/regime and exclusions, implementation and tests in the evidence register or its linked detailed documentation. Record independent validation separately from local synthetic tests. Do not promote evidence status solely because tests pass.
- Fail closed on unsupported cases; do not silently substitute ordinary salary rules, today's tax treatment, neighbouring-year values or zero earnings/days. Do not allow an arbitrary favourable subset merely because it maximises a result.
- Add regression tests for both sides of each known transition, partial periods, exceptions and unsupported inputs. Keep independent observations immutable unless correcting a documented error. Investigate discrepancies against the law; an official calculator match is evidence for the tested scenario, not proof of universal correctness.
- Preserve older award-year rule packs and fixtures when adding new years. Review final promulgated legislation and official coefficients before enabling a new award date. Do not use a draft or an announced future change as an enacted rule.

## Preparation architecture

- Follow [PREPARATION-ARCHITECTURE](docs/PREPARATION-ARCHITECTURE.md). A real PDF discovers missing rules; do not encode the applicant's particular year, row count or combination as a statutory restriction. Prefer reusable component rules with evidence-backed effective intervals and explicit missing-evidence/implementation boundaries. Do not remove historical guards merely to broaden coverage.
- Use [PREPARATION-HANDOFF](docs/PREPARATION-HANDOFF.md) for the first migration acceptance cases. An applicant-relevant rule can be selected and verified with independently invented histories, applicable legislation and available source-field evidence alone; access to private PDFs is not a contributor requirement. Record authentic-document coverage separately.
- New conditional components require exact assumption-and-record-scoped acceptance via the preparation contracts, never a year-wide confirmation. Account for each monetary cell once per alternative, including missing/zero, deductions, corroboration, exclusion and unresolved fields. Row dates may support an independent day decision without consuming money or adding days twice. Do not treat successful accounting as proof of legal eligibility.
- For each migrated rule, test unseen years and combinations, transition boundaries, partial periods and negative cases, and compare legacy prepared rows, assumptions and results. Calendar geometry is not itself a legal divisor or service calculation. Preserve source ownership, amount/days separation and annual tax/cap aggregation. Retire legacy adapters only after their cases are covered.

## Engineering and privacy

- Keep pure calculation independent from browser, PDF layout extraction and UI. Keep Hungarian UI and English development documentation.
- No personal data in fixtures, logs, prompts or repository; use independently invented records. No runtime network or persistence. Never submit real user data to an external calculator.
- Add regression tests and run `npm test` and `npm run build`. Report tests or checks that could not be run.
- Do not enable real-user estimates or PDF processing for public use until all applicable release gates in ROADMAP are satisfied. Evidence status alone is not release approval.
