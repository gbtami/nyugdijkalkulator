import test from 'node:test';
import assert from 'node:assert/strict';
import {
    estimateSimplifiedPdf,
    estimatePdfComparison,
    estimateSupplementedPdf,
    prepareSimplifiedPdf,
    calculatePreparedOrdinaryPdf,
} from '../dist/pdf/simplified-estimate.js';
import { renderBaseline } from '../dist/pdf/review-ui.js';
import {
    career,
    get,
    normal,
    gyesCareer,
    historicalGyesCareer,
    missingWageHistory,
    missingEarningsConfirmation,
    mixed1998History,
    mixed1998Confirmation,
    sequentialHistory,
    sequentialConfirmation,
    PreviewElement,
    previewFind,
    previewText,
    renderPreview,
    wage,
} from './pdf-estimate-fixtures.mjs';

const conditional = 'conditional-assumptions',
    missing = 'known-earnings-only',
    deferred = 'deferred-favourable-calculation',
    supported = 'supported-estimate';
const q = (e) => {
    assert.equal(e.status, 'calculated');
    return e.qualifications;
};
const flatten = (n) => [n, ...n.children.flatMap(flatten)];
const panels = (n) => flatten(n).filter((x) => x.className === 'pdf-result-qualifications');
const scope = (history, uncoveredAfterStatementDays, missingEarningsYears, benefitYears, simplified, detailed) => ({
    history,
    earlierHistory: 'not-established',
    uncoveredAfterStatementDays,
    missingEarningsYears,
    benefitYears,
    simplified,
    detailed,
});
const baseline = (days, missingYears, benefitYears, simple, detail) =>
    scope('reported-history-only', days, missingYears, benefitYears, simple, detail);
function assertAdjacent(view, expected) {
    const card = view.children.find((n) => n.className === 'pdf-estimate-comparison');
    assert.ok(card);
    const all = flatten(card),
        amounts = all.filter((n) => n.className === 'amount');
    assert.equal(amounts.length, expected.length);
    assert.equal(panels(card).length, expected.length);
    const parents = all.filter((n) => n.children.some((c) => c.className === 'amount'));
    for (const [i, p] of parents.entries()) {
        const index = p.children.findIndex((c) => c.className === 'amount');
        const qualification = p.children[index + 1];
        assert.equal(qualification.className, 'pdf-result-qualifications');
        const text = previewText(qualification);
        for (const pattern of expected[i].includes) assert.match(text, pattern);
        for (const pattern of expected[i].excludes ?? []) assert.doesNotMatch(text, pattern);
    }
}
const missingText = /Hiányos kereseti adatok/;
const deferredText = /Kedvezőbb ellátásszámítás ebben a változatban nem történt/;
const supportedText = /Becslés a támogatott szabályok/;
const conditionalText = /Feltételezésen alapuló számítás/;

function ordinaryModelCareer() {
    const l = career(
        Array.from({ length: 20 }, (_, i) => wage(2000 + i, { regular: i < 5 ? 1800000 : 3600000, serial: i + 1 })),
    );
    l.serviceStatements[0].start = '2000-01-01';
    return l;
}

test('phase 382 current statement end cannot establish earlier career completeness', async () => {
    const complete = get(ordinaryModelCareer(), '2026-01-01'),
        partial = get(ordinaryModelCareer());
    for (const fn of [estimateSimplifiedPdf, estimatePdfComparison]) {
        assert.deepEqual(q(fn(complete)), baseline(0, [], [], [], null));
        assert.deepEqual(q(fn(partial)), baseline(334, [], [], [], null));
    }
    assertAdjacent(await renderPreview(complete), [
        {
            includes: [/Nem igazolt, hogy a dokumentum kezdete előtti/, /Csak a nyilvántartott adatok/],
            excludes: [supportedText, missingText, deferredText, conditionalText, /nap nincs lefedve/],
        },
    ]);
    assertAdjacent(await renderPreview(partial), [
        { includes: [/334 nap nincs lefedve/], excludes: [supportedText, missingText, deferredText] },
    ]);
});

test('phase 340 automatic proportional assumption is not labelled a supported complete estimate', () => {
    const l = ordinaryModelCareer();
    l.earnings[6].regular = 375000;
    const r = get(l, '2026-01-01');
    assert.deepEqual(q(estimateSimplifiedPdf(r)), baseline(0, [], [], [conditional], null));
});

test('phase 340 automatically retained modern contribution-floor fallback is qualified', () => {
    const r = get(career(), '2026-01-01');
    assert.ok(prepareSimplifiedPdf(r).assumptions.includes('unresolved-contribution-floor'));
    assert.deepEqual(q(estimatePdfComparison(r)), baseline(0, [], [], [conditional], null));
});

test('phase 340 ordinary prepared-only API does not claim coverage when no statement is supplied', () => {
    const p = prepareSimplifiedPdf(get(ordinaryModelCareer()));
    assert.equal(p.status, 'prepared');
    assert.deepEqual(q(calculatePreparedOrdinaryPdf(p)), baseline(null, [], [], [], null));
});

test('phase 340 resolved detailed benefit comparison leaves the simple amount qualified', async () => {
    const r = get(gyesCareer()),
        e = estimatePdfComparison(r);
    assert.equal(e.result.detailed.status, 'favourable-calculated');
    assert.deepEqual(q(e), baseline(334, [], [2024], [conditional, deferred], [conditional]));
    assert.deepEqual(q(estimateSimplifiedPdf(r)), baseline(334, [], [2024], [conditional, deferred], null));
    assertAdjacent(await renderPreview(r), [
        { includes: [deferredText, conditionalText], excludes: [missingText] },
        { includes: [conditionalText], excludes: [deferredText, missingText] },
    ]);
});

test('phase 340 deferred historical benefit leaves no detailed qualification without an amount', async () => {
    const r = get(historicalGyesCareer()),
        e = estimatePdfComparison(r);
    assert.equal(e.result.detailed.status, 'favourable-unavailable');
    assert.deepEqual(q(e), baseline(334, [], [2000], [conditional, deferred], null));
    assertAdjacent(await renderPreview(r), [
        { includes: [deferredText, conditionalText], excludes: [missingText, supportedText] },
    ]);
});

test('phase 340 known-earnings-only scope records both missing years without inventing earnings', async () => {
    const r = get(missingWageHistory()),
        a = missingEarningsConfirmation(r, [1994, 1995]);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, missingEarningsConfirmation(r, [1994])).status, 'unavailable');
    const e = estimatePdfComparison(r, a);
    assert.deepEqual(q(e), baseline(334, [1994, 1995], [], [conditional, missing], [conditional, missing]));
    assert.equal(e.result.simplified.final, 274490);
    assert.deepEqual(q(estimateSimplifiedPdf(r, a)), baseline(334, [1994, 1995], [], [conditional, missing], null));
    assertAdjacent(
        await renderPreview(r, a.confirmations),
        Array.from({ length: 2 }, () => ({
            includes: [missingText, /1994, 1995/, /nem teljes nyugdíjbecslés/, conditionalText],
            excludes: [supportedText, deferredText],
        })),
    );
});

test('phase 340 partially uncovered sequential employment remains known-earnings-only', async () => {
    const r = get(sequentialHistory()),
        a = sequentialConfirmation(r),
        e = estimatePdfComparison(r, a);
    assert.deepEqual(q(e), baseline(334, [1996], [], [conditional, missing], [conditional, missing]));
    assertAdjacent(
        await renderPreview(r, a.confirmations),
        Array.from({ length: 2 }, () => ({ includes: [missingText, /1996/], excludes: [supportedText, deferredText] })),
    );
});

function combined() {
    const l = mixed1998History(),
        m = missingWageHistory();
    l.insurance.push(m.insurance.find((i) => i.start === '1994-04-15'));
    const total = l.insurance.reduce((n, i) => n + i.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1994-04-15', years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        a = {
            confirmations: [
                ...missingEarningsConfirmation(r, [1994, 1995]).confirmations,
                ...mixed1998Confirmation(r).confirmations,
            ],
        };
    return { r, a };
}

test('phase 340 independent conditions coexist in both amounts and survive supplementation', async () => {
    const { r, a } = combined(),
        before = structuredClone(r),
        e = estimatePdfComparison(r, a);
    const flags = [conditional, missing, deferred];
    assert.deepEqual(q(e), baseline(334, [1994, 1995], [1998], flags, flags));
    assertAdjacent(
        await renderPreview(r, a.confirmations),
        Array.from({ length: 2 }, () => ({
            includes: [missingText, conditionalText, deferredText],
            excludes: [supportedText],
        })),
    );
    const period = { from: '2026-02', to: '2026-04', monthlyGross: 420000, dailyHours: 8 };
    const s = estimateSupplementedPdf(r, [period], a);
    assert.deepEqual(
        s.qualifications,
        scope('reported-history-with-supplement', 245, [1994, 1995], [1998], flags, flags),
    );
    assert.deepEqual(estimatePdfComparison(r, a), e);
    assert.deepEqual(r, before);
});

test('phase 340 full post-statement supplement clears only its calendar gap, not conditional status', () => {
    const r = normal(),
        s = estimateSupplementedPdf(r, [{ from: '2026-01', to: '2026-11', monthlyGross: 420000, dailyHours: 8 }]);
    assert.deepEqual(s.qualifications, scope('reported-history-with-supplement', 0, [], [], [conditional], null));
    assert.equal(q(estimatePdfComparison(r)).uncoveredAfterStatementDays, 334);
});

test('phase 340 recent-employment panels display each qualification adjacent to amount and clear on edit', async () => {
    const { r, a } = combined(),
        view = await renderPreview(r, a.confirmations),
        recent = previewFind(view, (n) => n.className === 'pdf-recent-employment');
    assert.ok(recent);
    const row = previewFind(recent, (n) => n.className === 'pdf-recent-row'),
        inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
    inputs[0].value = '2026-02';
    inputs[1].value = '2026-04';
    inputs[2].value = '420000';
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(recent, (n) => n.tag === 'button' && n.textContent === 'Kiegészített tesztszámítás').click();
        const card = previewFind(recent, (n) => n.className === 'pdf-estimate-comparison');
        assert.ok(card);
        const parents = flatten(card).filter((n) => n.children.some((c) => c.className === 'amount'));
        assert.equal(parents.length, 2);
        for (const p of parents) {
            const panel = p.children[p.children.findIndex((c) => c.className === 'amount') + 1];
            assert.equal(panel.className, 'pdf-result-qualifications');
            const text = previewText(panel);
            for (const pattern of [
                missingText,
                deferredText,
                conditionalText,
                /245 nap nincs lefedve/,
                /megadott későbbi béridőszakok/,
            ])
                assert.match(text, pattern);
            assert.doesNotMatch(text, supportedText);
        }
        inputs[2].oninput();
        assert.equal(panels(recent).length, 0);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 340 layout failure cannot be turned into known-earnings-only research', async () => {
    const l = missingWageHistory();
    l.issues.push({ page: 2, code: 'unanchored-cell' });
    const r = get(l);
    const a = missingEarningsConfirmation(r, [1994, 1995]);
    assert.deepEqual(a.confirmations, []);
    for (const fn of [estimateSimplifiedPdf, estimatePdfComparison]) {
        const e = fn(r, a);
        assert.equal(e.status, 'unavailable');
        assert.ok(!('qualifications' in e));
        assert.ok(!('result' in e));
    }
    const view = await renderPreview(r);
    assert.equal(panels(view).length, 0);
    assert.ok(!previewFind(view, (n) => n.className === 'amount'));
    assert.ok(!previewFind(view, (n) => n.className === 'pdf-scenario-offer'));
    assert.throws(
        () => estimateSupplementedPdf(r, [{ from: '2026-01', to: '2026-11', monthlyGross: 420000, dailyHours: 8 }], a),
        RangeError,
    );
});

test('phase 340 grouped missing-earnings confirmation and resetting do not retain qualification state', () => {
    const r = get(missingWageHistory()),
        previous = globalThis.document,
        prevWindow = globalThis.window;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    globalThis.window = { confirm: () => true };
    try {
        const view = renderBaseline(r);
        assert.equal(panels(view).length, 0);
        const grouped = previewFind(view, (n) => n.className === 'primary pdf-scenario-primary');
        assert.ok(grouped);
        grouped.click();
        const next = view.replacement;
        assert.ok(next);
        assert.equal(panels(next).length, 2);
        for (const panel of panels(next)) assert.match(previewText(panel), missingText);
        previewFind(
            next,
            (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
        ).click();
        assert.equal(panels(next.replacement).length, 0);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
        if (prevWindow === undefined) delete globalThis.window;
        else globalThis.window = prevWindow;
    }
});

// A late statement start is not proof of either earlier employment or its
// absence. Even an earlier statement is not proof of a first insured date.
test('phase 382 earlier statement changes amount without proving complete career', () => {
    const late = ordinaryModelCareer(),
        early = ordinaryModelCareer();
    for (let y = 1994; y < 2000; y++) {
        const w = wage(y, { regular: 620000, serial: y - 1990 + 50 });
        early.earnings.push(w);
        early.insurance.push({
            page: 1,
            serial: w.serial,
            start: w.start,
            end: w.end,
            category: 'employee',
            recognisedDays: (Date.parse(w.end) - Date.parse(w.start)) / 86400000 + 1,
        });
    }
    const total = early.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(early.serviceStatements[0], {
        start: '1994-01-01',
        years: Math.floor(total / 365),
        days: total % 365,
    });
    for (const l of [late, early]) {
        const result = estimateSimplifiedPdf(get(l, '2026-01-01'));
        assert.equal(result.status, 'calculated');
        assert.equal(result.qualifications.earlierHistory, 'not-established');
        assert.equal(result.qualifications.uncoveredAfterStatementDays, 0);
        assert.ok(!result.qualifications.simplified.includes(supported));
    }
    assert.notEqual(
        estimateSimplifiedPdf(get(late, '2026-01-01')).result.simplified.final,
        estimateSimplifiedPdf(get(early, '2026-01-01')).result.simplified.final,
    );
});
