// Phase 330: synthetic compatibility observations of discovery and consumer
// policy. This is intentionally NOT a production proposal inventory.
import { createHash } from 'node:crypto';
import { monthlyFloorPreparation } from '../dist/pdf/monthly-floor.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { ordinaryAbsenceScope } from '../dist/pdf/ordinary-absence.js';
import { composedCooperativePreparation } from '../dist/pdf/cooperative-scenario.js';
import { composedSequential1996Preparation } from '../dist/pdf/sequential-1996.js';
import { composedMixed1998Preparation } from '../dist/pdf/mixed-1998.js';
import { composedJenyiSicknessPreparation } from '../dist/pdf/jenyi-baseline.js';
import { composedMissingEarningsPreparation } from '../dist/pdf/missing-earnings.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { renderBaseline } from '../dist/pdf/review-ui.js';
import * as f from './pdf-estimate-fixtures.mjs';
import { halfCoverageHistory, reconcileMissing } from './pdf-estimate-missing-earnings-audit-fixtures.mjs';

const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Enumeration order is alphabetical and NOT dispatch precedence.
const candidates = {
    absence: ordinaryAbsenceScope,
    cooperative: composedCooperativePreparation,
    efo: composedEfoPreparation,
    ekho: composedEkhoPreparation,
    jenyi: composedJenyiSicknessPreparation,
    mandate: composedMandatePreparation,
    missing: composedMissingEarningsPreparation,
    mixed: composedMixedRegimePreparation,
    mixed1998: composedMixed1998Preparation,
    monthly: monthlyFloorPreparation,
    sequential: composedSequential1996Preparation,
    wage: composedOverlappingWagePreparation,
};
const scopes = (p) => p.scopes ?? [p.scope ?? p];
const accept = (review, ss) => ({ confirmations: ss.map((s) => confirmPreparationAssumption(review, s)) });
const flatten = (node) => [node, ...node.children.flatMap(flatten)];
const buttons = (node) => flatten(node).filter((n) => n.tag === 'button');
const amount = (node) =>
    flatten(node)
        .filter((n) => n.className === 'amount')
        .map((n) => n.textContent);
const grouped = (node) => buttons(node).find((n) => n.className === 'primary pdf-scenario-primary');
const individual = (node) => buttons(node).filter((n) => /^\d{4}: /.test(n.textContent));
function observedCall(fn) {
    try {
        // Phase 383 adds mandatory private-result qualifications. Keep the
        // original numerical and acceptance fingerprints immutable.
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
// Phase 338 adds service totals and Phase 340 adds qualifications to the result
// envelope. Compare the original fields against the immutable Phase 330
// fingerprint. Test each new field separately.
export function legacyEstimateProjection({
    serviceDays: _serviceDays,
    amountServiceDays: _amountServiceDays,
    qualifications: _qualifications,
    ...original
}) {
    return original;
}
function state(review, acceptance) {
    const p = prepareSimplifiedPdf(review, acceptance),
        e = estimatePdfComparison(review, acceptance);
    return {
        preparation: p.status,
        blockers: p.blockers ?? [],
        unavailable: p.years.filter((y) => y.status === 'unavailable').map((y) => y.year),
        estimate: e.status,
        simplified: e.result?.simplified.final ?? null,
        detailed: e.result?.detailed.status ?? null,
        detailedFinal: e.result?.detailed.calculation?.final ?? null,
        preparationHash: hash(p),
        estimateHash: hash(legacyEstimateProjection(e)),
    };
}
function viewState(node) {
    return { amount: amount(node), group: !!grouped(node), individual: individual(node).map((b) => b.textContent) };
}
export function observeDiscovery(review) {
    const discovered = [];
    for (const entry of review.years)
        for (const [kind, discover] of Object.entries(candidates)) {
            const p = discover(review, entry);
            if (p) discovered.push({ year: entry.year, kind, scopes: scopes(p), proposalHash: hash(p) });
        }
    const allScopes = discovered.flatMap((p) => p.scopes);
    // Duplicate requirements shared by two candidates are issued only once.
    const unique = [
        ...new Map(
            allScopes.map((s) => [
                JSON.stringify([s.year, s.rule, s.sources.map((r) => `${r.table}/${r.page}/${r.serial}`).sort()]),
                s,
            ]),
        ).values(),
    ];
    const all = accept(review, unique),
        automatic = state(review, { confirmations: [] }),
        hypothetical = state(review, all);
    const single = discovered.map(({ year, kind, scopes: ss }) => {
        const a = accept(review, ss),
            p = prepareSimplifiedPdf(review, a),
            row = p.years.find((r) => r.year === year);
        return {
            year,
            kind,
            status: row?.status ?? null,
            monthly: !!row?.monthlyContributionFloor,
            rowHash: row ? hash(row) : null,
            comparison: observedCall(() => privateModeComparison(review, a)),
            mak: observedCall(() => privateMakFill(review, a)),
            missingOne:
                ss.length > 1
                    ? ss.map((_, i) => {
                          const partial = prepareSimplifiedPdf(
                              review,
                              accept(
                                  review,
                                  ss.filter((_, j) => i !== j),
                              ),
                          );
                          const r = partial.years.find((y) => y.year === year);
                          return {
                              status: r?.status ?? null,
                              monthly: !!r?.monthlyContributionFloor,
                              rowHash: r ? hash(r) : null,
                          };
                      })
                    : [],
        };
    });
    const previousDocument = globalThis.document,
        previousWindow = globalThis.window;
    globalThis.document = { createElement: (tag) => new f.PreviewElement(tag) };
    globalThis.window = { confirm: () => true };
    let ui;
    try {
        const view = renderBaseline(review),
            actions = individual(view),
            group = grouped(view);
        const individualResults = actions.map((b, i) => {
            // Fresh render for each action, so this is not accumulated consent.
            const fresh = renderBaseline(review);
            individual(fresh)[i].click();
            return { label: b.textContent, result: fresh.replacement ? viewState(fresh.replacement) : null };
        });
        let groupResult = null;
        if (group) {
            group.click();
            groupResult = view.replacement ? viewState(view.replacement) : null;
        }
        ui = { ...viewState(view), individualResults, groupResult };
    } finally {
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    }
    const probe = blockedYearProbe(review);
    return {
        discovered,
        single,
        automatic,
        hypothetical,
        ui,
        coverage: coverageAudit(review),
        probe: { status: probe.preparationStatus, years: probe.years.map((y) => y.year), fingerprint: hash(probe) },
        comparison: observedCall(() => privateModeComparison(review, all)),
        mak: observedCall(() => privateMakFill(review, all)),
        automaticComparison: observedCall(() => privateModeComparison(review)),
        automaticMak: observedCall(() => privateMakFill(review)),
    };
}

function monthly(high = false) {
    const l = f.career(),
        a = f.wage(2021, { serial: 101, start: '2021-01-01', end: '2021-01-31', regular: high ? 161000 : 40000 }),
        b = f.wage(2021, { serial: 102, start: '2021-02-01', end: '2021-02-28', regular: high ? 167400 : 50220 });
    l.earnings = l.earnings.filter((r) => !r.start.startsWith('2021'));
    l.insurance = l.insurance.filter((r) => !r.start.startsWith('2021'));
    l.earnings.push(a, b);
    l.insurance.push(f.insurance({ ...a, end: b.end }));
    reconcileMissing(l);
    return l;
}
function combine(...parts) {
    const l = f.career();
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
function longTerm() {
    const l = f.career(),
        m = f.wage(2026, {
            serial: 101,
            category: 'long-term-mandate',
            start: '2026-02-01',
            end: '2026-02-28',
            regular: null,
            contributionBase: 96840,
            paidPensionContribution: 17915,
        });
    l.earnings.push(m);
    l.insurance.push(f.insurance(m, { category: m.category }));
    reconcileMissing(l);
    return l;
}
function mutate(make, change) {
    const l = make();
    change(l);
    return l;
}
export const discoveryCases = [
    ['ordinary', f.career],
    ['automatic-concurrent', f.concurrentCareer],
    ['automatic-gyes', f.gyesCareer],
    ['automatic-absence', f.partialLeaveCareer],
    ['ordinary-jenyi', f.jenyiCareer],
    ['missing-cross-year', f.missingWageHistory],
    ['missing-half-exact', () => halfCoverageHistory(0)],
    ['missing-half-failed', () => halfCoverageHistory(1)],
    ['sequential', f.sequentialHistory],
    ['mixed-1998', f.mixed1998History],
    [
        'mixed-1998-clipped',
        () => mutate(f.mixed1998History, (l) => (l.earnings.find((e) => e.serial === 83).contributionBase = 500000)),
    ],
    ['jenyi-sickness', f.jenyiSickness1993Career],
    ['cooperative', () => f.cooperativeCareer(1995)],
    ['cooperative-invalid-ref', () => f.cooperativeCareer(1995, { page: 0 })],
    ['absence-capped', f.historicalLeaveCareer],
    ['absence-transition', () => f.cappedAbsenceCareer(2012, 'leave', 'exact')],
    ['absence-modern', () => f.modernComposedCareer(2021, 'exact')],
    ['wage-overlap', () => f.distinctWageCareer(2018)],
    ['efo', () => f.concurrentEfoFixture(2022).layout],
    ['ekho', () => f.ekhoCareer(2021)],
    ['ekho-independent', () => f.independentEkhoCareer(2021)],
    ['ekho-capped', f.cappedEkhoCareer],
    ['mandate-unsupported', () => f.concurrentMandateCareer(2019)],
    ['mandate-capped', () => f.concurrentMandateCareer(2006)],
    ['mandate-early', () => f.concurrentMandateCareer(1997)],
    ['mandate-absence', f.partialMandateCareer],
    ['mandate-deficit', f.mixed2010UnexplainedCareer],
    ['mandate-long-term', longTerm],
    ['mixed-modern', () => f.mixedRegimeCareer(2023)],
    ['mixed-capped', f.mixedEkho2011Career],
    ['mixed-overlap', () => f.overlappingMixedCareer(2020)],
    ['monthly-reduced', monthly],
    ['monthly-full', () => monthly(true)],
    ['monthly-invalid', () => mutate(monthly, (l) => (l.earnings.at(-1).bonus = 1))],
    ['missing-with-unresolved', () => mutate(f.missingWageHistory, (l) => (l.earnings.at(-1).regular = null))],
    ['missing-invalid-date', () => mutate(f.missingWageHistory, (l) => (l.insurance[0].start = '1994-02-30'))],
    ['mixed-with-monthly', () => combine([1998, f.mixed1998History], [2021, monthly])],
    [
        'sequential-with-cooperative',
        () => combine([1996, f.sequentialHistory], [1995, () => f.cooperativeCareer(1995)]),
    ],
    [
        'ekho-with-mandate',
        () => combine([2006, () => f.concurrentMandateCareer(2006)], [2021, () => f.ekhoCareer(2021)]),
    ],
    ['ordinary-invalid-review', () => mutate(f.career, (l) => l.issues.push({ page: 1, code: 'invalid-row' }))],
];
