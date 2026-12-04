import { composedMissingEarningsPreparation, missingEarningsRule } from '../dist/pdf/missing-earnings.js';
// Phase 329: replay the immutable Phase 328 observations against the scoped component.
// No new statutory evidence, no authentic data, no external calculator calls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
    prepareSimplifiedPdf,
    estimateSimplifiedPdf,
    estimatePdfComparison,
    baselineAuditRows,
} from '../dist/pdf/simplified-estimate.js';
import { annualSourceRefs, preparationScopeValid } from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { validDay } from '../dist/pdf/preparation-evidence.js';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import {
    accepted,
    get,
    missingWageHistory,
    scope,
    year,
    normal,
    sequentialHistory,
    sequentialConfirmation,
    missingEarningsConfirmation,
    insurance,
    wage,
    renderPreview,
    PreviewElement,
    previewFind,
    previewText,
} from './pdf-estimate-fixtures.mjs';
import {
    missingEarningsAuditCases,
    halfCoverageHistory,
    reconcileMissing,
} from './pdf-estimate-missing-earnings-audit-fixtures.mjs';

const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const summary = ({ days, actualDays, total, monthly, degressed, serviceYears, percent, final, annual }) => ({
    days,
    actualDays,
    total,
    monthly,
    degressed,
    serviceYears,
    percent,
    final,
    annualDigest: digest(annual),
});
const attempt = (fn) => {
    try {
        return fn();
    } catch (e) {
        return { error: e.message };
    }
};
const proposalFor = (r, y) => composedMissingEarningsPreparation(r, year(r, y));
export function observeMissing(c) {
    const { l, y, selected } = c,
        r = get(l),
        entry = year(r, y),
        a = missingEarningsConfirmation(r, selected),
        p = prepareSimplifiedPdf(r, a);
    const sources = annualSourceRefs(r, y),
        s = scope(r, y, missingEarningsRule),
        validScope = preparationScopeValid(r, s);
    const proposal = proposalFor(r, y)?.recognisedDays ?? null;
    const { insurance } = sourceRecordsForYear(r, y);
    const defects =
        proposal === null
            ? []
            : [
                  ...(!validScope ? ['malformed-reference'] : []),
                  ...(insurance.some((i) => i.cooperativeSubtype) ? ['cooperative-subtype'] : []),
                  ...(insurance.some((i) => i.tenHourWorkdays != null && i.tenHourWorkdays !== 0)
                      ? ['invalid-workdays']
                      : []),
                  ...(insurance.some((i) => !validDay(i.start) || !validDay(i.end)) ? ['invalid-date'] : []),
              ];
    const result = {
        proposal,
        validScope,
        defects,
        issues: entry.issues,
        automatic: year(prepareSimplifiedPdf(r), y).status,
        legacy: year(p, y).status,
        selected: selected.map((k) => ({
            year: k,
            status: year(p, k).status,
            recognisedDays: year(p, k).recognisedDays ?? null,
        })),
        career: p.status,
        scopeAcceptance: validScope ? year(prepareSimplifiedPdf(r, accepted(r, s)), y).status : null,
        sourceCount: sources.length,
    };
    if (p.status === 'unavailable') return { ...result, blockers: p.blockers };
    const simple = estimateSimplifiedPdf(r, a),
        comparison = estimatePdfComparison(r, a);
    assert.equal(simple.status, comparison.status);
    const exported = attempt(() => {
        const { final, days, years, endDate } = privateMakFill(r, a);
        return { final, days, years, endDate };
    });
    const privateComparison = attempt(() => {
        const { confirmedYears, makForm, delta } = privateModeComparison(r, a);
        return { confirmedYears, makForm, delta };
    });
    const input = {
        service: p.input.serviceDays,
        amountService: p.input.amountServiceDays,
        rows: p.input.earnings.length,
        divisor: p.input.earnings.reduce((n, a) => n + a.days, 0),
        inputDigest: digest(p.input),
    };
    if (simple.status !== 'calculated')
        return { ...result, input, calculation: simple.status, blockers: simple.blockers, exported, privateComparison };
    assert.deepEqual(comparison.result.simplified, simple.result.simplified);
    const d = comparison.result.detailed;
    return {
        ...result,
        input,
        calculation: simple.status,
        simplified: summary(simple.result.simplified),
        simpleDetailed: simple.result.detailed.status,
        detailed: { status: d.status, ...(d.calculation ? { calculation: summary(d.calculation) } : {}) },
        exported,
        privateComparison,
    };
}
const cases = missingEarningsAuditCases();
const frozen = JSON.parse(
    readFileSync(new URL('./fixtures/phase-328-missing-earnings-observations.json', import.meta.url), 'utf8'),
);
for (const c of cases)
    test(`Phase 329 missing earnings ${c.label}`, () => {
        const old = frozen[c.label];
        assert.ok(old);
        const r = get(c.l),
            before = structuredClone(r),
            a = missingEarningsConfirmation(r, c.selected),
            p = prepareSimplifiedPdf(r, a),
            proposal = proposalFor(r, c.y);
        const next = observeMissing(c);
        assert.equal(next.automatic, old.automatic);
        if (old.defects.length) {
            assert.equal(proposal, undefined);
            assert.equal(year(p, c.y).status, 'unavailable');
            assert.equal(p.status, 'unavailable');
        } else {
            // The automatic non-proposal retains the ordinary route. Its formerly
            // unused year selection is now absent, so private export is not compared.
            if (old.proposal === null && old.automatic !== 'unavailable') {
                const { exported: _oldExport, privateComparison: _oldPrivate, ...rest } = old;
                const { exported, privateComparison: _privateComparison, ...actual } = next;
                assert.deepEqual(actual, rest);
                assert.equal(exported.final, old.simplified.final);
                assert.throws(() => privateMakFill(r, [c.y]), /Unmatched confirmation/);
                assert.throws(() => privateModeComparison(r, [c.y]), /Unmatched confirmation/);
            } else assert.deepEqual(next, old);
            if (old.proposal !== null) {
                assert.equal(sourceRecordsForYear(r, c.y).earnings.length, 0);
                assert.ok(proposal.scopes[0].sources.every((ref) => ref.table === 'insurance'));
                assert.equal(proposal.recognisedDays, old.proposal);
                assert.deepEqual(proposal.evidence, {
                    status: 'incomplete',
                    earnings: 'unknown',
                    additionalDivisorDays: 0,
                });
                assert.ok(!('row' in proposal));
                assert.ok(!('monetaryCells' in proposal));
                if (year(p, c.y).status === 'missing-earnings-scenario') {
                    assert.ok(!('row' in year(p, c.y)));
                    assert.ok(!('monetaryCells' in year(p, c.y)));
                    assert.deepEqual(year(p, c.y).evidence, proposal.evidence);
                    if (p.status === 'prepared') assert.ok(!p.input.earnings.some((e) => e.year === c.y));
                }
            }
        }
        for (const bad of [
            [c.y],
            { confirmations: [], legacyYears: [c.y] },
            ...(old.validScope ? [accepted(r, scope(r, c.y, 'missing-earnings'))] : []),
        ])
            assert.equal(year(prepareSimplifiedPdf(r, bad), c.y).status, old.automatic);
        assert.deepEqual(r, before);
    });
test('Phase 328 frozen labels are complete and unique', () => {
    assert.equal(new Set(cases.map((c) => c.label)).size, cases.length);
    assert.deepEqual(cases.map((c) => c.label).sort(), Object.keys(frozen).sort());
    const observations = Object.values(frozen),
        proposals = observations.filter((o) => o.proposal !== null),
        supported = proposals.filter((o) => !o.defects.length);
    assert.equal(observations.length, 169);
    assert.equal(proposals.length, 70);
    assert.equal(supported.length, 55);
    assert.equal(supported.filter((o) => o.career === 'prepared' && o.calculation === 'calculated').length, 51);
    for (const [kind, count] of [
        ['malformed-reference', 9],
        ['cooperative-subtype', 2],
        ['invalid-workdays', 2],
        ['invalid-date', 2],
    ])
        assert.equal(proposals.filter((o) => o.defects.includes(kind)).length, count);
    assert.equal(observations.filter((o) => o.proposal === null).length, 99);
    assert.deepEqual(
        Object.keys(frozen).filter((k) => frozen[k].proposal === null && frozen[k].automatic !== 'unavailable'),
        ['earnings/regular/10000'],
    );
});
test('Phase 328 cross-year independent selections, service and known earnings', () => {
    const r = get(missingWageHistory()),
        before = structuredClone(r),
        a = scope(r, 1994, missingEarningsRule),
        b = scope(r, 1995, missingEarningsRule);
    assert.deepEqual(a.sources, b.sources);
    assert.equal(a.sources.length, 1);
    for (const s of [a, b]) {
        const p = prepareSimplifiedPdf(r, accepted(r, s));
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, s.year).status, 'missing-earnings-scenario');
        assert.equal(year(p, s === a ? 1995 : 1994).status, 'unavailable');
    }
    for (const bad of [
        { confirmations: [{ ...accepted(r, a).confirmations[0] }] },
        accepted(get(missingWageHistory()), a),
        accepted(r, { ...a, rule: 'unrelated' }),
    ])
        assert.equal(year(prepareSimplifiedPdf(r, bad), 1994).status, 'unavailable');
    const p = prepareSimplifiedPdf(r, accepted(r, a, b));
    assert.equal(p.status, 'prepared');
    assert.deepEqual([year(p, 1994).recognisedDays, year(p, 1995).recognisedDays], [261, 41]);
    assert.deepEqual([p.input.serviceDays, p.input.amountServiceDays], [7607, 7607]);
    assert.deepEqual(p.input.earnings, prepareSimplifiedPdf(normal()).input.earnings);
    const e = estimatePdfComparison(r, accepted(r, a, b));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7305);
    assert.equal(e.result.detailed.status, 'conditional-calculated');
    assert.deepEqual(e.result.detailed.calculation, e.result.simplified);
    assert.equal(e.result.simplified.final, 274490);
    assert.equal(e.result.simplified.total, 131670192);
    assert.ok(baselineAuditRows(e).every((a) => a.year !== 1994 && a.year !== 1995));
    assert.deepEqual(r, before);
});
test('Phase 328 exact half-coverage versus stricter private official form coverage', () => {
    for (const delta of [-1, 0, 1]) {
        const r = get(halfCoverageHistory(delta)),
            selected = Array.from({ length: delta === 1 ? 9 : 8 }, (_, i) => 1988 + i),
            a = missingEarningsConfirmation(r, selected),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(r.recognisedDays, 5844 + delta);
        if (delta === 1) {
            assert.equal(p.status, 'unavailable');
            assert.deepEqual(p.blockers, ['insufficient-coverage']);
            continue;
        }
        assert.equal(p.status, 'prepared');
        assert.equal(
            p.input.earnings.reduce((n, e) => n + e.days, 0),
            2922,
        );
        assert.equal(p.input.serviceDays, 5844 + delta);
        assert.equal(estimatePdfComparison(r, a).result.simplified.final, 308495);
        assert.throws(() => privateMakFill(r, a), /Not representable on official form/);
    }
});
test('Phase 328 private helper exact scope and existing migrated combination', () => {
    const r = get(missingWageHistory()),
        years = [1994, 1995],
        a = accepted(r, ...years.map((y) => scope(r, y, missingEarningsRule)));
    assert.equal(prepareSimplifiedPdf(r, a).status, 'prepared');
    assert.equal(privateMakFill(r, a).days, 7305);
    assert.equal(privateModeComparison(r, a).makForm.status, 'existing-private-helper-available');
    for (const bad of [
        years,
        { confirmations: [], legacyYears: years },
        accepted(r, ...years.map((y) => scope(r, y, 'missing-earnings'))),
    ]) {
        assert.throws(() => privateMakFill(r, bad), /Preparation unavailable/);
        assert.throws(() => privateModeComparison(r, bad), /Comparison unavailable/);
    }
    for (const extra of [
        { confirmations: [...a.confirmations, a.confirmations[0]] },
        { confirmations: [...a.confirmations, ...accepted(r, scope(r, 1994, 'unused')).confirmations] },
        { ...a, legacyYears: years },
    ]) {
        assert.throws(() => privateMakFill(r, extra), /Unmatched confirmation/);
        assert.throws(() => privateModeComparison(r, extra), /Unmatched confirmation/);
    }
    const l = sequentialHistory();
    l.insurance.push(insurance(wage(1994, { serial: 101 })));
    reconcileMissing(l);
    const q = get(l),
        selection = sequentialConfirmation(q, [1994]);
    assert.equal(prepareSimplifiedPdf(q, selection).status, 'prepared');
    assert.deepEqual(privateModeComparison(q, selection).confirmedYears, [1994, 1996]);
    assert.equal(privateMakFill(q, selection).final, estimatePdfComparison(q, selection).result.simplified.final);
    assert.equal(prepareSimplifiedPdf(q, sequentialConfirmation(q)).status, 'unavailable');
});

test('Phase 328 exact source scope for multiple disjoint insurance records', () => {
    const c = missingEarningsAuditCases().find((c) => c.label === 'geometry/gap'),
        r = get(c.l),
        s = scope(r, 1994, missingEarningsRule);
    assert.equal(s.sources.length, 2);
    assert.equal(proposalFor(r, 1994)?.recognisedDays, 292);
    for (const ref of s.sources)
        assert.equal(year(prepareSimplifiedPdf(r, accepted(r, { ...s, sources: [ref] })), 1994).status, 'unavailable');
    assert.equal(prepareSimplifiedPdf(r, accepted(r, s)).status, 'prepared');
    assert.equal(year(prepareSimplifiedPdf(r, accepted(r, s)), 1994).recognisedDays, 292);
});
test('Phase 328 one insurance interval across three years requires three distinct approvals', () => {
    const c = missingEarningsAuditCases().find((c) => c.label === 'geometry/three-years'),
        r = get(c.l),
        scopes = c.selected.map((y) => scope(r, y, missingEarningsRule));
    for (const s of scopes) {
        assert.deepEqual(s.sources, scopes[0].sources);
        assert.equal(s.sources.length, 1);
    }
    for (const omitted of scopes) {
        const p = prepareSimplifiedPdf(r, accepted(r, ...scopes.filter((s) => s !== omitted)));
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, omitted.year).status, 'unavailable');
    }
    const p = prepareSimplifiedPdf(r, accepted(r, ...scopes));
    assert.equal(p.status, 'prepared');
    assert.deepEqual(
        c.selected.map((y) => year(p, y).recognisedDays),
        [1, 365, 1],
    );
    assert.equal(p.input.serviceDays, 7672);
    const e = estimatePdfComparison(r, accepted(r, ...scopes));
    assert.equal(e.result.simplified.final, 284845);
    assert.equal(e.result.simplified.days, 7305);
});
test('Phase 328 unrelated reconciliation does not authorize an overlapping missing year', () => {
    const c = missingEarningsAuditCases().find((c) => c.label === 'geometry/reconciled-own-overlap'),
        r = get(c.l);
    assert.equal(r.concurrentService.uniqueDays, r.recognisedDays);
    assert.deepEqual(r.concurrentService.overlapYears, [1994]);
    assert.equal(proposalFor(r, 1994)?.recognisedDays, undefined);
    assert.equal(prepareSimplifiedPdf(r, [1994]).status, 'unavailable');
    const other = missingEarningsAuditCases().find((c) => c.label === 'other-year-concurrent'),
        q = get(other.l),
        p = prepareSimplifiedPdf(q, missingEarningsConfirmation(q, [1994]));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2019).status, 'concurrent-baseline');
    assert.equal(year(p, 1994).recognisedDays, 261);
});

test('Phase 329 missing-earnings UI accepts each year only after explicit consent', async () => {
    const r = get(missingWageHistory()),
        before = structuredClone(r),
        view = await renderPreview(r);
    const action = (v, y) =>
        previewFind(v, (n) => n.tag === 'button' && n.textContent.startsWith(`${y}: igazolhatatlan kereset`));
    const priorDocument = globalThis.document,
        priorWindow = globalThis.window;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    let allow = false,
        calls = 0;
    globalThis.window = {
        confirm: (text) => {
            calls++;
            assert.match(text, /nem igazolt nulla kereset/);
            return allow;
        },
    };
    try {
        action(view, 1994).click();
        assert.equal(view.replacement, undefined);
        allow = true;
        action(view, 1994).click();
        const one = view.replacement;
        assert.ok(one);
        assert.match(previewText(one), /Feltételes számítás: 1994/);
        assert.ok(!action(one, 1994));
        assert.ok(!one.children.some((n) => n.className === 'pdf-estimate-comparison'));
        action(one, 1995).click();
        const both = one.replacement;
        assert.ok(both);
        assert.match(previewText(both), /Feltételes számítás: 1994, 1995/);
        assert.ok(both.children.some((n) => n.className === 'pdf-estimate-comparison'));
        assert.equal(calls, 3);
        both.children.find((n) => n.tag === 'button' && n.textContent.includes('Vissza')).click();
        assert.ok(action(both.replacement, 1994));
        assert.ok(action(both.replacement, 1995));
    } finally {
        if (priorDocument === undefined) delete globalThis.document;
        else globalThis.document = priorDocument;
        if (priorWindow === undefined) delete globalThis.window;
        else globalThis.window = priorWindow;
    }
    assert.deepEqual(r, before);
});

test('Phase 329 malformed missing-earnings evidence never produces an offer or a hypothetical preparation', async () => {
    for (const c of cases.filter((c) => frozen[c.label].defects.length)) {
        const r = get(c.l),
            view = await renderPreview(r);
        assert.ok(
            !previewFind(view, (n) => n.tag === 'button' && n.textContent.includes('igazolhatatlan kereset')),
            c.label,
        );
        assert.ok(!view.children.some((n) => n.className === 'pdf-scenario-offer'), c.label);
    }
});
