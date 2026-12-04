// Phase 334: exercise the private consumers with inventory-derived scopes,
// including surplus, missing, cloned and foreign tokens. Only synthetic data.
import { createHash } from 'node:crypto';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import {
    annualSourceRefs,
    confirmPreparationAssumption,
    preparationScopeValid,
} from '../dist/pdf/preparation-contracts.js';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { discoveryCases } from './pdf-proposal-discovery-audit-fixtures.mjs';
import {
    career,
    ekhoCareer,
    cooperativeCareer,
    concurrentEfoFixture,
    historicalLeaveCareer,
    mixedRegimeCareer,
} from './pdf-estimate-fixtures.mjs';
import { reconcileMissing } from './pdf-estimate-missing-earnings-audit-fixtures.mjs';

// Include combinations that exercise the export guard precedence, not just
// one unsupported family in isolation.
function combine(...parts) {
    const l = career();
    for (const [year, make] of parts) {
        const r = make();
        for (const table of ['insurance', 'earnings'])
            l[table] = [
                ...l[table].filter((x) => !x.start.startsWith(String(year))),
                ...r[table].filter((x) => x.start.startsWith(String(year))),
            ];
    }
    reconcileMissing(l);
    return l;
}
const monthly = discoveryCases.find(([name]) => name === 'monthly-reduced')[1];
export const privateCases = [
    ...discoveryCases,
    ['monthly-and-ekho', () => combine([2021, monthly], [2023, () => ekhoCareer(2023)])],
    [
        'ekho-and-cooperative',
        () => combine([2021, () => ekhoCareer(2021)], [1995, () => cooperativeCareer(1995, { serial: 190 })]),
    ],
    [
        'mixed-and-cooperative',
        () => combine([2023, () => mixedRegimeCareer(2023)], [1995, () => cooperativeCareer(1995, { serial: 190 })]),
    ],
    [
        'efo-and-historical-absence',
        () => combine([2022, () => concurrentEfoFixture(2022).layout], [2009, historicalLeaveCareer]),
    ],
];
const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
function observedCall(fn) {
    try {
        // Phase 383 deliberately adds qualifications to the private result and
        // to the copied expression. Preserve the frozen pre-change numerical,
        // acceptance and rejection oracle, testing new metadata separately.
        const { qualifications, ...legacy } = fn();
        if (!qualifications || qualifications.earlierHistory !== 'not-established')
            throw Error('Missing private qualifications');
        if (legacy.snippet) {
            const prefix = `/* Local diagnostic; not a complete or official estimate. Qualifications: ${JSON.stringify(qualifications)} */\n`;
            if (!legacy.snippet.startsWith(prefix)) throw Error('Missing copied qualifications');
            legacy.snippet = legacy.snippet.slice(prefix.length);
        }
        return { status: 'available', fingerprint: hash(legacy) };
    } catch (error) {
        return { status: 'rejected', reason: error.message };
    }
}
export function observePrivateConsumers(review) {
    const scopes = [
        ...new Map(
            review.years
                .flatMap((entry) => annualProposalInventory(review, entry).all())
                .flatMap((p) => p.scopes)
                .map((s) => [
                    JSON.stringify([s.year, s.rule, s.sources.map((r) => `${r.table}/${r.page}/${r.serial}`).sort()]),
                    s,
                ]),
        ).values(),
    ];
    const tokens = scopes.map((s) => confirmPreparationAssumption(review, s));
    const foreign = structuredClone(review);
    const foreignTokens = scopes.map((s) => confirmPreparationAssumption(foreign, s));
    const unrelated = review.years
        .map((e) => ({
            year: e.year,
            rule: 'synthetic-unrelated-private-audit',
            sources: annualSourceRefs(review, e.year),
        }))
        .find((s) => preparationScopeValid(review, s));
    const extra = confirmPreparationAssumption(review, unrelated);
    const variants = [
        ['automatic', { confirmations: [] }],
        ['all', { confirmations: tokens }],
        ['reversed', { confirmations: [...tokens].reverse() }],
        ['extra', { confirmations: [...tokens, extra] }],
        ['extra-property', { confirmations: tokens, legacyYears: [] }],
        ['cloned', { confirmations: structuredClone(tokens) }],
        ['unissued', { confirmations: scopes }],
        ['foreign', { confirmations: foreignTokens }],
        ['year-array', scopes.map((s) => s.year)],
    ];
    if (tokens.length)
        variants.push(
            ['duplicate', { confirmations: [...tokens, tokens[0]] }],
            ...tokens.map((_, i) => [`omit-${i}`, { confirmations: tokens.filter((_, j) => i !== j) }]),
        );
    return Object.fromEntries(
        variants.map(([name, acceptance]) => [
            name,
            {
                comparison: observedCall(() => privateModeComparison(review, acceptance)),
                mak: observedCall(() => privateMakFill(review, acceptance)),
            },
        ]),
    );
}
