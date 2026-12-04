import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison, prepareDetailedPlan } from '../dist/pdf/simplified-estimate.js';
import { netEarnings } from '../dist/net-earnings.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import {
    PreviewElement,
    acceptMixed2011,
    accepted,
    cappedEkhoCareer,
    career,
    concurrentMandateCareer,
    distinctWageCareer,
    ekhoCareer,
    ekhoLeaveCareer,
    get,
    historicalLeaveCareer,
    historicalLeaveConfirmation,
    insurance,
    jenyiSickness1993Career,
    jenyiSicknessConfirmation,
    mixed2010Career,
    mixed2010UnexplainedCareer,
    mixedEkho2011Career,
    normal,
    overlapWageCareer,
    overlappingEkhoCareer,
    partialLeaveCareer,
    partialMandateCareer,
    previewFind,
    previewText,
    renderPreview,
    unidentifiedAbsenceCareer,
    wage,
    wageConfirmation,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';
import {
    assertRetiredEkhoAcceptance,
    assertRetiredMandateAcceptance,
    ekhoAcceptance,
    frozenEkhoObservation,
    mandateAcceptance,
} from './pdf-estimate-retirement-fixtures.mjs';

test('EKHO stays blocked by default; opt-in preserves service and counts only wage days, with one notional tax', () => {
    const r = get(ekhoCareer()),
        p = prepareSimplifiedPdf(r, ekhoAcceptance(r, 2021));
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((y) => y.year === 2021).ekhoScenarioAvailable, true);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    const e = year(p, 2021);
    assert.equal(e.status, 'ekho-scenario');
    assert.equal(e.row.regular, 4210000);
    assert.equal(e.row.days, 365);
    assert.equal(e.trace.afterContributions, 576450);
    assert.ok(p.assumptions.includes('confirmed-composed-ekho-scenario'));
    const n = netEarnings(e.row);
    assert.equal(n.eligibleGross, 4210000);
    assert.equal(n.regularAfterContributions, 3510450);
    assert.equal(n.tax, 526568);
    assert.equal(n.net, 2983882);
    assert.equal(n.assumedEkhoContribution.contributions, 33550);
    const result = estimatePdfComparison(r, ekhoAcceptance(r, 2021));
    assert.equal(result.status, 'calculated');
    assert.equal(result.result.detailed.status, 'conditional-calculated');
    assert.equal(result.result.detailed.calculation.annual.find((a) => a.year === 2021).net, n.net);
    assert.throws(() => privateMakFill(r, ekhoAcceptance(r, 2021)), /EKHO scenario not representable/);
});

test('EKHO accepts both reporting patterns and a bounded rounding deviation, across the supported years', () => {
    for (let y = 2015; y <= 2021; y++) {
        const l = ekhoCareer(y),
            e = l.earnings.at(-1);
        e.paidPensionContribution = y % 2 ? 150000 : 39002;
        const r = get(l),
            p = prepareSimplifiedPdf(r, ekhoAcceptance(r, y));
        assert.equal(p.status, 'prepared', String(y));
        const a = netEarnings(year(p, y).row);
        assert.equal(a.assumedEkhoContribution.afterContributions, 576450);
        assert.equal(a.tax, y === 2015 ? 561672 : 526568);
    }
});

test('split wage periods, bonus and overlapping distinct EKHO payments are included without duplicate days', () => {
    const l = ekhoCareer(2020),
        w = l.earnings.find((r) => r.start === '2020-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    w.end = '2020-06-30';
    w.regular = 1800000;
    w.bonus = 100000;
    i.end = w.end;
    i.recognisedDays = 182;
    const w2 = { ...w, serial: 91, start: '2020-07-01', end: '2020-12-31', bonus: 200000 };
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    l.earnings.push({
        ...l.earnings.find((r) => r.category === 'ekho'),
        serial: 92,
        start: '2020-04-01',
        end: '2020-11-30',
        contributionBase: 200000,
        paidPensionContribution: 30000,
    });
    const r = get(l),
        p = prepareSimplifiedPdf(r, ekhoAcceptance(r, 2020));
    assert.equal(p.status, 'prepared');
    const e = year(p, 2020);
    assert.equal(e.row.days, 366);
    assert.equal(e.row.bonus, 300000);
    assert.equal(e.trace.originalBase, 1200000);
    assert.equal(e.trace.gross, 732000);
    assert.equal(e.trace.records, 2);
    assert.ok(p.assumptions.includes('confirmed-ekho-ordinary-floor'));
});

test('EKHO fails closed on unknown ratio, unsupported year, missing contribution, mixed field, duplicate, and other regime', () => {
    for (const mutate of [
        (l) => (l.earnings.at(-1).paidPensionContribution = 95000),
        (l) => (l.earnings.at(-1).paidPensionContribution = 39004),
        (l) => (l.earnings.at(-1).paidPensionContribution = null),
        (l) => (l.earnings.at(-1).regular = 1),
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 91 }),
        (l) => (l.earnings.at(-1).kataEvidence = true),
        (l) => (l.earnings.at(-1).end = '2022-01-01'),
        (l) => l.insurance.find((r) => r.start === '2021-01-01').recognisedDays--,
    ]) {
        const l = ekhoCareer();
        mutate(l);
        const p = prepareSimplifiedPdf(get(l), [2021]);
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, 2021).status, 'unavailable');
    }
    for (const y of [2014, 2022])
        assert.equal(year(prepareSimplifiedPdf(get(ekhoCareer(y)), [y]), y).status, 'unavailable');
    const l = ekhoCareer();
    const w = l.earnings.find((r) => r.start === '2021-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    w.end = '2021-06-30';
    i.end = w.end;
    i.recognisedDays = 181;
    l.serviceStatements[0].years--;
    l.serviceStatements[0].days += 181;
    assert.equal(year(prepareSimplifiedPdf(get(l), [2021]), 2021).status, 'unavailable');
});

test('EKHO engine refuses invalid or conflicting assumptions', () => {
    const row = { year: 2021, regular: 4210000, days: 365, bonus: 0, exempt: 0, assumedEkhoBase: 1000000 };
    for (const change of [
        { year: 2012 },
        { year: 2027 },
        { assumedEkhoBase: 0 },
        { assumedEkhoBase: 10000000 },
        { assumedEkhoBase: 1.5 },
        { capAlreadyApplied: true },
        { assumedMandateBase: 10000 },
        { minimumWageSupplement: { gross: 1000, days: 1 }, days: 364 },
    ])
        assert.throws(() => netEarnings({ ...row, ...change }), RangeError);
});

test('EKHO batch action is available even while an unrelated year remains unresolved', async () => {
    const l = ekhoCareer();
    l.earnings.find((r) => r.start === '2010-01-01').category = 'other';
    const r = get(l),
        view = await renderPreview(r);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2021: EKHO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /Feltételes számítás: 2021/);
        assert.match(previewText(view.replacement), /Nem előkészíthető évek: 2010/);
        assert.match(previewText(view.replacement), /EKHO \(feltételes\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('overlapping ordinary wages remain blocked by default; opt-in sums distinct rows and counts unique days', () => {
    for (const y of [2002, 2003]) {
        const r = get(overlapWageCareer(y)),
            original = structuredClone(r);
        assert.deepEqual(year(r, y).issues, ['overlapping-earnings']);
        assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).overlappingWageScenarioAvailable, true);
        const a = wageConfirmation(r, y),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        const e = year(p, y);
        assert.equal(e.status, 'overlapping-wage-scenario');
        assert.equal(e.row.regular, 2300000);
        assert.equal(e.row.days, 365);
        assert.equal(e.trace.overlapDays, y === 2002 ? 245 : 181);
        assert.equal(e.trace.records, 3);
        assert.equal(p.input.serviceDays, 7670);
        assert.equal(p.input.amountServiceDays, 7670);
        assert.ok(p.assumptions.includes('confirmed-overlapping-wage-scenario'));
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.equal(result.result.simplified.annual.find((a) => a.year === y).net, netEarnings(e.row).net);
        assert.throws(() => privateMakFill(r, a), /Overlapping wage scenario/);
        assert.deepEqual(r, original);
    }
});

test('overlapping wage scenario refuses duplicate amounts, missing contribution, special fields and uncovered intervals', () => {
    for (const modify of [
        (l) => {
            Object.assign(l.earnings.at(-1), {
                start: l.earnings.at(-3).start,
                end: l.earnings.at(-3).end,
                regular: l.earnings.at(-3).regular,
            });
        },
        (l) => (l.earnings.at(-1).paidPensionContribution = null),
        (l) => (l.earnings.at(-1).bonus = -1),
        (l) => (l.earnings.at(-1).ekhoEvidence = true),
        (l) => (l.earnings.at(-1).unpaidDays = 1),
        (l) => l.insurance.at(-1).recognisedDays--,
        (l) => (l.earnings.at(-2).start = '2002-07-02'),
        (l) => (l.earnings.at(-1).regular = 4000000),
    ]) {
        const l = overlapWageCareer();
        modify(l);
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2002)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2002]), 2002).status, 'unavailable');
    }
});

test('overlapping wages cannot exceed combined historical cap even if each separate row is below its own cap', () => {
    const l = overlapWageCareer();
    l.earnings.at(-3).regular = 2500000;
    l.earnings.at(-2).regular = 2500000;
    l.earnings.at(-1).regular = 3000000;
    const r = get(l);
    assert.equal(blockedYearProbe(r).years.find((e) => e.year === 2002).overlappingWageScenarioAvailable, false);
    assert.equal(year(prepareSimplifiedPdf(r, [2002]), 2002).status, 'unavailable');
});

test('composed overlap is available beyond legacy years and can be activated alongside EKHO', async () => {
    const other = get(distinctWageCareer(2006));
    assert.ok(composedOverlappingWagePreparation(other, year(other, 2006)));
    assert.equal(year(prepareSimplifiedPdf(other, [2006]), 2006).status, 'unavailable');
    const l = overlapWageCareer();
    const ekho = ekhoCareer();
    l.earnings.find((r) => r.start === '2021-01-01').paidPensionContribution = 360000;
    l.earnings.push(ekho.earnings.at(-1));
    const r = get(l),
        view = await renderPreview(r);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2002: átfedő munkabérek – külön kifizetések',
    );
    assert.ok(action);
    assert.ok(
        !previewFind(view, (n) => n.tag === 'button' && n.textContent === 'Átfedő munkabérek feltételes számítása'),
    );
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        const next = view.replacement;
        assert.match(previewText(next), /Feltételes számítás: 2002/);
        assert.match(previewText(next), /Nem előkészíthető évek: 2021/);
        previewFind(next, (n) => n.tag === 'button' && n.textContent === '2021: EKHO feltételes számítása').click();
        assert.match(previewText(next.replacement), /Feltételes számítás: 2002, 2021/);
        assert.match(previewText(next.replacement), /Átfedő munkabér \(feltételes\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('conditional concurrent mandates preserve annual days, use both reported bases and separate standard rates', () => {
    for (const y of [1997, 1998, 2006]) {
        const r = get(concurrentMandateCareer(y)),
            original = structuredClone(r);
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).concurrentMandateScenarioAvailable, true);
        const p = prepareSimplifiedPdf(r, mandateAcceptance(r, y));
        assert.equal(p.status, 'prepared');
        assertRetiredMandateAcceptance(r, y);
        const e = year(p, y);
        assert.equal(e.status, 'composed-mandate-scenario');
        assert.equal(e.row.regular, 750000);
        assert.equal(e.row.days, 365);
        assert.equal(e.trace.mandateBase, 150000);
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.ok(p.assumptions.includes('confirmed-composed-mandate-scenario'));
        const plan = prepareDetailedPlan(p.years, true, true).find((e) => e.year === y);
        assert.equal(plan.status, 'estimated');
        assert.equal(plan.row.assumedMandateBase, 150000);
        const n = netEarnings(plan.row);
        assert.equal(n.net > 0, true);
        assert.equal(n.assumedMandateContribution.rate, y === 2006 ? 13.1 : 10);
        assert.equal(n.assumedMandateContribution.afterContributions, y === 2006 ? 130350 : 135000);
        const result = estimatePdfComparison(r, mandateAcceptance(r, y));
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.throws(() => privateMakFill(r, mandateAcceptance(r, y)), /Concurrent mandate scenario/);
        assert.deepEqual(r, original);
    }
});

test('conditional mandates reject ambiguous duplicate, unsupported fields, incomplete insurance and excessive shared cap', () => {
    for (const modify of [
        (l) =>
            Object.assign(l.earnings.at(-1), {
                start: l.earnings.at(-2).start,
                end: l.earnings.at(-2).end,
                contributionBase: l.earnings.at(-2).contributionBase,
            }),
        (l) => (l.earnings.at(-1).paidPensionContribution = null),
        (l) => (l.earnings.at(-1).regular = 1),
        (l) => (l.earnings.at(-1).category = 'other-work'),
        (l) => (l.earnings.at(-1).ekhoEvidence = true),
        (l) => (l.earnings.at(-1).unpaidDays = 1),
        (l) => l.insurance.at(-1).recognisedDays--,
        (l) => (l.earnings.find((r) => r.start === '1998-01-01').regular = 1415851),
        (l) => (l.earnings.at(-1).start = '1997-12-01'),
    ]) {
        const l = concurrentMandateCareer();
        modify(l);
        assert.equal(year(prepareSimplifiedPdf(get(l), [1998]), 1998).status, 'unavailable');
    }
    assert.equal(year(prepareSimplifiedPdf(get(concurrentMandateCareer(1999)), [1999]), 1999).status, 'unavailable');
});

test('conditional mandate batch action remains available alongside other unresolved years', async () => {
    const l = concurrentMandateCareer();
    l.earnings.find((r) => r.start === '2010-01-01').category = 'other';
    const view = await renderPreview(get(l)),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '1998: megbízás feltételes számítása',
        );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Feltételes számítás: 1998/);
        assert.match(previewText(view.replacement), /Nem előkészíthető évek: 2010/);
        assert.match(previewText(view.replacement), /Megbízás \(feltételes\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2009 conditional unpaid leave preserves gross and recognised service, excluding leave from divisor and ceiling', () => {
    const r = get(historicalLeaveCareer()),
        original = structuredClone(r);
    assert.equal(year(prepareSimplifiedPdf(r), 2009).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((y) => y.year === 2009).historicalUnpaidLeaveScenarioAvailable, true);
    const p = prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2009));
    assert.equal(p.status, 'prepared');
    const e = year(p, 2009);
    assert.equal(e.status, 'partial-insurance-baseline');
    assert.deepEqual(e.row, {
        year: 2009,
        regular: 3600000,
        bonus: 0,
        exempt: 0,
        days: 355,
        capAlreadyApplied: true,
        capDays: 355,
    });
    assert.equal(e.trace.historicalCeiling, 7242000);
    assert.equal(e.trace.recognisedDays, 355);
    assert.equal(p.input.serviceDays, 7295);
    assert.equal(p.input.amountServiceDays, 7295);
    assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
    const result = estimatePdfComparison(r, historicalLeaveConfirmation(r, 2009));
    assert.equal(result.status, 'calculated');
    assert.equal(result.result.simplified.days, 7295);
    assert.equal(result.result.detailed.status, 'conditional-calculated');
    assert.throws(() => privateMakFill(r, historicalLeaveConfirmation(r, 2009)), /Historical unpaid leave scenario/);
    assert.deepEqual(r, original);
});

test('2009 leave scenario accepts reduced ceiling exactly but rejects above it and low base', () => {
    for (const [gross, accepted] of [
        [7242000, true],
        [7242001, false],
        [100000, false],
    ]) {
        const r = get(historicalLeaveCareer(gross));
        assert.equal(
            blockedYearProbe(r).years.find((y) => y.year === 2009).historicalUnpaidLeaveScenarioAvailable,
            accepted,
        );
        assert.equal(
            year(prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2009)), 2009).status,
            accepted ? 'partial-insurance-baseline' : 'unavailable',
        );
    }
});

test('2009 leave scenario rejects conflicting or incomplete evidence and does not expand adjacent capped years', () => {
    for (const modify of [
        (l) => l.earnings.at(-1).unpaidDays--,
        (l) => (l.earnings.at(-1).regular = 1),
        (l) => Object.assign(l.earnings.at(-1), { unpaidLeave: false, paidSickLeaveEvidence: true }),
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 51 }),
        (l) => (l.earnings.find((w) => w.start === '2009-01-01').paidPensionContribution = null),
        (l) => l.serviceStatements[0].days--,
    ]) {
        const l = historicalLeaveCareer();
        modify(l);
        const r = get(l);
        assert.equal(year(prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2009)), 2009).status, 'unavailable');
    }
    for (const y of [2008, 2010, 2012, 2020])
        assert.equal(year(prepareSimplifiedPdf(get(partialLeaveCareer(y)), [y]), y).status, 'unavailable');
});

test('2009 leave opt-in is available while other years remain blocked', async () => {
    const l = historicalLeaveCareer();
    l.earnings.find((r) => r.start === '2010-01-01').category = 'other';
    const view = await renderPreview(get(l)),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2009: távollét és történeti plafon – feltételes számítás',
        );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Feltételes számítás: 2009/);
        assert.match(previewText(view.replacement), /Nem előkészíthető évek: 2010/);
        assert.match(previewText(view.replacement), /Feltételes történeti plafon/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2014 combined EKHO and overlapping wages require opt-in and share a single annual tax and unique days', () => {
    const r = get(overlappingEkhoCareer()),
        p = prepareSimplifiedPdf(r, ekhoAcceptance(r, 2014));
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((y) => y.year === 2014).ekhoScenarioAvailable, true);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    const e = year(p, 2014);
    assert.equal(e.status, 'ekho-scenario');
    assert.equal(e.trace.salary, 4000000);
    assert.equal(e.trace.originalBase, 1200000);
    assert.equal(e.trace.gross, 732000);
    assert.equal(e.trace.afterContributions, 691740);
    assert.equal(e.row.days, 365);
    assert.equal(e.trace.overlapDays, 183);
    const n = netEarnings(e.row);
    assert.equal(n.regularAfterContributions, 3951740);
    assert.equal(n.tax, 632278);
    assert.equal(n.net, 3319462);
    const comparison = estimatePdfComparison(r, ekhoAcceptance(r, 2014));
    assert.equal(comparison.status, 'calculated');
    assert.equal(comparison.result.detailed.calculation.annual.find((a) => a.year === 2014).net, n.net);
    assert.throws(() => privateMakFill(r, ekhoAcceptance(r, 2014)), /EKHO scenario not representable/);
});

test('2014 combined scenario rejects duplicate wages, uncovered periods, and special or partial insurance', () => {
    for (const mutate of [
        (l) =>
            l.earnings.push({ ...l.earnings.find((r) => r.serial === 92), serial: 94, paidPensionContribution: 39999 }),
        (l) =>
            l.earnings.push({ ...l.earnings.find((r) => r.serial === 93), serial: 94, paidPensionContribution: 7800 }),
        (l) => {
            l.earnings.find((r) => r.serial === 91).start = '2014-07-02';
        },
        (l) => {
            l.earnings.find((r) => r.serial === 92).unpaidDays = 1;
        },
        (l) => {
            l.insurance.find((r) => r.serial === 91).recognisedDays--;
        },
    ]) {
        const l = overlappingEkhoCareer();
        mutate(l);
        assert.equal(year(prepareSimplifiedPdf(get(l), [2014]), 2014).status, 'unavailable');
    }
});

test('2014 combined scenario discloses separate-payment assumption before and after acceptance', async () => {
    const view = await renderPreview(get(overlappingEkhoCareer()));
    assert.match(previewText(view), /Az átfedő munkabérsorokat külön kifizetésnek tekintjük/);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2014: EKHO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /külön kifizetésnek tekintve/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2007 conditional unknown absence reconciles exactly without changing the source or service', () => {
    const r = get(unidentifiedAbsenceCareer()),
        original = structuredClone(r);
    assert.equal(year(prepareSimplifiedPdf(r), 2007).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((y) => y.year === 2007).historicalUnpaidLeaveScenarioAvailable, true);
    const p = prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2007)),
        e = year(p, 2007);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'partial-insurance-baseline');
    assert.deepEqual(e.row, {
        year: 2007,
        regular: 3600000,
        bonus: 0,
        exempt: 0,
        days: 345,
        capAlreadyApplied: true,
        capDays: 345,
    });
    assert.equal(e.trace.historicalCeiling, 6379050);
    assert.equal(e.trace.assumedUnidentifiedAbsenceDays, 5);
    assert.equal(p.input.serviceDays, 7285);
    assert.equal(p.input.amountServiceDays, 7285);
    assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
    const result = estimatePdfComparison(r, historicalLeaveConfirmation(r, 2007));
    assert.equal(result.status, 'calculated');
    assert.equal(result.result.detailed.status, 'conditional-calculated');
    assert.throws(() => privateMakFill(r, historicalLeaveConfirmation(r, 2007)), /Historical unpaid leave scenario/);
    assert.deepEqual(r, original);
});

test('2007 unknown absence remains blocked on mismatch, overlapping, payment or explicit competing flag', () => {
    for (const modify of [
        (l) => l.earnings.at(-2).unpaidDays--,
        (l) => (l.earnings.at(-2).regular = 1),
        (l) => (l.earnings.at(-2).paidPensionContribution = 1),
        (l) => (l.earnings.at(-2).sicknessBenefit = true),
        (l) => (l.earnings.at(-2).category = 'ambiguous'),
        (l) => (l.earnings.at(-2).ekhoEvidence = true),
        (l) => Object.assign(l.earnings.at(-2), { start: '2007-02-01', end: '2007-02-05' }),
        (l) => l.earnings.push({ ...l.earnings.at(-2), serial: 53 }),
        (l) => {
            l.insurance.find((w) => w.start === '2007-01-01').recognisedDays++;
            l.serviceStatements[0].days++;
        },
    ]) {
        const l = unidentifiedAbsenceCareer();
        modify(l);
        const r = get(l);
        assert.equal(year(prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2007)), 2007).status, 'unavailable');
    }
    for (const [gross, accepted] of [
        [6379050, true],
        [6379051, false],
        [100000, false],
    ]) {
        const r = get(unidentifiedAbsenceCareer(gross));
        assert.equal(
            blockedYearProbe(r).years.find((y) => y.year === 2007).historicalUnpaidLeaveScenarioAvailable,
            accepted,
        );
    }
});

test('2007 unknown absence action and trace disclose the assumption', async () => {
    const l = unidentifiedAbsenceCareer();
    l.earnings.find((r) => r.start === '2010-01-01').category = 'other';
    const view = await renderPreview(get(l)),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2007: nem azonosított távollét – feltételes számítás',
        );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Feltételes számítás: 2007/);
        assert.match(previewText(view.replacement), /5 nap nem azonosított távollét/);
        assert.match(previewText(view.replacement), /18\s490 Ft/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2004 conditional mandate and absence use reduced shared cap, unique days and separate rates', () => {
    const r = get(partialMandateCareer()),
        original = structuredClone(r);
    assert.equal(year(prepareSimplifiedPdf(r), 2004).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((y) => y.year === 2004).concurrentMandateScenarioAvailable, true);
    const p = prepareSimplifiedPdf(r, mandateAcceptance(r, 2004)),
        e = year(p, 2004);
    assertRetiredMandateAcceptance(r, 2004);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'composed-mandate-scenario');
    assert.deepEqual(e.row, {
        year: 2004,
        regular: 1300000,
        bonus: 0,
        exempt: 0,
        days: 356,
        capAlreadyApplied: true,
        capDays: 356,
    });
    assert.equal(e.trace.historicalCeiling, 5162000);
    assert.equal(e.trace.assumedUnidentifiedAbsenceDays, 10);
    assert.equal(p.input.serviceDays, r.recognisedDays);
    assert.equal(p.input.amountServiceDays, r.recognisedDays);
    const plan = prepareDetailedPlan(p.years, true, true).find((y) => y.year === 2004);
    assert.equal(plan.status, 'estimated');
    assert.equal(plan.row.assumedMandateBase, 100000);
    const n = netEarnings(plan.row);
    assert.equal(n.assumedMandateContribution.rate, 12.5);
    assert.equal(n.regularAfterContributions, 1125500);
    const comparison = estimatePdfComparison(r, mandateAcceptance(r, 2004));
    assert.equal(comparison.status, 'calculated');
    assert.equal(comparison.result.detailed.status, 'conditional-calculated');
    assert.throws(() => privateMakFill(r, mandateAcceptance(r, 2004)), /Concurrent mandate scenario/);
    assert.deepEqual(r, original);
});

test('2004 conditional combined scenario rejects ambiguity, unpaid overlap, low wage and above-cap income', () => {
    for (const modify of [
        (l) => l.earnings.at(-2).unpaidDays--,
        (l) => (l.earnings.at(-2).paidPensionContribution = 1),
        (l) => (l.earnings.at(-2).sicknessBenefit = true),
        (l) => (l.earnings.at(-2).regular = 1),
        (l) => (l.earnings.at(-1).start = '2004-02-01'),
        (l) => (l.earnings.at(-1).category = 'other-work'),
        (l) => l.earnings.push({ ...l.earnings.at(-2), serial: 73 }),
        (l) => {
            l.insurance.at(-1).recognisedDays++;
            l.serviceStatements[0].days++;
        },
    ]) {
        const l = partialMandateCareer();
        modify(l);
        assert.equal(year(prepareSimplifiedPdf(get(l), [2004]), 2004).status, 'unavailable');
    }
    for (const [gross, accepted] of [
        [5062000, true],
        [5062001, false],
        [100000, false],
    ]) {
        const r = get(partialMandateCareer(gross));
        assert.equal(
            blockedYearProbe(r).years.find((y) => y.year === 2004).concurrentMandateScenarioAvailable,
            accepted,
        );
    }
});

test('2004 mandate action explains unidentified absence before and after acceptance', async () => {
    const l = partialMandateCareer();
    l.earnings.find((r) => r.start === '2010-01-01').category = 'other';
    const view = await renderPreview(get(l)),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2004: megbízás feltételes számítása',
        );
    assert.ok(action);
    assert.match(previewText(view), /nem azonosított.*távollét/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Feltételes számítás: 2004/);
        assert.match(previewText(view.replacement), /10 nap nem azonosított távollét/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2010 conditional combined income keeps bonus, reconciled days and explicit payment-window assumption', () => {
    const r = get(mixed2010Career()),
        copy = structuredClone(r);
    assert.equal(year(prepareSimplifiedPdf(r), 2010).status, 'unavailable');
    const diagnostic = blockedYearProbe(r).years.find((y) => y.year === 2010);
    assert.equal(diagnostic.mandate2010SourceAfterJan10, true);
    assert.equal(diagnostic.concurrentMandateScenarioAvailable, true);
    const p = prepareSimplifiedPdf(r, mandateAcceptance(r, 2010)),
        e = year(p, 2010);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'composed-mandate-scenario');
    assert.deepEqual(e.row, {
        year: 2010,
        regular: 2150000,
        bonus: 100000,
        exempt: 0,
        days: 355,
        capAlreadyApplied: true,
        capDays: 355,
    });
    assert.equal(e.trace.historicalCeiling, 7249100);
    assert.equal(e.trace.wageAbsences.leaveDays, 10);
    assert.equal(e.trace.specialAbsenceEnvelope, true);
    assert.equal(p.input.serviceDays, r.recognisedDays);
    assert.equal(p.input.amountServiceDays, r.recognisedDays);
    const plan = prepareDetailedPlan(p.years, true, true).find((y) => y.year === 2010),
        n = netEarnings(plan.row);
    assert.equal(plan.row.assumedMandatePeriod, '1997-2012-composed-standard');
    assert.equal(n.assumedMandateContribution.rate, 15.5);
    assert.equal(n.regularAfterContributions, 1787500);
    assert.equal(n.bonusAfterContributions, 83000);
    assert.equal(estimatePdfComparison(r, mandateAcceptance(r, 2010)).result.detailed.status, 'conditional-calculated');
    assert.throws(() => privateMakFill(r, mandateAcceptance(r, 2010)), /Concurrent mandate scenario/);
    assert.deepEqual(r, copy);
});

test('2010 conditional mixed path rejects transition crossing, unreconciled leave, unsupported rows, duplicate wages and reduced cap excess', () => {
    for (const modify of [
        (l) => (l.earnings.at(-2).start = '2010-01-10'),
        (l) => l.earnings.at(-3).unpaidDays--,
        (l) => (l.earnings.at(-3).sicknessBenefit = true),
        (l) => (l.earnings.at(-3).paidPensionContribution = 1),
        (l) => (l.earnings.at(-1).start = '2010-04-01'),
        (l) => (l.earnings.at(-2).category = 'other'),
        (l) => (l.earnings.at(-2).regular = 1),
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 83 }),
        (l) => (l.earnings.find((r) => r.start === '2010-01-01').regular = 7000000),
        (l) => (l.earnings.find((r) => r.start === '2010-01-01').regular = 100000),
    ]) {
        const l = mixed2010Career();
        modify(l);
        assert.equal(year(prepareSimplifiedPdf(get(l), [2010]), 2010).status, 'unavailable');
    }
    const l = mixed2010Career();
    l.earnings.at(-2).start = '2010-01-10';
    assert.equal(blockedYearProbe(get(l)).years.find((y) => y.year === 2010).mandate2010SourceAfterJan10, false);
});

test('2010 mixed explicit marker allows wage bonus only in its own partial-day scenario', () => {
    const row = {
        year: 2010,
        regular: 2150000,
        bonus: 100000,
        exempt: 0,
        days: 355,
        capAlreadyApplied: true,
        assumedMandateBase: 200000,
        assumedMandatePeriod: '2010-after-jan10-concurrent-standard',
    };
    assert.equal(netEarnings(row).regularAfterContributions, 1787500);
    for (const invalid of [
        { year: 2011 },
        { days: 365 },
        { assumedMandatePeriod: undefined },
        { assumedMandatePeriod: '2011-2012-concurrent-standard' },
        { capAlreadyApplied: undefined },
        { assumedMandateBase: 2150000 },
        { regular: 7249100 },
        { exempt: 1 },
        { capDays: 365 },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
});

test('2010 action discloses the payment boundary and no earning days during leave', async () => {
    const view = await renderPreview(get(mixed2010Career())),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2010: megbízás feltételes számítása',
        );
    assert.ok(action);
    assert.match(previewText(view), /január 10\. utáni/);
    assert.match(previewText(view), /távolléti napok.*(?:kizárjuk|kimaradnak)/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Feltételes számítás: 2010/);
        assert.match(previewText(view.replacement), /10 nap nem elismert távollét/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 173: diagnose the same conditional guard, never emit monetary or date data.
test('2010 probe reports the first failed preparation check consistently', () => {
    const cases = [
        ['available', () => {}],
        ['review-issues', (l) => l.earnings.at(-3).unpaidDays--],
        ['review-issues', (l) => (l.earnings.at(-3).paidPensionContribution = 1)],
        [
            'recognised-days',
            (l) => {
                l.insurance.find((r) => r.start === '2010-01-01').recognisedDays++;
                l.serviceStatements[0].days++;
            },
        ],
        ['primary-wage-minimum', (l) => (l.earnings.find((r) => r.start === '2010-01-01').regular = 100000)],
        ['review-issues', (l) => (l.earnings.at(-1).start = '2010-04-01'), true],
        ['mandate-window', (l) => (l.earnings.at(-2).start = '2010-01-10')],
        ['mandate-reduced-cap', (l) => (l.earnings.at(-2).contributionBase = 4800000)],
        ['review-issues', (l) => (l.earnings.find((r) => r.start === '2010-01-01').regular = 7000000)],
    ];
    for (const [expected, modify, composedOnly = false] of cases) {
        const l = mixed2010Career();
        modify(l);
        const r = get(l),
            copy = structuredClone(r);
        const d = blockedYearProbe(r).years.find((y) => y.year === 2010);
        assert.equal(
            d.composedMandateCheck,
            expected === 'available' || composedOnly
                ? 'available'
                : expected === 'mandate-reduced-cap'
                  ? 'mandate-contribution-unresolved'
                  : 'unresolved',
            expected,
        );
        assert.equal(d.concurrentMandateScenarioAvailable, expected === 'available' || composedOnly);
        if (composedOnly) {
            const c = composedMandatePreparation(r, year(r, 2010));
            assert.ok(c);
            assert.equal(c.trace.wageAbsences.spanningPayments, 1);
            assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
        }
        assert.equal(
            year(prepareSimplifiedPdf(r, mandateAcceptance(r, 2010)), 2010).status,
            expected === 'available' || composedOnly ? 'composed-mandate-scenario' : 'unavailable',
        );
        assert.deepEqual(r, copy);
        assert.doesNotMatch(JSON.stringify(d), /2010-\d\d-\d\d|4800000|7000000|1800000/);
    }
});

test('2010 conditional unexplained deficit preserves recognised service and does not subtract leave twice', () => {
    const r = get(mixed2010UnexplainedCareer()),
        copy = structuredClone(r);
    assert.equal(year(prepareSimplifiedPdf(r), 2010).status, 'unavailable');
    const d = blockedYearProbe(r).years.find((y) => y.year === 2010);
    assert.equal(d.composedMandateCheck, 'available');
    assert.equal(d.concurrentMandateScenarioAvailable, true);
    assert.ok(!('unexplainedExcludedDays' in d)); // private local trace only
    const p = prepareSimplifiedPdf(r, mandateAcceptance(r, 2010)),
        e = year(p, 2010);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'composed-mandate-scenario');
    assert.equal(e.row.days, 351);
    assert.equal(e.trace.wageAbsences.leaveDays, 10);
    assert.equal(e.trace.unexplainedExcludedDays, 4);
    assert.equal(e.trace.historicalCeiling, 7167420);
    assert.equal(e.row.regular, 2150000);
    assert.equal(e.row.bonus, 100000);
    assert.equal(p.input.serviceDays, r.recognisedDays);
    assert.equal(p.input.amountServiceDays, r.recognisedDays);
    assert.equal(estimatePdfComparison(r, mandateAcceptance(r, 2010)).result.detailed.status, 'conditional-calculated');
    assert.throws(() => privateMakFill(r, mandateAcceptance(r, 2010)), /Concurrent mandate scenario/);
    assert.deepEqual(r, copy);
});

test('2010 unexplained deficit retains stricter minimum and conservative mandate and annual ceiling checks', () => {
    const cases = [
        [
            'mandate-reduced-cap',
            (l) => {
                l.earnings.at(-2).contributionBase = 4500000;
            },
        ],
        [
            'annual-reduced-cap',
            (l) => {
                l.earnings.find((r) => r.start === '2010-01-01').regular = 6800000;
            },
        ],
        [
            'primary-wage-minimum',
            (l) => {
                l.earnings.find((r) => r.start === '2010-01-01').regular = 850000;
            },
        ],
    ];
    for (const [expected, modify] of cases) {
        const l = mixed2010UnexplainedCareer();
        modify(l);
        const r = get(l);
        assert.equal(
            blockedYearProbe(r).years.find((y) => y.year === 2010).composedMandateCheck,
            expected === 'mandate-reduced-cap' ? 'mandate-contribution-unresolved' : 'unresolved',
        );
        assert.equal(year(prepareSimplifiedPdf(r, mandateAcceptance(r, 2010)), 2010).status, 'unavailable');
    }
});

test('2010 unexplained deficit is disclosed before and after the conditional action', async () => {
    const view = await renderPreview(get(mixed2010UnexplainedCareer())),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2010: megbízás feltételes számítása',
        );
    assert.ok(action);
    const explanation =
        /4 további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek/;
    assert.match(previewText(view), explanation);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), explanation);
        assert.match(previewText(view.replacement), /351 osztónap/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2013 EKHO and overlapping wages exclude documented leave only once and preserve recognised service', () => {
    const r = get(ekhoLeaveCareer()),
        original = structuredClone(r),
        p = prepareSimplifiedPdf(r, ekhoAcceptance(r, 2013));
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((y) => y.year === 2013).ekhoScenarioAvailable, true);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    const e = year(p, 2013);
    assert.equal(e.status, 'ekho-scenario');
    assert.equal(e.trace.salary, 4000000);
    assert.equal(e.trace.originalBase, 1200000);
    assert.equal(e.trace.gross, 732000);
    assert.equal(e.trace.afterContributions, 691740);
    assert.equal(e.row.days, 357);
    assert.equal(e.trace.overlapDays, 365);
    assert.equal(e.trace.wageAbsences.leaveDays, 8);
    const n = netEarnings(e.row);
    assert.equal(n.regularAfterContributions, 3951740);
    assert.equal(n.tax, 632278);
    assert.equal(n.net, 3319462);
    const comparison = estimatePdfComparison(r, ekhoAcceptance(r, 2013));
    assert.equal(comparison.status, 'calculated');
    assert.equal(comparison.result.detailed.calculation.annual.find((a) => a.year === 2013).net, n.net);
    assert.throws(() => privateMakFill(r, ekhoAcceptance(r, 2013)), /EKHO scenario not representable/);
    assert.deepEqual(r, original);
});

test('2013 EKHO leave scenario rejects incomplete, contradictory or unsupported records', () => {
    for (const mutate of [
        (l) => {
            l.earnings.find((r) => r.serial === 93).unpaidDays = 4;
        },
        (l) => {
            l.earnings.find((r) => r.serial === 94).start = '2013-04-09';
            l.earnings.find((r) => r.serial === 94).end = '2013-04-11';
        },
        (l) => {
            l.earnings.find((r) => r.serial === 93).paidPensionContribution = 100;
        },
        (l) => {
            l.earnings.find((r) => r.serial === 93).sicknessBenefit = true;
        },
        (l) => {
            l.earnings.find((r) => r.serial === 93).unpaidLeave = false;
        },
        (l) => {
            l.insurance.find((r) => r.start === '2013-01-01').recognisedDays--;
        },
        (l) => {
            l.earnings.find((r) => r.start === '2013-01-01' && r.category === 'employee').regular = 500000;
        },
        (l) => {
            l.earnings.push({ ...l.earnings.find((r) => r.serial === 92), serial: 95, paidPensionContribution: 7800 });
        },
        (l) => {
            l.earnings.push({ ...l.earnings.find((r) => r.serial === 91), serial: 95 });
        },
    ]) {
        const l = ekhoLeaveCareer();
        mutate(l);
        assert.equal(year(prepareSimplifiedPdf(get(l), [2013]), 2013).status, 'unavailable', String(mutate));
    }
});

test('2013 EKHO explicitly discloses leave assumption before and after opt-in', async () => {
    const view = await renderPreview(get(ekhoLeaveCareer()));
    assert.match(previewText(view), /A közölt elismert szolgálati idő és a fizetés nélküli szabadság napjai eltérnek/);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2013: EKHO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /8 nap eltérés/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2012 conditional EKHO reconciles partial insurance separately, uses original base cap and shared supplemented tax', () => {
    const r = get(cappedEkhoCareer()),
        p = prepareSimplifiedPdf(r, ekhoAcceptance(r, 2012));
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    const probe = blockedYearProbe(r).years.find((y) => y.year === 2012);
    assert.equal(probe.ekho2012ScenarioCheck, 'available');
    assert.equal(probe.ekhoScenarioAvailable, true);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7300);
    assert.equal(p.input.amountServiceDays, 7300);
    const e = year(p, 2012);
    assert.equal(e.status, 'ekho-scenario');
    assert.equal(e.row.days, 358);
    assert.equal(e.trace.recognitionPreservedLeaveDays, 3);
    assert.equal(e.trace.wageAbsences.leaveDays, 8);
    assert.equal(e.trace.assumedUnidentifiedAbsenceDays, 2);
    assert.equal(e.trace.historicalCeiling, 7768600);
    assert.equal(e.row.regular, 4732000);
    assert.equal(e.row.capAlreadyApplied, true);
    const n = netEarnings(e.row);
    assert.equal(n.regularAfterContributions, 3951740);
    assert.equal(n.annualised, 4040047);
    assert.equal(n.supplement, 436333);
    assert.equal(n.tax, 700566);
    assert.equal(n.net, 3251174);
    const c = estimatePdfComparison(r, ekhoAcceptance(r, 2012));
    assert.equal(c.status, 'calculated');
    assert.equal(c.result.detailed.calculation.annual.find((a) => a.year === 2012).net, n.net);
    assert.throws(() => privateMakFill(r, ekhoAcceptance(r, 2012)), /EKHO scenario not representable/);
});

test('2012 EKHO rejects unsupported absence and original-base cap allocation, with safe failure diagnostics', () => {
    for (const [mutate, _reason] of [
        [
            (l) => {
                l.insurance.find((i) => i.start === '2012-01-01').recognisedDays--;
                l.serviceStatements[0].days--;
            },
            'recognised-days',
        ],
        [
            (l) => {
                l.earnings.find((r) => r.serial === 202).regular = 2800000;
                l.earnings.find((r) => r.serial === 203).contributionBase = 2000000;
                l.earnings.find((r) => r.serial === 203).paidPensionContribution = 78000;
            },
            'annual-original-base-cap',
        ],
        [
            (l) => {
                const e = l.earnings.find((r) => r.serial === 203);
                e.end = '2012-08-10';
            },
            'ekho-period-cap',
        ],
        [
            (l) => {
                l.earnings.find((r) => r.serial === 206).unpaidDays = 1;
            },
            'review-issues',
        ],
    ]) {
        const l = cappedEkhoCareer();
        mutate(l);
        const r = get(l),
            probe = blockedYearProbe(r).years.find((y) => y.year === 2012);
        assert.equal(probe.composedEkhoCheck, 'composed-evidence-unresolved');
        assert.equal(probe.ekhoScenarioAvailable, false);
        assert.equal(year(prepareSimplifiedPdf(r, [2012]), 2012).status, 'unavailable');
    }
    const r = get(cappedEkhoCareer()),
        row = year(prepareSimplifiedPdf(r, ekhoAcceptance(r, 2012)), 2012).row;
    for (const change of [{ capAlreadyApplied: undefined }, { regular: 7600000 }, { capDays: 366 }])
        assert.throws(() => netEarnings({ ...row, ...change }), RangeError);
});

test('2012 EKHO confirmation discloses original base ceiling and absence assumptions', async () => {
    const view = await renderPreview(get(cappedEkhoCareer()));
    assert.match(previewText(view), /A közölt elismert szolgálati idő és a fizetés nélküli szabadság napjai eltérnek/);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2012: EKHO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /2 nap nem azonosított távollét/);
        assert.match(previewText(view.replacement), /az eredeti EKHO-alappal ellenőrizve/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2011 mixed EKHO opts in with separate mandate netting and one reduced original-base ceiling', () => {
    const r = get(mixedEkho2011Career()),
        a = acceptMixed2011(r),
        p = prepareSimplifiedPdf(r, a);
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    const probe = blockedYearProbe(r).years.find((y) => y.year === 2011);
    assert.equal(probe.ekho2011ScenarioCheck, 'available');
    assert.equal(probe.ekhoScenarioAvailable, true);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    const e = year(p, 2011);
    assert.equal(e.status, 'mixed-regime-scenario');
    assert.equal(e.row.days, 360);
    assert.equal(e.trace.recognitionPreservedLeaveDays, 5);
    assert.equal(e.trace.historicalCeiling, 7560000);
    assert.equal(e.trace.mandateBase, 400000);
    assert.equal(e.row.regular, 4610000);
    const n = netEarnings(e.row);
    assert.equal(n.regularAfterContributions, 3876450);
    const plan = prepareDetailedPlan(p.years, true, true).find((y) => y.year === 2011);
    assert.equal(plan.status, 'estimated');
    const d = netEarnings(plan.row);
    assert.equal(d.regularAfterContributions, 3882450);
    assert.equal(d.assumedMandateContribution.rate, 16);
    assert.equal(d.annualised, 3936373);
    assert.equal(d.supplement, 1062821);
    assert.equal(d.tax, 645703);
    assert.equal(d.net, 3236747);
    const c = estimatePdfComparison(r, a);
    assert.equal(c.status, 'calculated');
    assert.equal(c.result.detailed.calculation.annual.find((a) => a.year === 2011).net, d.net);
    assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
});

test('2011 mixed EKHO rejects cap allocation, duplicate mandate, unsupported days and incompatible netting', () => {
    for (const [mutate, reason] of [
        [
            (l) => {
                l.earnings.find((r) => r.serial === 301).regular = 6500000;
            },
            'review-issues',
        ],
        [
            (l) => {
                l.earnings.find((r) => r.serial === 302).contributionBase = 5000000;
            },
            'annual-original-base-cap',
        ],
        [
            (l) => {
                l.earnings.find((r) => r.serial === 302).start = '2011-08-29';
            },
            'mandate-period-cap',
        ],
        [
            (l) => {
                l.earnings.push({ ...l.earnings.find((r) => r.serial === 302), serial: 308 });
            },
            'review-issues',
        ],
        [
            (l) => {
                l.earnings.find((r) => r.serial === 306).unpaidDays = 2;
            },
            'review-issues',
        ],
    ]) {
        const l = mixedEkho2011Career();
        mutate(l);
        const r = get(l),
            probe = blockedYearProbe(r).years.find((y) => y.year === 2011);
        // Phase 264 already supports the above-reporting-window hypothesis with
        // separate scoped consent, provided the shared annual ceiling is met.
        if (reason === 'mandate-period-cap') {
            const c = composedMixedRegimePreparation(r, year(r, 2011));
            assert.ok(c);
            assert.equal(probe.composedEkhoCheck, 'available');
            assert.equal(probe.ekhoScenarioAvailable, true);
            const scope = c.scopes.find((s) => s.rule === 'mandate-reporting-window-ceiling');
            assert.ok(scope);
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), 2011).status,
                'unavailable',
            );
            assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
        } else {
            assert.equal(probe.composedEkhoCheck, 'composed-evidence-unresolved', reason);
            assert.equal(probe.ekhoScenarioAvailable, false);
            assert.equal(composedMixedRegimePreparation(r, year(r, 2011)), undefined);
        }
        assertRetiredEkhoAcceptance(r, 2011);
    }
    const r = get(mixedEkho2011Career()),
        p = prepareSimplifiedPdf(r, acceptMixed2011(r));
    const row = prepareDetailedPlan(p.years, true, true).find((y) => y.year === 2011).row;
    const old = frozenEkhoObservation(r, year(r, 2011));
    assert.ok(old);
    const legacyRow = {
        ...old.row,
        assumedMandateBase: old.trace.mandateBase,
        assumedMandatePeriod: '2011-2012-concurrent-standard',
    };
    for (const change of [
        { capAlreadyApplied: undefined },
        { regular: 7600000 },
        { assumedMandateBase: 4200000 },
        { assumedMandatePeriod: '1997-2012-sequential-standard' },
        { year: 2012 },
    ])
        assert.throws(() => netEarnings({ ...legacyRow, ...change }), RangeError);
    assert.throws(() => netEarnings({ ...row, capAlreadyApplied: undefined }), RangeError);
});

test('2011 EKHO confirmation discloses the mandate and absence assumptions', async () => {
    const view = await renderPreview(get(mixedEkho2011Career()));
    assert.match(previewText(view), /A munkavégzésre irányuló egyéb jogviszony közölt alapját/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2011: vegyes keresetek feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /A munkavégzésre irányuló egyéb jogviszony közölt alapját/);
        assert.match(previewText(view.replacement), /5 nap eltérés/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 178: independently invented small payments with exact whole-HUF rounding.
test('2011 mixed EKHO accepts exact rounded contributions even outside relative aggregate tolerance', () => {
    const l = mixedEkho2011Career();
    Object.assign(
        l.earnings.find((r) => r.serial === 304),
        { contributionBase: 10003, paidPensionContribution: 1500 },
    );
    Object.assign(
        l.earnings.find((r) => r.serial === 305),
        { contributionBase: 10011, paidPensionContribution: 390 },
    );
    const r = get(l),
        probe = blockedYearProbe(r).years.find((y) => y.year === 2011);
    assert.equal(probe.ekho2011ScenarioCheck, 'available');
    assert.equal(probe.ekhoScenarioAvailable, true);
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    const a = acceptMixed2011(r),
        p = prepareSimplifiedPdf(r, a),
        e = year(p, 2011);
    assert.equal(p.status, 'prepared');
    assert.equal(e.trace.ekhoOriginalBase, 20014);
    assert.equal(e.trace.ekhoGross, 12209);
    assert.equal(e.row.days, 360);
    assert.equal(p.input.amountServiceDays, 7305);
    assert.equal(estimatePdfComparison(r, a).status, 'calculated');
});

test('EKHO small-base rounding does not admit off-rounding amounts outside the aggregate tolerance', () => {
    for (const [base, paid] of [
        [10003, 1501],
        [10011, 391],
        [1000000, 150004],
        [1000000, 39004],
    ]) {
        const l = mixedEkho2011Career();
        Object.assign(
            l.earnings.find((r) => r.serial === 304),
            { contributionBase: base, paidPensionContribution: paid },
        );
        const r = get(l),
            probe = blockedYearProbe(r).years.find((y) => y.year === 2011);
        assert.equal(probe.composedEkhoCheck, 'composed-evidence-unresolved');
        assert.equal(probe.ekhoScenarioAvailable, false);
        assert.equal(year(prepareSimplifiedPdf(r, [2011]), 2011).status, 'unavailable');
    }
});

test('1993 JENYI sickness requires opt-in, preserves wages and service and uses reduced hybrid ceiling', () => {
    const r = get(jenyiSickness1993Career());
    withheld(r, 'unresolved-years');
    const probe = year(blockedYearProbe(r), 1993);
    assert.equal(probe.jenyi1993ScenarioCheck, 'available');
    assert.equal(probe.jenyi1993ScenarioAvailable, true);
    const p = prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r)),
        e = year(p, 1993);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'jenyi-baseline');
    assert.equal(e.trace.assumedSicknessDays, 8);
    assert.equal(e.trace.ceiling, 895000);
    assert.equal(e.row.days, 357);
    assert.equal(e.row.regular, 600000);
    assert.equal(e.row.bonus, 50000);
    assert.equal(p.input.serviceDays, 7670);
    assert.equal(p.input.amountServiceDays, 7670);
    assert.ok(p.assumptions.includes('confirmed-1993-jenyi-sickness'));
    assert.equal(estimatePdfComparison(r, jenyiSicknessConfirmation(r)).status, 'calculated');
    assert.throws(() => privateMakFill(r, jenyiSicknessConfirmation(r)), /1993 JENYI/);
});

test('1993 JENYI sickness refuses excess and invalid absences', () => {
    for (const change of [
        (l) => {
            l.earnings.at(-3).regular = 900000;
        },
        (l) => {
            l.earnings.at(-1).unpaidDays++;
        },
        (l) => {
            Object.assign(l.earnings.at(-1), { start: '1993-04-01', end: '1993-04-03' });
        },
        (l) => {
            l.earnings.at(-1).paidPensionContribution = 1;
        },
        (l) => {
            delete l.earnings.at(-1).sicknessBenefit;
        },
    ]) {
        const l = jenyiSickness1993Career();
        change(l);
        const r = get(l);
        assert.equal(prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r)).status, 'unavailable');
        assert.equal(year(blockedYearProbe(r), 1993).jenyi1993ScenarioAvailable, false);
    }
});

test('1993 JENYI sickness permits fully recognised cross-year employment', () => {
    const l = jenyiSickness1993Career(),
        i = l.insurance.at(-1);
    i.end = '1994-12-31';
    i.recognisedDays = 730;
    l.earnings.push(wage(1994, { category: 'mixed-insured', serial: 53, regular: 650000 }));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        p = prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1993).row.days, 357);
    assert.equal(year(p, 1994).row.days, 365);
    assert.equal(p.input.serviceDays, 8035);
});

test('1993 JENYI sickness appears in the complete one-click conditional offer', async () => {
    const view = await renderPreview(get(jenyiSickness1993Career()));
    assert.match(previewText(view), /1993: a JENYI keresetet|1993: A JENYI keresetet/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === 'Feltételes tesztszámítás indítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /8 táppénzes napot/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 180: independently invented sickness intervals in both capped months.
test('1993 conditional JENYI screens partial January and February without clipping', () => {
    const l = jenyiSickness1993Career();
    Object.assign(l.earnings.at(-2), { start: '1993-01-01', end: '1993-01-05' });
    Object.assign(l.earnings.at(-1), { start: '1993-02-01', end: '1993-02-03' });
    const r = get(l);
    withheld(r, 'unresolved-years');
    const p = prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r)),
        e = year(p, 1993);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 357);
    assert.equal(e.trace.earlyLimit.cappedPeriodMonths, 0);
    assert.equal(e.trace.earlyLimit.partialMonthDays, 51);
    assert.equal(e.trace.earlyLimit.partialMonthCeiling, 125000);
    assert.equal(e.trace.ceiling, 890000);
    assert.equal(e.row.regular, 600000);
    assert.equal(p.input.serviceDays, 7670);
    assert.equal(p.input.amountServiceDays, 7670);
    assert.equal(estimatePdfComparison(r, jenyiSicknessConfirmation(r)).status, 'calculated');
    assert.equal(year(blockedYearProbe(r), 1993).jenyi1993ScenarioCheck, 'available');
});

test('1993 partial-month aggregate cap accepts equality but rejects one forint excess', () => {
    for (const [gross, expected] of [
        [890000, 'available'],
        [890001, 'aggregate-ceiling'],
    ]) {
        const l = jenyiSickness1993Career();
        Object.assign(l.earnings.at(-2), { start: '1993-01-01', end: '1993-01-05' });
        Object.assign(l.earnings.at(-1), { start: '1993-02-01', end: '1993-02-03' });
        Object.assign(l.earnings.at(-3), { regular: gross - 50000 });
        const r = get(l);
        assert.equal(year(blockedYearProbe(r), 1993).jenyi1993ScenarioCheck, expected);
        const p = prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r));
        assert.equal(p.status, expected === 'available' ? 'prepared' : 'unavailable');
        if (expected === 'available') assert.equal(year(p, 1993).row.regular, gross - 50000);
    }
});

// Phase 181: compare existing calculation traces without changing any rules.
test('private mode audit reconciles contribution savings, tax and valorisation with the actual comparison', () => {
    const r = get(mixedEkho2011Career()),
        before = structuredClone(r),
        a1 = acceptMixed2011(r),
        report = privateModeComparison(r, a1);
    const result = estimatePdfComparison(r, a1).result;
    assert.equal(report.simplified.final, result.simplified.final);
    assert.equal(report.detailed.final, result.detailed.calculation.final);
    assert.deepEqual(report.changedYears, [2011]);
    const a = year({ years: report.annual }, 2011);
    assert.equal(a.delta.gross, 0);
    assert.equal(a.delta.days, 0);
    assert.equal(a.delta.contributions, -6000);
    assert.equal(a.delta.afterContributions, 6000);
    assert.equal(a.delta.tax, 1219);
    assert.equal(a.delta.net, 4781);
    assert.equal(a.delta.valorised, report.delta.total);
    assert.equal(report.delta.final, result.detailed.difference);
    assert.deepEqual(report.makForm.ekhoYears, [2011]);
    assert.equal(report.makForm.status, 'not-supported-by-private-helper');
    assert.deepEqual(r, before);
    assert.ok(!JSON.stringify(report).includes('snippet'));
});

test('private mode audit rejects absent, duplicate or unused confirmations and preserves strict export guard', () => {
    const r = get(mixedEkho2011Career());
    for (const years of [[], [2011, 2011], [2011, 2012]]) assert.throws(() => privateModeComparison(r, years));
    assert.throws(() => privateMakFill(r, [2011]), /Preparation unavailable/);
    assert.throws(() => privateMakFill(r, acceptMixed2011(r)), /EKHO scenario not representable/);
    assert.throws(() => privateModeComparison(normal()), /detailed comparison unavailable/);
});

for (const table of ['insurance', 'earnings'])
    test(`cooperative hint in ${table} blocks calculation, partial preparation and confirmation`, () => {
        const l = career();
        l[table][0].agriculturalCooperativeEvidence = true;
        const r = get(l),
            entry = year(r, 2006);
        assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));
        assert.equal(entry.candidate, null);
        assert.equal(entry.partialCandidate, undefined);
        assert.equal(r.sourceRecords[table][0].agriculturalCooperativeEvidence, true);
        withheld(r, 'unresolved-years');
        assert.equal(estimatePdfComparison(r).status, 'unavailable');
        assert.equal(prepareSimplifiedPdf(r, [2006]).status, 'unavailable');
    });

test('positive historical workdays are not a service-day or divisor replacement', () => {
    const l = career();
    l.insurance[0].tenHourWorkdays = 175;
    const r = get(l),
        entry = year(r, 2006);
    assert.equal(r.recognisedDays, 7305);
    assert.equal(r.sourceRecords.insurance[0].recognisedDays, 365);
    assert.equal(r.sourceRecords.insurance[0].tenHourWorkdays, 175);
    assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));
    assert.equal(entry.candidate, null);
    assert.equal(entry.partialCandidate, undefined);
    withheld(r, 'unresolved-years');
    const probe = blockedYearProbe(r).years.find((y) => y.year === 2006);
    assert.equal(probe.insurance[0].tenHourWorkdays, 'positive');
    for (const v of [0, null]) {
        l.insurance[0].tenHourWorkdays = v;
        assert.equal(prepareSimplifiedPdf(get(l)).status, 'prepared');
    }
});

// Phase 201: date buckets are source geometry, never a legal eligibility or
// monetary split. In particular, 1992 has two different historical boundaries.
for (const [from, to, periods] of [
    ['1992-01-01', '1992-02-29', ['before-march-1992']],
    ['1992-03-01', '1992-12-31', ['march-december-1992']],
    ['1992-02-29', '1992-03-01', ['before-march-1992', 'march-december-1992']],
    ['1992-12-31', '1993-01-01', ['march-december-1992', '1993-onward']],
    ['1991-01-01', '1993-12-31', ['before-march-1992', 'march-december-1992', '1993-onward']],
    ['1993-01-01', '1993-12-31', ['1993-onward']],
])
    test(`cooperative probe identifies source interval regimes ${from} to ${to}`, () => {
        const w = wage(1992, {
            serial: 50,
            start: from,
            end: to,
            category: 'agricultural-cooperative',
            regular: 123456,
        });
        const l = career([w, ...career().earnings]);
        l.insurance[0].category = 'agricultural-cooperative';
        l.insurance[0].tenHourWorkdays = 150;
        l.serviceStatements[0].start = from;
        const r = get(l),
            before = structuredClone(r),
            probe = blockedYearProbe(r),
            entry = year(probe, Number(from.slice(0, 4)));
        assert.deepEqual(entry.insurance[0].cooperativeSourcePeriods, periods);
        assert.deepEqual(entry.earnings[0].cooperativeSourcePeriods, periods);
        assert.equal(entry.insurance[0].tenHourWorkdays, 'positive');
        assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));
        assert.ok(!JSON.stringify(probe).includes(from));
        assert.ok(!JSON.stringify(probe).includes(to));
        assert.ok(!JSON.stringify(probe).includes('123456'));
        assert.deepEqual(r, before);
        withheld(r, 'unresolved-years');
    });

test('cooperative probe preserves ambiguous label and positive workday evidence independently', () => {
    const l = career();
    l.insurance[0].tenHourWorkdays = 175;
    let e = year(blockedYearProbe(get(l)), 2006);
    assert.deepEqual(e.insurance[0].cooperativeSourcePeriods, ['1993-onward']);
    assert.equal(e.insurance[0].category, 'employee');
    assert.equal(e.earnings[0].cooperativeSourcePeriods, undefined);
    l.insurance[0].tenHourWorkdays = 0;
    l.earnings[0].agriculturalCooperativeEvidence = true;
    e = year(blockedYearProbe(get(l)), 2006);
    assert.equal(e.insurance[0].cooperativeSourcePeriods, undefined);
    assert.deepEqual(e.earnings[0].cooperativeSourcePeriods, ['1993-onward']);
});
