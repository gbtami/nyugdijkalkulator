import test from 'node:test';
import assert from 'node:assert/strict';
import {
    benefitOnlyHistory,
    benefitInsurance,
    oldBenefit,
    wage,
    insurance,
    get,
    year,
    days,
    PreviewElement,
    previewFind,
    previewText,
} from './pdf-estimate-fixtures.mjs';
import {
    historicalUnemploymentContinuationEvidence,
    historicalBenefitResidualChecks,
} from '../dist/pdf/historical-benefit-probe.js';
import {
    historicalJenyiBenefitExclusionDraft,
    historicalJenyiContinuationExclusionDraft,
} from '../dist/pdf/historical-benefit-exclusion.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { confirmPreparationAssumption, missingPreparationAssumptions } from '../dist/pdf/preparation-contracts.js';
import {
    estimatePdfComparison,
    estimateSimplifiedPdf,
    prepareSimplifiedPdf,
    estimateSupplementedPdf,
} from '../dist/pdf/simplified-estimate.js';
import { coverageAudit, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';
import { renderBaseline } from '../dist/pdf/review-ui.js';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import { calculatePension } from '../dist/pension.js';

// Independently invented dates and amounts, not copied from a real history.
function layout(y = 1995, followingEnd = `${y + 1}-04-30`) {
    const w = wage(y, { serial: 201, category: 'mixed-insured', end: `${y}-02-28`, regular: 34000, bonus: 2000 });
    const absent = oldBenefit(y, 'unemploymentAllowance', { serial: 202, start: `${y}-03-01`, end: `${y}-03-31` });
    const w2 = wage(y, {
        serial: 203,
        category: 'employee',
        start: `${y}-04-01`,
        end: `${y}-08-31`,
        regular: 88000,
        bonus: 7000,
    });
    const b = oldBenefit(y, 'historicalUnemploymentBenefit', {
        serial: 204,
        start: `${y}-09-01`,
        contributionBase: 49000,
        paidPensionContribution: 2940,
    });
    const b2 = oldBenefit(y + 1, 'unemploymentAllowanceOrEarningsReplacement', {
        serial: 205,
        end: followingEnd,
        contributionBase: 58000,
        paidPensionContribution: 3480,
    });
    const nextDay = new Date(Date.parse(followingEnd) + 86400000).toISOString().slice(0, 10);
    const w3 = wage(y + 1, { serial: 206, start: nextDay, regular: 140000 });
    return benefitOnlyHistory(
        [
            insurance(w),
            benefitInsurance(absent),
            insurance(w2),
            benefitInsurance(b, { end: followingEnd, recognisedDays: days(b.start, followingEnd) }),
            insurance(w3),
        ],
        [w, w2, b, b2, w3],
    );
}
const examine = (l, y = 1995) => {
    const r = get(l);
    return historicalBenefitResidualChecks(r, y)?.continuationChecks?.[0];
};
const draft = (l, y = 1995) => {
    const r = get(l);
    return historicalJenyiContinuationExclusionDraft(r, year(r, y));
};
const positive = {
    status: 'corroborated-continuation',
    fullIntervalExceedsSixMonths: true,
    crossesIntoFollowingYear: true,
    sameInsuranceRecord: true,
    currentFinancialCoverage: true,
    followingExplicitCoverage: true,
};
for (const y of [1994, 1995, 1996])
    test(`shared cross-year benefit source supports a scoped continuity research alternative ${y}`, () => {
        const r = get(layout(y)),
            entry = year(r, y),
            before = structuredClone(r);
        const evidence = historicalUnemploymentContinuationEvidence(r, y);
        assert.equal(evidence.length, 1);
        assert.deepEqual(historicalBenefitResidualChecks(r, y).continuationChecks, [positive]);
        const d = historicalJenyiContinuationExclusionDraft(r, entry);
        assert.ok(d, JSON.stringify(entry.issues));
        assert.equal(d.row.regular, 122000);
        assert.equal(d.row.bonus, 9000);
        assert.equal(d.row.days, 212);
        assert.equal(d.recognisedDays, 365); // deliberate February 29 gap in leap-year test
        assert.equal(d.trace.gross, 49000);
        assert.equal(d.trace.days, 153);
        assert.equal(d.trace.kind, 'historicalUnemploymentBenefit');
        assert.equal(d.trace.reportedBaseIncomplete, true);
        assert.equal(d.monetary.cells.length, 21);
        assert.deepEqual(
            d.scopes.map((s) => s.year),
            [y, y + 1],
        );
        assert.equal(d.scopes[0].sources.length, 7);
        assert.equal(d.scopes[1].sources.length, 2);
        assert.deepEqual(d.scopes[1].sources, [
            { table: 'insurance', page: 1, serial: 204 },
            { table: 'earnings', page: 2, serial: 205 },
        ]);
        const confirmations = d.scopes.map((s) => confirmPreparationAssumption(r, s));
        assert.equal(missingPreparationAssumptions(r, d.scopes, { confirmations }).length, 0);
        for (const c of confirmations)
            assert.equal(missingPreparationAssumptions(r, d.scopes, { confirmations: [c] }).length, 1);
        assert.equal(historicalJenyiBenefitExclusionDraft(r, entry), undefined);
        const proposal = annualProposalInventory(r, entry).get('historicalUnemployment');
        assert.deepEqual(proposal.payload, d);
        const next = annualProposalInventory(r, year(r, y + 1)).get('historicalUnemployment');
        assert.ok(next);
        const nextConfirmations = next.scopes.map((s) => confirmPreparationAssumption(r, s));
        assert.equal(estimatePdfComparison(r).status, 'unavailable');
        // The continuity scope is not acceptance of next year's own exclusion.
        const onlyCurrent = prepareSimplifiedPdf(r, { confirmations });
        assert.equal(onlyCurrent.status, 'unavailable');
        assert.equal(onlyCurrent.years.find((x) => x.year === y).status, 'historical-unemployment-scenario');
        assert.equal(onlyCurrent.years.find((x) => x.year === y + 1).status, 'unavailable');
        for (const partial of [
            [],
            [confirmations[0]],
            [confirmations[1]],
            confirmations.map((c) => ({ ...c })),
            d.scopes,
        ]) {
            const p = prepareSimplifiedPdf(r, { confirmations: [...partial, ...nextConfirmations] });
            assert.equal(p.status, 'unavailable');
            assert.equal(p.years.find((x) => x.year === y).status, 'unavailable');
        }
        const foreign = get(layout(y));
        const foreignConfirmations = d.scopes.map((s) => confirmPreparationAssumption(foreign, s));
        assert.equal(
            estimatePdfComparison(r, { confirmations: [...foreignConfirmations, ...nextConfirmations] }).status,
            'unavailable',
        );
        const a = { confirmations: [...confirmations, ...nextConfirmations] };
        const p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        const selected = p.years.find((x) => x.year === y);
        assert.equal(selected.continuationHypothesis, true);
        assert.deepEqual(selected.jenyiResearch, d.jenyiResearch);
        assert.deepEqual(selected.row, d.row);
        assert.equal(p.input.serviceDays, 7305 + 365 + days(`${y + 1}-01-01`, `${y + 1}-12-31`));
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.deepEqual(result.result.detailed.deferredBenefitYears, [y, y + 1]);
        assert.deepEqual(result.result.simplified, calculatePension(p.input));
        assert.equal(result.result.simplified.days, 7305 + 212 + 245);
        assert.deepEqual(result.qualifications.benefitContinuityYears, [y]);
        assert.deepEqual(result.qualifications.incompleteBenefitYears, [y]);
        assert.deepEqual(result.qualifications.missingEarningsYears, []);
        for (const mode of ['simplified', 'detailed'])
            assert.deepEqual(result.qualifications[mode], [
                'conditional-assumptions',
                'unverified-benefit-continuity',
                'incomplete-benefit-evidence',
                'deferred-favourable-calculation',
            ]);
        assert.deepEqual(estimateSimplifiedPdf(r, a).result.simplified, result.result.simplified);
        const { residualYears, ...summary } = residualBlockerAudit(r);
        assert.deepEqual(summary, coverageAudit(r));
        assert.equal(summary.newlyPreparedYearCount, 2);
        assert.equal(summary.allExistingScenarios.status, 'calculated');
        assert.equal(summary.allExistingScenarios.unverifiedBenefitContinuityCount, 1);
        assert.equal(summary.allExistingScenarios.incompleteBenefitEvidenceCount, 1);
        assert.equal(summary.automatic.unverifiedBenefitContinuityCount, undefined);
        assert.doesNotMatch(JSON.stringify(summary), /49000|58000|"(?:page|serial|scopes|payload|monetary)":/);
        assert.deepEqual(residualYears, []);
        assert.throws(() => privateMakFill(r, a), /Historical unemployment exclusion not independently verified/);
        assert.throws(() => privateModeComparison(r, a), /Unmatched confirmation/);
        assert.equal(estimatePdfComparison(r).status, 'unavailable');
        assert.doesNotMatch(JSON.stringify(positive), /\d|"(?:page|serial|rows|owner|sources)"/);
        assert.deepEqual(r, before);
    });
test('duration threshold is a conservative screen, not proof of eligibility', () => {
    const short = layout(1995, '1996-03-02');
    assert.equal(days('1995-09-01', '1996-03-02'), 184);
    assert.deepEqual(examine(short), { ...positive, fullIntervalExceedsSixMonths: false });
    assert.equal(draft(short), undefined);
    const long = layout(1995, '1996-03-03');
    assert.equal(days('1995-09-01', '1996-03-03'), 185);
    assert.deepEqual(examine(long), positive);
    assert.ok(draft(long));
});
for (const [name, mutate, status] of [
    [
        'broad subsequent payment',
        (l) => (l.earnings[3].benefitKind = 'historicalUnemploymentBenefit'),
        'following-payment-unresolved',
    ],
    ['unidentified subsequent payment', (l) => delete l.earnings[3].benefitKind, 'following-payment-unresolved'],
    ['conflicting subsequent payment', (l) => (l.earnings[3].benefitKind = 'gyes'), 'following-payment-unresolved'],
    ['absent subsequent payment', (l) => l.earnings.splice(3, 1), 'following-payment-unresolved'],
    ['partial subsequent coverage', (l) => (l.earnings[3].start = '1996-01-02'), 'following-payment-unresolved'],
    ['zero subsequent benefit base', (l) => (l.earnings[3].contributionBase = 0), 'following-payment-unresolved'],
    ['regular money in subsequent benefit', (l) => (l.earnings[3].regular = 123), 'following-payment-unresolved'],
    ['partial current coverage', (l) => (l.earnings[2].start = '1995-09-02'), 'current-payment-unresolved'],
    ['missing current benefit base', (l) => (l.earnings[2].contributionBase = null), 'current-payment-unresolved'],
    ['overlapping next-year wage', (l) => (l.earnings[4].start = '1996-04-29'), 'following-owner-unresolved'],
    ['invalid next-year source reference', (l) => (l.earnings[3].page = 0), 'following-owner-unresolved'],
    [
        'invalid next-year monetary cell',
        (l) => (l.earnings[3].paidPensionContribution = -1),
        'following-owner-unresolved',
    ],
    [
        'next-year wage with wrong insurance owner',
        (l) => (l.earnings[4].category = 'conditional-benefit'),
        'following-owner-unresolved',
    ],
])
    test(`continuity evidence does not authorize ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(examine(l)?.status, status);
        assert.equal(draft(l), undefined);
        const r = get(l);
        assert.equal(annualProposalInventory(r, year(r, 1995)).get('historicalUnemployment'), undefined);
    });
test('adjacent periods with separate insurance records do not corroborate continuation', () => {
    const l = layout(),
        i = l.insurance[3];
    i.end = '1995-12-31';
    i.recognisedDays = days(i.start, i.end);
    l.insurance.push(benefitInsurance(l.earnings[3], { benefitKind: 'historicalUnemploymentBenefit' }));
    assert.equal(examine(l).status, 'not-cross-year');
    assert.equal(draft(l), undefined);
});
test('no continuity draft for an already explicit payment', () => {
    const l = layout();
    l.earnings[2].benefitKind = 'unemploymentAllowance';
    assert.equal(examine(l), undefined);
    assert.equal(draft(l), undefined);
    const r = get(l);
    assert.ok(historicalJenyiBenefitExclusionDraft(r, year(r, 1995)));
});
test('structural failure suppresses the entire diagnostic and draft', () => {
    const l = layout();
    l.issues.push({ page: 1, code: 'unanchored-cell' });
    assert.equal(examine(l), undefined);
    assert.equal(draft(l), undefined);
});
test('independently valid continuation does not bypass a JENYI wage ceiling', () => {
    const l = layout();
    l.earnings[0].regular = 1e6;
    assert.deepEqual(examine(l), positive);
    assert.equal(draft(l), undefined);
    assert.equal(
        residualBlockerAudit(get(l)).residualYears.find((x) => x.year === 1995).historicalBenefitChecks
            .continuationDraftAvailable,
        false,
    );
});

test('continuity disclosure, individual confirmation, separate next-year acceptance and reset', () => {
    const r = get(layout(1996)),
        previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        const view = renderBaseline(r);
        assert.match(previewText(view), /ez nem bizonyítja a korábbi ellátás jogcímét/);
        assert.match(previewText(view), /az ellátási összeg ismeretlen, nem nulla/);
        const earlier = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '1996: JENYI és éven átnyúló ellátás – kutatási számítás',
        );
        assert.ok(earlier);
        earlier.click();
        const intermediate = view.replacement;
        assert.ok(intermediate);
        assert.equal(
            previewFind(intermediate, (n) => n.className === 'amount'),
            undefined,
        );
        const later = previewFind(
            intermediate,
            (n) =>
                n.tag === 'button' && n.textContent === '1997: munkabér és munkanélküli ellátás – feltételes számítás',
        );
        assert.ok(later);
        later.click();
        const result = intermediate.replacement;
        assert.ok(result);
        assert.ok(previewFind(result, (n) => n.className === 'amount'));
        assert.match(previewText(result), /Nem igazolt ellátási folytonosság \(1996\)/);
        assert.match(previewText(result), /Hiányos ellátási adatok \(1996\)/);
        assert.match(previewText(result), /Kutatási számítás, nem teljes nyugdíjbecslés/);
        const reset = previewFind(
            result,
            (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
        );
        assert.ok(reset);
        reset.click();
        assert.equal(
            previewFind(result.replacement, (n) => n.className === 'amount'),
            undefined,
        );
        const grouped = renderBaseline(r),
            b = previewFind(grouped, (n) => n.className === 'primary pdf-scenario-primary');
        assert.ok(b);
        b.click();
        assert.ok(previewFind(grouped.replacement, (n) => n.className === 'amount'));
        assert.match(previewText(grouped.replacement), /Hiányos ellátási adatok \(1996\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('complete payment evidence still cannot verify the historical benefit subtype', () => {
    const l = layout(1996);
    l.earnings.push(
        oldBenefit(1996, 'unemploymentAllowance', {
            serial: 207,
            start: '1996-03-01',
            end: '1996-03-31',
            contributionBase: 12000,
        }),
    );
    const r = get(l),
        proposals = [1996, 1997].map((y) => annualProposalInventory(r, year(r, y)).get('historicalUnemployment'));
    const a = { confirmations: proposals.flatMap((p) => p.scopes.map((s) => confirmPreparationAssumption(r, s))) };
    const e = estimatePdfComparison(r, a);
    assert.equal(e.status, 'calculated');
    assert.equal(e.qualifications.incompleteBenefitYears, undefined);
    assert.deepEqual(e.qualifications.benefitContinuityYears, [1996]);
    assert.ok(e.qualifications.simplified.includes('unverified-benefit-continuity'));
    assert.ok(e.qualifications.detailed.includes('deferred-favourable-calculation'));
    assert.ok(!e.qualifications.simplified.includes('supported-estimate'));
    assert.ok(e.result.detailed.benefitUpperBound.unresolved.years.includes(1996));
});

test('two JENYI wage records and later supplementation retain incomplete-benefit qualifications', () => {
    const l = layout(1996);
    l.earnings[1].category = 'mixed-insured';
    const r = get(l),
        proposals = [1996, 1997].map((y) => annualProposalInventory(r, year(r, y)).get('historicalUnemployment'));
    const a = { confirmations: proposals.flatMap((p) => p.scopes.map((s) => confirmPreparationAssumption(r, s))) };
    const e = estimatePdfComparison(r, a);
    assert.equal(e.status, 'calculated');
    const s = estimateSupplementedPdf(r, [{ from: '2026-02', to: '2026-04', monthlyGross: 420000, dailyHours: 8 }], a);
    assert.deepEqual(s.qualifications, {
        ...e.qualifications,
        history: 'reported-history-with-supplement',
        uncoveredAfterStatementDays: 245,
    });
    assert.deepEqual(estimatePdfComparison(r, a), e);
});
