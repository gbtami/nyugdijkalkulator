import test from 'node:test';
import assert from 'node:assert/strict';
import {
    benefitOnlyHistory,
    benefitInsurance,
    oldBenefit,
    wage,
    insurance,
    get,
    PreviewElement,
    previewFind,
    previewText,
} from './pdf-estimate-fixtures.mjs';
import { historicalBenefitExclusionDraft } from '../dist/pdf/historical-benefit-exclusion.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';
import { estimateSimplifiedPdf, estimatePdfComparison, prepareSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';

import { calculatePension } from '../dist/pension.js';
import { renderBaseline } from '../dist/pdf/review-ui.js';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { selectedProposalKind } from '../scripts/pdf-private-proposal-policy.mjs';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';

// Independently invented history; no authentic dates or amounts copied.
function layout(y = 1997) {
    const b = oldBenefit(y, 'unemploymentAllowance', {
        start: `${y}-02-01`,
        end: `${y}-03-31`,
        contributionBase: 29000,
        paidPensionContribution: 1740,
    });
    const w1 = wage(y, { serial: 102, start: `${y}-01-01`, end: `${y}-01-31`, regular: 42000, bonus: 6000 });
    const w2 = wage(y, { serial: 103, start: `${y}-04-01`, end: `${y}-12-31`, regular: 210000, bonus: 4000 });
    return benefitOnlyHistory([insurance(w1), benefitInsurance(b), insurance(w2)], [b, w1, w2]);
}
function draft(l, y = 1997) {
    const r = get(l);
    return historicalBenefitExclusionDraft(
        r,
        r.years.find((e) => e.year === y),
    );
}
for (const y of [1994, 1995, 1996, 1997])
    test(`exclusion draft accounts for all cells and days in ${y}`, () => {
        const l = layout(y),
            r = get(l),
            entry = r.years.find((e) => e.year === y),
            before = structuredClone(r);
        const d = historicalBenefitExclusionDraft(r, entry);
        assert.ok(d);
        assert.deepEqual(d.row, {
            year: y,
            regular: 252000,
            bonus: 10000,
            exempt: 0,
            days: 306,
            capAlreadyApplied: true,
        });
        assert.equal(d.trace.gross, 29000);
        assert.equal(d.trace.days, y === 1996 ? 60 : 59);
        assert.equal(d.recognisedDays, y === 1996 ? 366 : 365);
        assert.equal(d.favourableComparison, 'deferred');
        assert.equal(d.monetary.cells.length, 21);
        assert.equal(d.monetary.cells.filter((c) => c.role === 'excluded').length, 1);
        assert.equal(
            d.monetary.cells.find((c) => c.source.serial === 101 && c.source.field === 'paidPensionContribution').role,
            'corroborating',
        );
        assert.deepEqual(d.monetary.totals, { regular: 252000, bonus: 10000, exempt: 0, deduction: 0 });
        assert.equal(d.scopes.length, 1);
        assert.equal(d.scopes[0].sources.length, 6);
        assert.deepEqual(
            annualProposalInventory(r, entry)
                .all()
                .map((p) => p.kind),
            ['historicalUnemployment'],
        );
        assert.deepEqual(annualProposalInventory(r, entry).get('historicalUnemployment').payload, d);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.equal(coverageAudit(r).newlyPreparedYearCount, 1);
        assert.deepEqual(r, before);
        const confirmation = confirmPreparationAssumption(r, d.scopes[0]);
        assert.equal(confirmation.rule, 'historical-disjoint-unemployment-exclusion');
        for (const estimate of [estimateSimplifiedPdf, estimatePdfComparison]) {
            assert.equal(estimate(r).status, 'unavailable');
            const result = estimate(r, { confirmations: [confirmation] });
            assert.equal(result.status, 'calculated');
            assert.equal(result.years.find((e) => e.year === y).status, 'historical-unemployment-scenario');
        }
    });
test('broad service label can retain explicit allowance financial evidence', () => {
    const l = layout();
    l.insurance[1].benefitKind = 'historicalUnemploymentBenefit';
    assert.ok(draft(l));
});
test('two benefit payments account for all cells without adding service twice', () => {
    const l = layout(),
        b = l.earnings[0];
    b.end = '1997-02-28';
    l.earnings.push({ ...b, serial: 104, start: '1997-03-01', end: '1997-03-31', contributionBase: 30000 });
    const d = draft(l);
    assert.ok(d);
    assert.equal(d.trace.gross, 59000);
    assert.equal(d.trace.days, 59);
    assert.equal(d.recognisedDays, 365);
    assert.equal(d.monetary.cells.length, 28);
});
test('exact per-employment ceiling includes bonus; excess is not transferred', () => {
    const l = layout(),
        w = l.earnings[1];
    w.regular = 3300 * 31 - 6000;
    assert.ok(draft(l));
    w.bonus++;
    assert.equal(draft(l), undefined);
});
for (const [name, mutate] of [
    ['unidentified earnings label', (l) => delete l.earnings[0].benefitKind],
    ['broad earnings label', (l) => (l.earnings[0].benefitKind = 'historicalUnemploymentBenefit')],
    ['conflicting earnings label', (l) => (l.earnings[0].benefitKind = 'gyes')],
    ['missing benefit row', (l) => l.earnings.splice(0, 1)],
    ['missing benefit base', (l) => (l.earnings[0].contributionBase = null)],
    ['zero benefit base', (l) => (l.earnings[0].contributionBase = 0)],
    ['non-base benefit money', (l) => (l.earnings[0].regular = 100)],
    ['invalid contribution', (l) => (l.earnings[0].paidPensionContribution = -1)],
    ['partial financial coverage', (l) => (l.earnings[0].end = '1997-03-30')],
    ['overlap', (l) => (l.earnings[0].end = '1997-04-01')],
    ['legacy wage mapping', (l) => (l.earnings[1].category = 'mixed-insured')],
    ['missing wages', (l) => l.earnings.splice(1, 1)],
    ['partial wage interval', (l) => (l.earnings[1].end = '1997-01-30')],
    ['invalid reference', (l) => (l.earnings[0].page = 0)],
    ['structural issue', (l) => l.issues.push({ page: 1, code: 'unanchored-cell' })],
    ['incompatible insurance recognition', (l) => l.insurance[1].recognisedDays--],
    ['contradictory special regime', (l) => (l.earnings[0].ekhoEvidence = true)],
])
    test(`exclusion draft rejects ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(draft(l), undefined);
    });
test('entry from a different review cannot be used', () => {
    const a = get(layout()),
        b = get(layout());
    assert.equal(
        historicalBenefitExclusionDraft(
            a,
            b.years.find((e) => e.year === 1997),
        ),
        undefined,
    );
});
test('out-of-window draft is not available', () => {
    assert.equal(draft(layout(1998), 1998), undefined);
});

test('cross-year insurance is clipped without prorating annual money', () => {
    const l = layout(),
        i = l.insurance[0];
    i.start = '1996-12-01';
    i.recognisedDays += 31;
    const s = l.serviceStatements[0];
    s.start = i.start;
    const total = s.years * 365 + s.days + 31;
    s.years = Math.floor(total / 365);
    s.days = total % 365;
    const d = draft(l);
    assert.ok(d);
    assert.equal(d.row.days, 306);
    assert.equal(d.recognisedDays, 365);
    assert.equal(d.row.regular, 252000);
});

test('combined statutory label supports exclusion draft without guessing subtype', () => {
    const l = layout();
    l.insurance[1].benefitKind = 'historicalUnemploymentBenefit';
    l.earnings[0].benefitKind = 'unemploymentAllowanceOrEarningsReplacement';
    const r = get(l),
        entry = r.years.find((e) => e.year === 1997),
        d = historicalBenefitExclusionDraft(r, entry);
    assert.ok(d);
    assert.equal(d.trace.kind, 'unemploymentAllowanceOrEarningsReplacement');
    assert.deepEqual(d.trace.kinds, ['unemploymentAllowanceOrEarningsReplacement']);
    assert.equal(d.trace.exclusionOnly, true);
    assert.equal(d.favourableComparison, 'deferred');
    assert.deepEqual(d.row, {
        year: 1997,
        regular: 252000,
        bonus: 10000,
        exempt: 0,
        days: 306,
        capAlreadyApplied: true,
    });
    assert.equal(d.monetary.cells.length, 21);
    assert.equal(d.recognisedDays, 365);
    assert.deepEqual(
        annualProposalInventory(r, entry)
            .all()
            .map((p) => p.kind),
        ['historicalUnemployment'],
    );
    assert.deepEqual(annualProposalInventory(r, entry).get('historicalUnemployment').payload, d);
    const token = confirmPreparationAssumption(r, d.scopes[0]);
    assert.equal(estimateSimplifiedPdf(r).status, 'unavailable');
    assert.equal(estimateSimplifiedPdf(r, { confirmations: [token] }).status, 'calculated');
});
test('mixed explicit payment labels preserve each category in exclusion trace', () => {
    const l = layout(),
        b = l.earnings[0];
    b.end = '1997-02-28';
    l.earnings.push({
        ...b,
        serial: 104,
        start: '1997-03-01',
        end: '1997-03-31',
        benefitKind: 'unemploymentAllowanceOrEarningsReplacement',
    });
    const d = draft(l);
    assert.ok(d);
    assert.equal(d.trace.gross, 58000);
    assert.deepEqual(
        new Set(d.trace.kinds),
        new Set(['unemploymentAllowance', 'unemploymentAllowanceOrEarningsReplacement']),
    );
    assert.equal(d.trace.days, 59);
    assert.equal(d.monetary.cells.length, 28);
});

test('combined hint cannot activate a modern benefit baseline', () => {
    const l = layout(2024);
    l.insurance[1].benefitKind = 'unemploymentAllowanceOrEarningsReplacement';
    l.earnings[0].benefitKind = 'unemploymentAllowanceOrEarningsReplacement';
    const r = get(l);
    assert.equal(estimateSimplifiedPdf(r).status, 'unavailable');
});

// Integration checks for the now-active scoped family. Keep the synthetic
// arithmetic above independent of the selected annual preparation.
function combinedLayout(y = 1997) {
    const l = layout(y);
    l.insurance[1].benefitKind = 'historicalUnemploymentBenefit';
    l.earnings[0].benefitKind = 'unemploymentAllowanceOrEarningsReplacement';
    return l;
}
function proposal(r, y = 1997) {
    return annualProposalInventory(
        r,
        r.years.find((e) => e.year === y),
    ).get('historicalUnemployment');
}
function accepted(r, y = 1997) {
    return { confirmations: proposal(r, y).scopes.map((s) => confirmPreparationAssumption(r, s)) };
}

test('selected historical exclusion accounts for gross, divisor, service and both qualified modes', () => {
    const r = get(combinedLayout()),
        before = structuredClone(r),
        a = accepted(r);
    const p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    const selected = p.years.find((e) => e.year === 1997);
    assert.equal(selectedProposalKind(selected), 'historicalUnemployment');
    assert.deepEqual(selected.monetary, proposal(r).payload.monetary);
    assert.deepEqual(
        p.input.earnings.find((e) => e.year === 1997),
        { year: 1997, regular: 252000, bonus: 10000, exempt: 0, days: 306, capAlreadyApplied: true },
    );
    assert.equal(p.input.serviceDays, 7305 + 365);
    assert.equal(p.input.amountServiceDays, 7305 + 365);
    const e = estimatePdfComparison(r, a);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'conditional-calculated');
    assert.deepEqual(e.result.detailed.deferredBenefitYears, [1997]);
    assert.equal(e.result.detailed.years.find((y) => y.year === 1997).status, 'simplified');
    assert.ok(e.assumptions.includes('confirmed-historical-unemployment-exclusion'));
    assert.ok(!e.assumptions.includes('historical-gyes-exclusion'));
    for (const mode of ['simplified', 'detailed']) {
        assert.deepEqual(e.qualifications[mode], ['conditional-assumptions', 'deferred-favourable-calculation']);
        const c = mode === 'simplified' ? e.result.simplified : e.result.detailed.calculation;
        assert.equal(c.days, 7305 + 306);
        assert.equal(c.annual.find((y) => y.year === 1997).eligibleGross, 262000);
    }
    assert.deepEqual(e.qualifications.benefitYears, [1997]);
    assert.deepEqual(e.qualifications.missingEarningsYears, []);
    assert.deepEqual(e.result.simplified, calculatePension(p.input));
    const bound = e.result.detailed.benefitUpperBound;
    assert.ok(bound);
    assert.equal(bound.annual.find((y) => y.year === 1997).grossUpper, 291000);
    assert.equal(bound.annual.find((y) => y.year === 1997).additionalDays, 59);
    assert.deepEqual(e.result.detailed.historicalGyesReferences, []);
    assert.deepEqual(r, before);
});

test('confirmation must be issued for the exact review and complete annual source set', () => {
    const r = get(combinedLayout()),
        foreign = get(combinedLayout()),
        p = proposal(r),
        scope = p.scopes[0];
    for (const a of [
        { confirmations: [] },
        { confirmations: p.scopes },
        structuredClone(accepted(r)),
        accepted(foreign),
        { confirmations: [confirmPreparationAssumption(r, { ...scope, sources: scope.sources.slice(1) })] },
        {
            confirmations: [
                confirmPreparationAssumption(r, { ...scope, rule: 'historical-disjoint-unemployment-exclusion-other' }),
            ],
        },
    ]) {
        assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
    }
    assert.equal(estimatePdfComparison(r, accepted(r)).status, 'calculated');
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
});

test('coverage diagnostics do not issue persistent consent or leak local financial data', () => {
    const r = get(combinedLayout()),
        before = structuredClone(r),
        blocked = blockedYearProbe(r);
    assert.match(JSON.stringify(blocked), /"historicalUnemploymentExclusionAvailable":true/);
    const summary = residualBlockerAudit(r);
    assert.equal(summary.automatic.blockedYearCount, 1);
    assert.equal(summary.allExistingScenarios.blockedYearCount, 0);
    assert.equal(summary.allExistingScenarios.benefitYearCount, 1);
    assert.equal(summary.allExistingScenarios.benefitExclusionOnlyCount, 1);
    assert.equal(summary.allExistingScenarios.deferredBenefitCount, 1);
    assert.deepEqual(summary.residualYears, []);
    for (const result of [summary, blocked])
        assert.doesNotMatch(
            JSON.stringify(result),
            /"(?:monetary|wageCeilings|scopes|payload|page|serial|confirmations)":|262000|29000|291000/,
        );
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    assert.deepEqual(r, before);
});

test('unidentified payment and independent private export restrictions remain blocked', () => {
    const l = combinedLayout();
    delete l.earnings[0].benefitKind;
    const unresolved = get(l);
    assert.equal(proposal(unresolved), undefined);
    assert.equal(
        residualBlockerAudit(unresolved).residualYears.find((y) => y.year === 1997).historicalBenefitChecks
            .benefitChecks[0].earningsLabel,
        'unidentified',
    );
    const r = get(combinedLayout()),
        a = accepted(r);
    assert.throws(() => privateMakFill(r, a), /Historical unemployment exclusion not independently verified/);
    assert.throws(() => privateModeComparison(r, a), /Unmatched confirmation/);
});

test('individual and grouped UI actions disclose exclusion and reset consent', () => {
    const r = get(combinedLayout()),
        previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        for (const action of [
            (n) =>
                n.tag === 'button' && n.textContent === '1997: munkabér és munkanélküli ellátás – feltételes számítás',
            (n) => n.className === 'primary pdf-scenario-primary',
        ]) {
            const view = renderBaseline(r),
                b = previewFind(view, action);
            assert.ok(b);
            assert.match(previewText(view), /kedvezőbb ellátásszámítás nem igazolt/);
            assert.equal(
                previewFind(view, (n) => n.className === 'amount'),
                undefined,
            );
            b.click();
            const next = view.replacement;
            assert.ok(next);
            assert.ok(previewFind(next, (n) => n.className === 'amount'));
            assert.match(previewText(next), /Feltételezésen alapuló számítás/);
            assert.match(previewText(next), /Kedvezőbb ellátásszámítás ebben a változatban nem történt/);
            previewFind(
                next,
                (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
            ).click();
            assert.equal(
                previewFind(next.replacement, (n) => n.className === 'amount'),
                undefined,
            );
        }
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('two independently confirmed historical unemployment years cannot authorize one another', () => {
    const l = combinedLayout(1997),
        other = combinedLayout(1996);
    for (const row of other.insurance.slice(0, 3)) l.insurance.push({ ...row, serial: row.serial + 10 });
    for (const row of other.earnings.slice(0, 3)) l.earnings.push({ ...row, serial: row.serial + 10 });
    const s = l.serviceStatements[0];
    s.start = '1996-01-01';
    const total = s.years * 365 + s.days + 366;
    s.years = Math.floor(total / 365);
    s.days = total % 365;
    const r = get(l),
        a = accepted(r, 1996),
        b = accepted(r, 1997);
    for (const [only, missing] of [
        [a, 1997],
        [b, 1996],
    ]) {
        const p = prepareSimplifiedPdf(r, only);
        assert.equal(p.status, 'unavailable');
        assert.equal(p.years.find((y) => y.year === missing).status, 'unavailable');
    }
    const e = estimatePdfComparison(r, { confirmations: [...a.confirmations, ...b.confirmations] });
    assert.equal(e.status, 'calculated');
    assert.deepEqual(e.result.detailed.deferredBenefitYears, [1996, 1997]);
    assert.equal(e.serviceDays, 7305 + 365 + 366);
    assert.equal(e.result.simplified.days, 7305 + 306 * 2);
});
