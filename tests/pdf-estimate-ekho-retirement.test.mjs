import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { ordinaryDailyCeiling, ordinaryModernFloor } from '../dist/pdf/ordinary-money.js';
import { annualSourceRefs, monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { wholeMonthService } from '../dist/pdf/proportional-service.js';
import { netEarnings } from '../dist/net-earnings.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { dailyCeiling as mixedDailyCeiling } from '../dist/historical.js';
import { readFileSync } from 'node:fs';
import {
    PreviewElement,
    accepted,
    cappedEkhoCareer,
    crossOwnerRule,
    crossSpecialAbsenceCareer,
    days,
    ekhoCareer,
    ekhoLeaveCareer,
    get,
    independentMixedCareer,
    insurance,
    mixedEkho2011Career,
    moveMixedPair,
    overlappingEkhoCareer,
    partitionRule,
    previewFind,
    previewText,
    recognitionPreservingEkhoCareer,
    renderPreview,
    resetComposedService,
    resetEkhoUniqueService,
    specialCrossRule,
    specialEnvelopeRule,
    unknownRule,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';
import {
    assertRetiredEkhoAcceptance,
    ekhoAcceptance,
    frozenEkhoObservation,
    legacyAuditScope,
    mandateHash,
} from './pdf-estimate-retirement-fixtures.mjs';

// Phase 301: finite synthetic EKHO domain audit. Vary one group of evidence
// at a time; the direct legacy function is deliberately distinguished from
// the public preparation dispatcher (mixed preparation takes precedence).
function* phase301EkhoCases() {
    const originals = [
        [2011, mixedEkho2011Career],
        [2012, cappedEkhoCareer],
        [2013, ekhoLeaveCareer],
        [2014, overlappingEkhoCareer],
        ...[2015, 2016, 2017, 2018, 2019, 2020, 2021].map((y) => [y, () => ekhoCareer(y)]),
    ];
    for (const [y, fixture] of originals) {
        const make = () => {
            const l = fixture();
            return {
                l,
                e: l.earnings.filter((r) => r.start.startsWith(`${y}-`) && r.category === 'ekho'),
                w: l.earnings.filter((r) => r.start.startsWith(`${y}-`) && r.category === 'employee'),
                i: l.insurance.filter((r) => r.start.startsWith(`${y}-`)),
                a: l.earnings.filter((r) => r.start.startsWith(`${y}-`) && r.category === 'unpaid'),
            };
        };
        const emit = (label, change) => {
            const x = make();
            change(x);
            const total = x.l.insurance.reduce((n, i) => n + i.recognisedDays, 0);
            Object.assign(x.l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
            return { y, label, l: x.l };
        };
        for (const shape of ['original', 'same-window', 'nested', 'disjoint', 'cross-owner', 'one-day'])
            for (const count of [1, 2, 3])
                for (const ratio of [39, 150])
                    yield emit(`payments/${shape}/${count}/${ratio}`, ({ l, e }) => {
                        l.earnings = l.earnings.filter((r) => !e.includes(r));
                        for (let k = 0; k < count; k++) {
                            const [from, to] =
                                shape === 'original'
                                    ? [e[k % e.length].start.slice(5), e[k % e.length].end.slice(5)]
                                    : shape === 'same-window'
                                      ? ['02-01', '09-30']
                                      : shape === 'nested'
                                        ? [`0${2 + k}-01`, `0${9 - k}-28`]
                                        : shape === 'disjoint'
                                          ? [`0${2 + k * 2}-01`, `0${3 + k * 2}-28`]
                                          : shape === 'cross-owner'
                                            ? ['04-01', '08-31']
                                            : ['08-15', '08-15'];
                            const base = shape === 'one-day' ? 5000 + k * 2000 : 200000 + k * 100000;
                            l.earnings.push({
                                ...e[0],
                                serial: 500 + k,
                                start: `${y}-${from}`,
                                end: `${y}-${to}`,
                                contributionBase: base,
                                paidPensionContribution: Math.round((base * ratio) / 1000),
                            });
                        }
                    });
        for (const base of [1, 4, 5, 10, 26, 100, 1000, 1000000])
            for (const ratio of [1, 38, 39, 95, 111, 150])
                yield emit(`ratio/${base}/${ratio}`, ({ e }) => {
                    Object.assign(e[0], {
                        contributionBase: base,
                        paidPensionContribution: Math.max(1, Math.round((base * ratio) / 1000)),
                    });
                });
        for (const bonus of [0, 100000])
            for (const regular of [1, 600000, 1200000, 3600000, 7200000])
                yield emit(`wage/${regular}/${bonus}`, ({ w }) => Object.assign(w[0], { regular, bonus }));
        for (const kind of [
            'missing-marker',
            'duplicate-same-base',
            'duplicate-source',
            'ten-hour',
            'bad-contribution',
        ])
            yield emit(`structure/${kind}`, ({ l, e, i }) => {
                if (kind === 'missing-marker') e[0].ekhoEvidence = false;
                if (kind === 'duplicate-same-base')
                    l.earnings.push({
                        ...e[0],
                        serial: 599,
                        paidPensionContribution: Math.round(
                            e[0].contributionBase *
                                (e[0].paidPensionContribution === Math.round(e[0].contributionBase * 0.039)
                                    ? 0.15
                                    : 0.039),
                        ),
                    });
                if (kind === 'duplicate-source')
                    l.earnings.push({
                        ...e[0],
                        contributionBase: e[0].contributionBase + 100000,
                        paidPensionContribution: Math.round((e[0].contributionBase + 100000) * 0.039),
                    });
                if (kind === 'ten-hour') i[0].tenHourWorkdays = 1;
                if (kind === 'bad-contribution') e[0].paidPensionContribution = 1;
            });
        if (y <= 2013)
            for (const mode of ['preserved', 'exact', 'extra-deficit', 'partial-mismatch'])
                for (const placement of ['original', 'inside-payment', 'owner-boundary', 'multiple-unidentified'])
                    yield emit(`absence/${mode}/${placement}`, ({ _l, a, i }) => {
                        if (placement === 'inside-payment')
                            Object.assign(a[0], { start: `${y}-03-10`, end: `${y}-03-12`, unpaidDays: 3 });
                        if (placement === 'owner-boundary')
                            Object.assign(a[0], {
                                start: `${y}-${y === 2011 ? '04-29' : '06-29'}`,
                                end: `${y}-${y === 2011 ? '05-02' : '07-02'}`,
                                unpaidDays: 4,
                            });
                        if (placement === 'multiple-unidentified') a.forEach((r) => delete r.unpaidLeave);
                        for (const owner of i) {
                            const absent = a
                                .filter((r) => r.start >= owner.start && r.end <= owner.end)
                                .reduce((n, r) => n + r.unpaidDays, 0);
                            owner.recognisedDays =
                                days(owner.start, owner.end) -
                                (mode === 'preserved'
                                    ? 0
                                    : mode === 'exact'
                                      ? absent
                                      : mode === 'extra-deficit'
                                        ? absent + 4
                                        : Math.max(0, absent - 1));
                        }
                    });
        // Cross-factor subset: payment counts, bonuses and exact or preserved
        // recognition on the same invented absence histories.
        if (y <= 2013)
            for (const count of [1, 2, 3])
                for (const bonus of [0, 100000])
                    for (const mode of ['original', 'exact', 'preserved'])
                        for (const window of ['original', 'crossing'])
                            yield emit(`interaction/${count}/${bonus}/${mode}/${window}`, ({ l, e, w, i, a }) => {
                                w[0].bonus = bonus;
                                if (mode !== 'original')
                                    for (const owner of i)
                                        owner.recognisedDays =
                                            days(owner.start, owner.end) -
                                            (mode === 'exact'
                                                ? a
                                                      .filter((r) => r.start >= owner.start && r.end <= owner.end)
                                                      .reduce((n, r) => n + r.unpaidDays, 0)
                                                : 0);
                                l.earnings = l.earnings.filter((r) => !e.includes(r));
                                for (let k = 0; k < count; k++) {
                                    const base = 200000 + k * 100000;
                                    const template = e[k % e.length];
                                    l.earnings.push({
                                        ...template,
                                        serial: 510 + k,
                                        ...(window === 'crossing' ? { start: `${y}-03-01`, end: `${y}-09-30` } : {}),
                                        contributionBase: base,
                                        paidPensionContribution: Math.round(base * 0.039),
                                    });
                                }
                            });
        // Later legacy years also accept disjoint exact wage/insurance owners;
        // exercise actual gaps rather than only the original full-year owner.
        if (y >= 2015)
            for (const gap of [false, true])
                for (const window of ['contained', 'crossing', 'gap'])
                    for (const bonus of [0, 100000])
                        yield emit(`owners/${gap}/${window}/${bonus}`, ({ l, e, w, i }) => {
                            w[0].end = `${y}-06-30`;
                            w[0].regular = 1800000;
                            w[0].paidPensionContribution = 180000;
                            w[0].bonus = bonus;
                            i[0].end = w[0].end;
                            i[0].recognisedDays = days(i[0].start, i[0].end);
                            const second = wage(y, {
                                serial: 520,
                                start: `${y}-${gap ? '08' : '07'}-01`,
                                regular: 1800000,
                                paidPensionContribution: 180000,
                            });
                            l.earnings.push(second);
                            l.insurance.push(insurance(second));
                            Object.assign(e[0], {
                                start: `${y}-${window === 'contained' ? '02' : window === 'crossing' ? '05' : '07'}-01`,
                                end: `${y}-${window === 'contained' ? '04' : window === 'crossing' ? '09' : '07'}-31`,
                            });
                            if (window === 'contained') e[0].end = `${y}-04-30`;
                            if (window === 'crossing') e[0].end = `${y}-09-30`;
                        });
        if (y <= 2012)
            for (const window of ['annual', 'short', 'same-window'])
                for (const delta of [-1, 0, 1])
                    yield emit(`cap/${window}/${delta}`, ({ e, w, a }) => {
                        const limit = y === 2011 ? 21000 : 21700;
                        if (window === 'annual') {
                            const cap =
                                limit * (days(`${y}-01-01`, `${y}-12-31`) - a.reduce((n, r) => n + r.unpaidDays, 0));
                            const mandates = y === 2011 ? 400000 : 0;
                            w[0].regular =
                                cap -
                                mandates -
                                e.reduce((n, r) => n + r.contributionBase, 0) -
                                w.slice(1).reduce((n, r) => n + r.regular, 0) +
                                delta;
                        } else {
                            Object.assign(e[0], { start: `${y}-08-15`, end: `${y}-08-15` });
                            if (window === 'same-window')
                                Object.assign(e[1], {
                                    start: e[0].start,
                                    end: e[0].end,
                                    contributionBase: 5000,
                                    paidPensionContribution: 195,
                                });
                            e[0].contributionBase = limit - (window === 'same-window' ? 5000 : 0) + delta;
                            e[0].paidPensionContribution = Math.round(e[0].contributionBase * 0.039);
                        }
                    });
    }
}

function phase301EkhoObservation(r, y) {
    const entry = year(r, y),
        old = frozenEkhoObservation(r, entry),
        next = composedMixedRegimePreparation(r, entry) ?? composedEkhoPreparation(r, entry);
    const normalize = ({ capDays: _capDays, assumedCappedMixedRegime: _assumedCappedMixedRegime, ...row }) => row;
    if (old && next) {
        assert.deepEqual(normalize(next.row), normalize(old.row), `annual row mismatch ${y}`);
        assert.deepEqual(netEarnings(next.row), netEarnings(old.row), `simplified annual netting mismatch ${y}`);
    }
    return {
        outcome: old ? (next ? 'both' : 'legacy-only') : next ? 'composed-only' : 'neither',
        old: old?.row ?? null,
        next: next?.row ?? null,
    };
}

test('phase 312 expanded EKHO retirement audit against immutable phase 301 and 311 observations', () => {
    const expected = JSON.parse(
        readFileSync(new URL('./fixtures/phase-301-ekho-observations.json', import.meta.url), 'utf8'),
    );
    const counts = { both: 0, 'legacy-only': 0, 'composed-only': 0, neither: 0 };
    const inputs = new Set(),
        closed = { structure: 0, ratio: 0, lowWage: 0, ownerCap: 0 };
    let total = 0;
    for (const { y, label, l } of phase301EkhoCases()) {
        const r = get(l),
            o = phase301EkhoObservation(r, y);
        inputs.add(mandateHash([r, y]));
        const key = `${y}/${label}`,
            before = expected.results[key];
        assert.ok(before, key);
        total++;
        const group = label.split('/')[0];
        if (before.outcome === 'legacy-only') {
            const reason = ['structure', 'ratio'].includes(group)
                ? group
                : group === 'cap' || (y === 2011 && label === 'wage/3600000/0')
                  ? 'ownerCap'
                  : 'lowWage';
            closed[reason]++;
            assert.deepEqual(o, { outcome: 'neither', old: null, next: null }, key);
            for (const a of [[y], { confirmations: [], legacyYears: [y] }])
                assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable', key);
            const scope = legacyAuditScope(r, y, 'ekho');
            if (label === 'structure/duplicate-source')
                assert.throws(() => accepted(r, scope), /Invalid preparation assumption scope/);
            else assert.equal(year(prepareSimplifiedPdf(r, accepted(r, scope)), y).status, 'unavailable', key);
        } else assert.deepEqual(o, before, key);
        if (o.next) {
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable', key);
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, legacyAuditScope(r, y, 'ekho'))), y).status,
                'unavailable',
                key,
            );
            const p = prepareSimplifiedPdf(r, ekhoAcceptance(r, y));
            assert.deepEqual(year(p, y).row, o.next, key);
        }
        counts[o.outcome]++;
    }
    assert.equal(total, 1347);
    assert.equal(inputs.size, 1030);
    assert.deepEqual(closed, { structure: 29, ratio: 22, lowWage: 49, ownerCap: 5 });
    assert.deepEqual(counts, { both: 803, 'legacy-only': 0, 'composed-only': 57, neither: 487 });
});

function phase301FrozenLegacyRow(y, label) {
    return JSON.parse(readFileSync(new URL('./fixtures/phase-301-ekho-observations.json', import.meta.url), 'utf8'))
        .results[`${y}/${label}`].old;
}

// A legacy annual-cap success need not establish each ordinary owner's
// conservative paid-window cap. Keep the aggregate unchanged and redistribute
// ONLY invented wages to isolate the stricter owner-level screen.
for (const [y, ownerCap] of [
    [2011, 115 * 21000],
    [2012, 177 * 21700],
])
    test(`phase 301 ${y} annual-cap versus owner-window screen`, () => {
        const { l } = Array.from(phase301EkhoCases()).find((x) => x.y === y && x.label === 'cap/annual/0');
        const oldReview = get(l),
            entry = year(oldReview, y),
            old = phase301FrozenLegacyRow(y, 'cap/annual/0');
        assert.ok(old);
        assert.equal(frozenEkhoObservation(oldReview, entry), undefined);
        assert.equal(
            composedMixedRegimePreparation(oldReview, entry) ?? composedEkhoPreparation(oldReview, entry),
            undefined,
        );
        const first = l.earnings.find((r) => r.start === `${y}-01-01`),
            second = l.earnings.find((r) => r.serial === (y === 2011 ? 301 : 201));
        assert.ok(first.regular > ownerCap);
        second.regular += first.regular - ownerCap;
        first.regular = ownerCap;
        const r = get(l),
            e = year(r, y),
            next = composedMixedRegimePreparation(r, e) ?? composedEkhoPreparation(r, e);
        assert.ok(next);
        assert.equal(next.trace.historicalCeiling, y === 2011 ? 7560000 : 7768600);
        assert.deepEqual(netEarnings(next.row), netEarnings(old));
        assert.equal(estimatePdfComparison(r, accepted(r, ...next.scopes)).status, 'calculated');
    });

// Phase 302: each structural or ratio failure must be withheld throughout
// the existing legacy workflow, not merely in the direct helper.
for (const [y, label, reason] of [
    [2011, 'structure/missing-marker', 'ekho-fields-or-ratio'],
    [2012, 'structure/duplicate-source', 'source-records'],
    [2011, 'ratio/5/150', 'ekho-ratio-ambiguous'],
    [2012, 'ratio/26/39', 'ekho-ratio-ambiguous'],
    [2012, 'ratio/100/39', 'ekho-ratio-ambiguous'],
    [2015, 'structure/duplicate-same-base', 'duplicate-ekho'],
    [2021, 'structure/missing-marker', 'ekho-fields-or-ratio'],
    [2021, 'structure/duplicate-source', 'source-records'],
    [2021, 'structure/duplicate-same-base', 'duplicate-ekho'],
])
    test(`phase 302 EKHO safeguards ${y}/${label}`, async () => {
        const { l } = Array.from(phase301EkhoCases()).find((x) => x.y === y && x.label === label);
        const r = get(l),
            entry = year(r, y),
            copy = structuredClone(r);
        let failure;
        assert.equal(
            frozenEkhoObservation(r, entry, (x) => {
                failure = x;
            }),
            undefined,
        );
        assert.equal(failure, reason);
        assert.equal(composedEkhoPreparation(r, entry), undefined);
        assert.equal(composedMixedRegimePreparation(r, entry), undefined);
        const probe = year(blockedYearProbe(r), y);
        assert.equal(probe.ekhoScenarioAvailable, false);
        if (y <= 2012) assert.equal(probe[`ekho${y}ScenarioCheck`], 'composed-evidence-unresolved');
        const scope = legacyAuditScope(r, y, 'ekho'),
            acceptances = [[y], { confirmations: [], legacyYears: [y] }];
        if (label === 'structure/duplicate-source')
            assert.throws(() => accepted(r, scope), /Invalid preparation assumption scope/);
        else acceptances.push(accepted(r, scope));
        for (const a of acceptances) {
            assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
            assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
            assert.throws(() => privateMakFill(r, a), /Preparation unavailable/);
            assert.throws(() => privateModeComparison(r, a), /Comparison unavailable/);
        }
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        const view = await renderPreview(r);
        assert.equal(
            !!previewFind(
                view,
                (n) =>
                    n.tag === 'button' &&
                    ['EKHO feltételes számítása', `${y}: EKHO feltételes számítása`].includes(n.textContent),
            ),
            false,
        );
        assert.deepEqual(r, copy);
    });

// Phase 303: arithmetic sensitivity only, NOT an EKHO service-base rule.
// A different numerator must not be silently selected by migration.
test('phase 303 hypothetical EKHO service-base sensitivity', () => {
    const cases = [
        [2007, 600000, 200000, 100000, 786000, 365, [279, 326, 365]],
        [2008, 600000, 200000, 122000, 828000, 366, [266, 320, 354]],
        [2017, 600000, 1000000, 610000, 1530000, 365, [144, 289, 365]],
        [2015, 1300000, 1000000, 610000, 1260000, 365, [365, 365, 365]],
    ];
    for (const [y, ordinary, original, converted, minimum, insured, expected] of cases) {
        const traces = [0, converted, original].map((extra) =>
            wholeMonthService(`${y}-01-01`, `${y}-12-31`, ordinary + extra),
        );
        assert.ok(traces.every((t) => t.minimumWageTotal === minimum && t.insuredDays === insured));
        assert.deepEqual(
            traces.map((t) => t.amountDays),
            expected,
            String(y),
        );
    }
});

test('phase 303 partition low-wage audit and pre-floor arithmetic sensitivity', () => {
    const baseline = JSON.parse(
        readFileSync(new URL('./fixtures/phase-301-ekho-observations.json', import.meta.url), 'utf8'),
    );
    const groups = { complex: 0, preFloor: 0, modernFloor: 0, ownerCap: 0 };
    const full = [0, 0, 0, 0],
        distinct = [0, 0, 0, 0];
    const minima = { 2015: 1260000, 2016: 1332000, 2017: 1530000, 2018: 1656000, 2019: 1788000 };
    for (const { y, label, l } of phase301EkhoCases()) {
        if (!label.startsWith('wage/') || baseline.results[`${y}/${label}`].outcome !== 'legacy-only') continue;
        if (y === 2011 && label === 'wage/3600000/0') {
            groups.ownerCap++;
            continue;
        }
        if (y < 2015) {
            groups.complex++;
            continue;
        }
        if (y >= 2020) {
            groups.modernFloor++;
            continue;
        }
        groups.preFloor++;
        const wage = l.earnings.find((r) => r.start.startsWith(`${y}-`) && r.category === 'employee');
        const ekho = l.earnings.find((r) => r.start.startsWith(`${y}-`) && r.category === 'ekho');
        // These are synthetic amount variations, not corroborated payroll bases.
        assert.equal(wage.paidPensionContribution, 360000);
        assert.equal(ekho.contributionBase, 1000000);
        const ordinary = wage.regular + wage.bonus,
            insured = y === 2016 ? 366 : 365;
        const traces = [0, 610000, 1000000].map((extra) =>
            wholeMonthService(`${y}-01-01`, `${y}-12-31`, ordinary + extra),
        );
        assert.ok(traces.every((t) => t.minimumWageTotal === minima[y] && t.insuredDays === insured));
        const values = traces.map((t) => t.amountDays);
        full[values.filter((d) => d === insured).length]++;
        distinct[new Set(values).size]++;
        const r = get(l),
            entry = year(r, y);
        assert.equal(frozenEkhoObservation(r, entry), undefined);
        assert.equal(composedEkhoPreparation(r, entry), undefined);
        assert.equal(composedMixedRegimePreparation(r, entry), undefined);
    }
    assert.deepEqual(groups, { complex: 7, preFloor: 30, modernFloor: 12, ownerCap: 1 });
    assert.deepEqual(full, [13, 6, 10, 1]);
    assert.deepEqual(distinct, [0, 1, 10, 19]);
});

// Phase 304: full-service ordinary bonus threshold, independently of EKHO.
// Invent consistently corroborated contribution fields rather than altering
// the immutable Phase 301 wage sensitivity matrix.
function bonusFullServiceCareer(y, regular, bonus, contribution = Math.round((regular + bonus) / 10)) {
    const l = ekhoCareer(y),
        w = l.earnings.find((e) => e.start === `${y}-01-01`);
    Object.assign(w, { regular, bonus, paidPensionContribution: contribution });
    return l;
}

for (const [y, minimum] of [
    [2013, 1176000],
    [2014, 1218000],
    [2015, 1260000],
    [2016, 1332000],
    [2017, 1530000],
    [2018, 1656000],
    [2019, 1788000],
])
    test(`phase 304 corroborated bonus full service ${y}`, () => {
        const regular = minimum - 100000,
            bonus = 100000,
            l = bonusFullServiceCareer(y, regular, bonus),
            r = get(l),
            before = structuredClone(r),
            entry = year(r, y),
            c = composedEkhoPreparation(r, entry);
        assert.ok(c, JSON.stringify(entry.issues));
        assert.deepEqual(c.trace.bonusService, wholeMonthService(`${y}-01-01`, `${y}-12-31`, minimum));
        assert.equal(c.row.regular, regular + 610000);
        assert.equal(c.row.bonus, bonus);
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(c.trace.monetaryCells.filter((x) => x.source.field === 'bonus' && x.role === 'bonus').length, 1);
        const scope = c.scopes.find((s) => s.rule === 'ordinary-bonus-full-service');
        assert.deepEqual(scope.sources, annualSourceRefs(r, y));
        for (const a of [
            [y],
            { confirmations: [], legacyYears: [y] },
            accepted(r, legacyAuditScope(r, y, 'ekho')),
            accepted(r, ...c.scopes.filter((s) => s !== scope)),
        ])
            assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.deepEqual(year(p, y).row, c.row);
        assert.equal(p.input.serviceDays, 7305);
        assert.equal(p.input.amountServiceDays, 7305);
        assert.ok(p.assumptions.includes('confirmed-ordinary-bonus-full-service'));
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.throws(() => privateMakFill(r, a));
        assert.deepEqual(r, before);
    });

for (const [name, mutate] of [
    [
        'one forint below',
        (w) => {
            w.bonus--;
            w.paidPensionContribution = Math.round((w.regular + w.bonus) / 10);
        },
    ],
    [
        'ordinary-only contribution',
        (w) => {
            w.paidPensionContribution = w.regular / 10;
        },
    ],
    [
        'missing contribution',
        (w) => {
            w.paidPensionContribution = null;
        },
    ],
    [
        'contradictory contribution',
        (w) => {
            w.paidPensionContribution = 360000;
        },
    ],
    [
        'one forint excess contribution',
        (w) => {
            w.paidPensionContribution++;
        },
    ],
    [
        'exempt bonus',
        (w) => {
            w.exemptBonus = w.bonus;
            w.bonus = null;
        },
    ],
    [
        'separate reported base',
        (w) => {
            w.contributionBase = w.regular + w.bonus;
        },
    ],
])
    test(`phase 304 rejects ${name}`, () => {
        const l = bonusFullServiceCareer(2015, 1200000, 60000),
            w = l.earnings.find((e) => e.start === '2015-01-01');
        mutate(w);
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2015)), undefined);
    });

for (const [y, minimum] of [
    [2012, 1116000],
    [2020, 1932000],
    [2021, 2008800],
])
    test(`phase 304 does not extend bonus screen to ${y}`, () => {
        const r = get(bonusFullServiceCareer(y, minimum - 100000, 100000));
        assert.equal(composedEkhoPreparation(r, year(r, y)), undefined);
    });

test('phase 304 original sensitivity case remains uncorroborated; corrected independent example preserves full service', () => {
    const { l } = Array.from(phase301EkhoCases()).find((x) => x.y === 2015 && x.label === 'wage/1200000/100000'),
        r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2015)), undefined);
    const valid = get(bonusFullServiceCareer(2015, 1200000, 100000)),
        c = composedEkhoPreparation(valid, year(valid, 2015));
    assert.ok(c);
    assert.equal(c.trace.bonusService.gross, 1300000);
    assert.equal(c.trace.bonusService.minimumWageTotal, 1260000);
    assert.equal(c.trace.bonusService.amountDays, 365);
});

test('phase 304 bonus threshold explicitly disclosed in UI', async () => {
    const r = get(bonusFullServiceCareer(2015, 1200000, 100000)),
        view = await renderPreview(r);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2015: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /együttes, 10%-os járulékával egyezik/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /együttes, 10%-os járulékával egyezik/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 304 partial-period threshold uses the actual insured period', () => {
    const y = 2015,
        l = bonusFullServiceCareer(y, 550000, 80000),
        w = l.earnings.find((e) => e.start === `${y}-01-01`),
        i = l.insurance.find((e) => e.start === w.start),
        ekho = l.earnings.find((e) => e.category === 'ekho');
    w.end = i.end = `${y}-06-30`;
    ekho.end = `${y}-06-30`;
    i.recognisedDays = 181;
    resetComposedService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, y));
    assert.ok(c, JSON.stringify(year(r, y).issues));
    assert.deepEqual(c.trace.bonusService, wholeMonthService(w.start, w.end, 630000));
    assert.equal(c.row.days, 181);
    const a = accepted(r, ...c.scopes);
    assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'ekho-scenario');
    assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
});

test('phase 304 does not extend recognition-preserving leave to bonus threshold', () => {
    const l = recognitionPreservingEkhoCareer(2015),
        w = l.earnings.find((e) => e.start === '2015-01-01');
    Object.assign(w, { regular: 1200000, bonus: 100000, paidPensionContribution: 130000 });
    const r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2015)), undefined);
});

test('phase 304 does not pool bonuses across multiple wage records', () => {
    const l = bonusFullServiceCareer(2015, 1200000, 100000);
    l.earnings.push(
        wage(2015, {
            serial: 999,
            regular: 10000,
            paidPensionContribution: 1000,
            start: '2015-06-01',
            end: '2015-06-30',
        }),
    );
    const r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2015)), undefined);
});

// Phase 305: independently invented, internally corroborated pre-floor
// variants. Do not repair or replace the immutable Phase 301 observations.
test('phase 305 low-wage service ambiguity survives ordinary contribution corroboration', () => {
    const baseline = JSON.parse(
        readFileSync(new URL('./fixtures/phase-301-ekho-observations.json', import.meta.url), 'utf8'),
    );
    const outcomes = { legacyOnly: 0, composedOnly: 0, neither: 0 };
    const multiplierSensitive = [];
    for (const { y, label, l } of phase301EkhoCases()) {
        if (
            y < 2015 ||
            y > 2019 ||
            !label.startsWith('wage/') ||
            baseline.results[`${y}/${label}`].outcome !== 'legacy-only'
        )
            continue;
        const w = l.earnings.find((e) => e.start === `${y}-01-01` && e.category === 'employee');
        const ordinary = w.regular + w.bonus;
        const corrected = get(bonusFullServiceCareer(y, w.regular, w.bonus));
        const entry = year(corrected, y),
            legacy = frozenEkhoObservation(corrected, entry),
            composed = composedEkhoPreparation(corrected, entry);
        assert.equal(composedMixedRegimePreparation(corrected, entry), undefined);
        if (y === 2015 && ordinary === 1300000) {
            assert.ok(composed?.trace.bonusService);
            assert.equal(legacy, undefined);
            outcomes.composedOnly++;
        } else {
            assert.equal(legacy, undefined, `${y}/${label}`);
            assert.equal(composed, undefined, `${y}/${label}`);
            outcomes.neither++;
        }
        const insured = days(`${y}-01-01`, `${y}-12-31`);
        const years = [0, 610000, 1000000].map((extra) =>
            Math.floor(
                (7305 - insured + wholeMonthService(`${y}-01-01`, `${y}-12-31`, ordinary + extra).amountDays) / 365,
            ),
        );
        assert.ok(years.every((n) => n === 19 || n === 20));
        if (new Set(years).size > 1) multiplierSensitive.push(`${y}/${label}`);
    }
    assert.deepEqual(outcomes, { legacyOnly: 0, composedOnly: 1, neither: 29 });
    assert.equal(multiplierSensitive.length, 16);
});

// Phase 306: exact wage anchors, not an overlapping-wage hypothesis.
function exactMixedAbsenceCareer(y, kind = 'leave') {
    const l = crossSpecialAbsenceCareer(y, 'mixed', kind === 'preserved' ? 'sickness' : kind);
    l.earnings.find((e) => e.serial === 986).start = `${y}-07-01`;
    if (kind === 'preserved')
        for (const a of l.earnings.filter((e) => [998, 999].includes(e.serial))) {
            delete a.sicknessBenefit;
            a.unpaidLeave = true;
        }
    return l;
}

for (const [y, kind] of [
    [2007, 'leave'],
    [2008, 'leave'],
    [2012, 'leave'],
    [2013, 'sickness'],
    [2016, 'sickness'],
    [2019, 'leave'],
    [2011, 'preserved'],
    [2018, 'preserved'],
])
    test(`phase 306 exact mixed wage anchors ${y}/${kind}`, () => {
        const l = exactMixedAbsenceCareer(y, kind),
            r = get(l),
            entry = year(r, y),
            before = structuredClone(r),
            c = composedMixedRegimePreparation(r, entry);
        assert.ok(c, JSON.stringify(entry.issues));
        const calendar = days(`${y}-01-01`, `${y}-12-31`);
        assert.equal(c.row.days, calendar - 4);
        assert.equal(c.trace.salary, 3600000);
        assert.deepEqual(c.trace.wageAbsences, {
            leaveDays: kind === 'sickness' ? 0 : 4,
            sicknessDays: kind === 'sickness' ? 4 : 0,
        });
        assert.equal(c.trace.recognitionPreservedLeaveDays, kind === 'preserved' ? 4 : undefined);
        assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
        assert.ok(
            !c.scopes.some((s) =>
                [crossOwnerRule, 'distinct-overlapping-wage-payments', partitionRule].includes(s.rule),
            ),
        );
        const scope = c.scopes.find((s) => s.rule === 'distinct-wage-exact-absences');
        assert.ok(scope);
        assert.equal(scope.sources.length, 6);
        for (const serial of [998, 999])
            assert.ok(scope.sources.some((s) => s.table === 'earnings' && s.serial === serial));
        assert.ok(c.scopes.some((s) => s.rule === specialCrossRule));
        assert.ok(c.scopes.some((s) => s.rule === specialEnvelopeRule));
        for (const s of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                'unavailable',
                s.rule,
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.ok(p.assumptions.includes('confirmed-distinct-wage-exact-absences'));
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.throws(() => privateMakFill(r, a));
        // Only the reporting geometry differs from the already-supported wage spill.
        const q = structuredClone(l);
        q.earnings.find((e) => e.serial === 986).start = `${y}-06-15`;
        const other = get(q),
            d = composedMixedRegimePreparation(other, year(other, y));
        assert.ok(d);
        assert.deepEqual(c.row, d.row);
        assert.deepEqual(
            estimatePdfComparison(r, a).result,
            estimatePdfComparison(other, accepted(other, ...d.scopes)).result,
        );
        assert.deepEqual(r, before);
    });

for (const [label, mutate] of [
    [
        'count-only',
        (l) => {
            l.earnings.find((e) => e.serial === 998).unpaidDays = 1;
        },
    ],
    ['overlapping absence', (l) => l.earnings.push({ ...l.earnings.find((e) => e.serial === 998), serial: 997 })],
    [
        'cross-owner absence',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.serial === 998),
                { start: '2012-06-30', end: '2012-07-01' },
            ),
    ],
    [
        'positive absence money',
        (l) => {
            l.earnings.find((e) => e.serial === 998).bonus = 1;
        },
    ],
    [
        'unexplained service deficit',
        (l) => {
            l.insurance.find((i) => i.start === '2012-01-01').recognisedDays--;
        },
    ],
    [
        'low ordinary pay',
        (l) => {
            l.earnings.find((e) => e.start === '2012-01-01').regular = 100;
        },
    ],
    [
        'missing wage contribution',
        (l) => {
            l.earnings.find((e) => e.serial === 986).paidPensionContribution = null;
        },
    ],
    [
        'separate special insurance',
        (l) => {
            const e = l.earnings.find((e) => e.category === 'contractor');
            l.insurance.push(insurance(e, { category: e.category }));
        },
    ],
    [
        'owner ceiling exceeded',
        (l) => {
            l.earnings.find((e) => e.start === '2012-01-01').regular = 180 * 21700 + 1;
        },
    ],
])
    test(`phase 306 exact anchors reject ${label}`, () => {
        const l = exactMixedAbsenceCareer(2012);
        mutate(l);
        resetComposedService(l);
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
    });

test('phase 306 modern exact absence path remains out of scope', () => {
    const r = get(exactMixedAbsenceCareer(2021));
    assert.equal(composedMixedRegimePreparation(r, year(r, 2021)), undefined);
});

test('phase 306 exact absence disclosure and acceptance in mixed UI', async () => {
    const r = get(exactMixedAbsenceCareer(2018, 'preserved')),
        view = await renderPreview(r),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2018: vegyes keresetek feltételes számítása',
        );
    assert.ok(action);
    assert.match(previewText(view), /4 nap eltérés\. A közölt elismert szolgálati idő/);
    assert.match(previewText(view), /pontosan dátumozott, egyeztetett távolléti napokat/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /4 nap eltérés\. A közölt elismert szolgálati idő/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 306 single exact owner with a documented absence and multiple special families', () => {
    const y = 2012,
        l = exactMixedAbsenceCareer(y),
        a = l.earnings.find((e) => e.start === `${y}-01-01`),
        b = l.earnings.find((e) => e.serial === 986),
        i = l.insurance.find((i) => i.start === a.start),
        j = l.insurance.find((i) => i.start === b.start);
    a.end = b.end;
    a.regular += b.regular;
    a.paidPensionContribution += b.paidPensionContribution;
    i.end = j.end;
    i.recognisedDays += j.recognisedDays;
    l.earnings = l.earnings.filter((e) => e !== b);
    l.insurance = l.insurance.filter((e) => e !== j);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.row.days, 362);
    assert.equal(c.trace.salary, 3600000);
    assert.ok(c.scopes.some((s) => s.rule === 'distinct-wage-exact-absences'));
    assert.ok(!c.scopes.some((s) => s.rule === specialCrossRule));
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('phase 306 exact unidentified absence needs its own confirmation', () => {
    const y = 2012,
        l = exactMixedAbsenceCareer(y),
        a = l.earnings.find((e) => e.serial === 998);
    delete a.unpaidLeave;
    a.category = 'other';
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.trace.assumedUnidentifiedAbsenceDays, 2);
    const s = c.scopes.find((s) => s.rule === unknownRule);
    assert.ok(s);
    assert.equal(
        year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
        'unavailable',
    );
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('phase 306 preserved leave needs the full ordinary owner minimum', () => {
    const y = 2018,
        l = exactMixedAbsenceCareer(y, 'preserved'),
        w = l.earnings.find((e) => e.start === `${y}-01-01`);
    w.regular = 828000;
    w.paidPensionContribution = 82800;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.trace.recognitionPreservedLeaveDays, 4);
    w.regular--;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
});

test('phase 306 exact owner historical ceiling includes bonuses and rejects one forint excess', () => {
    const y = 2012,
        l = exactMixedAbsenceCareer(y),
        w = l.earnings.find((e) => e.start === `${y}-01-01`);
    w.bonus = 100000;
    w.regular = 180 * 21700 - w.bonus;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.row.bonus, 100000);
    assert.equal(c.row.capDays, 362);
    w.bonus++;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
});

// Phase 307: annual ceiling success does not establish a complete, eligible
// ordinary base for a shorter insurance owner. Preserve the original matrix;
// the contribution sensitivity variant is independently synthetic, not a
// correction to a registry record or an assertion of the actual settled base.
for (const [y, label, firstGross, reportedContribution, calendar, paid, annualGross, annualCap] of [
    [2011, 'wage/3600000/0', 3600000, 120000, 120, 115, 7400000, 7560000],
    [2011, 'cap/annual/-1', 3759999, 120000, 120, 115, 7559999, 7560000],
    [2011, 'cap/annual/0', 3760000, 120000, 120, 115, 7560000, 7560000],
    [2012, 'cap/annual/-1', 4368599, 180000, 182, 177, 7768599, 7768600],
    [2012, 'cap/annual/0', 4368600, 180000, 182, 177, 7768600, 7768600],
])
    test(`phase 307 ${y}/${label} annual and individual ceiling evidence`, () => {
        const { l } = Array.from(phase301EkhoCases()).find((x) => x.y === y && x.label === label);
        const first = l.earnings.find((w) => w.start === `${y}-01-01`),
            owner = l.insurance.find((i) => i.start === first.start);
        assert.equal(first.end, owner.end);
        assert.equal(days(owner.start, owner.end), calendar);
        const absenceDays = l.earnings
            .filter((a) => a.category === 'unpaid' && a.start >= owner.start && a.end <= owner.end)
            .reduce((n, a) => n + a.unpaidDays, 0);
        assert.equal(calendar - absenceDays, paid);
        assert.equal(first.regular, firstGross);
        assert.equal(first.paidPensionContribution, reportedContribution);
        const rawWindow = ordinaryDailyCeiling(y, calendar, 0, firstGross),
            paidWindow = ordinaryDailyCeiling(y, calendar, absenceDays, firstGross);
        assert.equal(rawWindow.withinCeiling, false);
        assert.equal(paidWindow.withinCeiling, false);
        assert.equal(paidWindow.ceiling, paid * mixedDailyCeiling(y));
        const r = get(l),
            copy = structuredClone(r),
            entry = year(r, y),
            old = phase301FrozenLegacyRow(y, label);
        assert.ok(old);
        assert.equal(frozenEkhoObservation(r, entry), undefined);
        assert.equal(old.regular + old.bonus - old.assumedEkhoBase * 0.61 + old.assumedEkhoBase, annualGross);
        assert.equal(old.days * mixedDailyCeiling(y), annualCap);
        assert.ok(annualGross <= annualCap);
        assert.equal(composedEkhoPreparation(r, entry), undefined);
        assert.equal(composedMixedRegimePreparation(r, entry), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        assert.deepEqual(r, copy);
        // The unchanged contribution was copied from the original low-gross
        // control. Neither a hypothetical uncapped 10% contribution nor a
        // hypothetical contribution at the owner's reduced ceiling supplies
        // evidence that the full reported gross is eligible for pension earnings.
        for (const amount of [Math.round(firstGross / 10), Math.round(paidWindow.ceiling / 10)]) {
            assert.notEqual(amount, reportedContribution);
            const alternative = structuredClone(l);
            alternative.earnings.find((w) => w.start === first.start).paidPensionContribution = amount;
            const q = get(alternative),
                e = year(q, y);
            assert.equal(composedEkhoPreparation(q, e), undefined);
            assert.equal(composedMixedRegimePreparation(q, e), undefined);
        }
    });

// Phase 308: audit arithmetic only. Full calendar year, ordinary non-exempt
// employment, complete pre-floor monthly contribution-bearing earnings.
// Do not distribute real annual money, infer payroll reporting conventions,
// or select an EKHO numerator from these hypothetical bounds.
const phase308Floors = {
    2020: [...Array(8).fill(0), ...Array(4).fill(48300)],
    2021: [48300, ...Array(11).fill(50220)],
};

function phase308FloorSensitivity(y, annual) {
    const floors = phase308Floors[y],
        total = floors.reduce((a, b) => a + b, 0);
    return { lower: Math.max(annual, total), upper: annual + total - Math.min(annual, ...floors) };
}

function phase308MonthlyBase(y, pay) {
    assert.equal(pay.length, 12);
    return pay.reduce((sum, n, k) => sum + Math.max(n, phase308Floors[y][k]), 0);
}

for (const [y, minimum, totalFloor, expected] of [
    [2020, 1932000, 193200, [600000, 793200]],
    [2021, 2002400, 600720, [600720, 1152420]],
])
    test(`phase 308 ${y} monthly floor sensitivity with identical annual pay`, () => {
        const floors = phase308Floors[y];
        assert.equal(
            floors.reduce((a, b) => a + b, 0),
            totalFloor,
        );
        assert.equal(wholeMonthService(`${y}-01-01`, `${y}-12-31`, 600000).minimumWageTotal, minimum);
        const bounds = phase308FloorSensitivity(y, 600000);
        assert.deepEqual([bounds.lower, bounds.upper], expected);
        const lower = y === 2020 ? Array(12).fill(50000) : [48300, ...Array(10).fill(50220), 49500];
        const upper = [600000, ...Array(11).fill(0)];
        for (const pay of [lower, upper])
            assert.equal(
                pay.reduce((a, b) => a + b, 0),
                600000,
            );
        assert.equal(phase308MonthlyBase(y, lower), bounds.lower);
        assert.equal(phase308MonthlyBase(y, upper), bounds.upper);
        // Even a full annual minimum does not prove that each month met its floor.
        const high = [minimum, ...Array(11).fill(0)];
        assert.ok(phase308MonthlyBase(y, high) > minimum);
        assert.deepEqual(
            ordinaryModernFloor(
                { start: `${y}-01-01`, end: `${y}-12-31` },
                days(`${y}-01-01`, `${y}-12-31`),
                minimum,
                true,
            ),
            { mode: 'assumed-no-monthly-uplift' },
        );
    });

test('phase 308 all twelve modern EKHO wage probes remain below ordinary full-service threshold even with maximal hypothetical uplift', () => {
    const baseline = JSON.parse(
        readFileSync(new URL('./fixtures/phase-301-ekho-observations.json', import.meta.url), 'utf8'),
    );
    const counts = { 2020: 0, 2021: 0 };
    for (const { y, label, l } of phase301EkhoCases()) {
        if (y < 2020 || !label.startsWith('wage/') || baseline.results[`${y}/${label}`].outcome !== 'legacy-only')
            continue;
        counts[y]++;
        const w = l.earnings.find((e) => e.start === `${y}-01-01` && e.category === 'employee');
        const r = get(l),
            entry = year(r, y),
            before = structuredClone(r);
        assert.equal(w.paidPensionContribution, 360000); // original stale synthetic contribution
        const annual = w.regular + w.bonus;
        const { lower, upper } = phase308FloorSensitivity(y, annual);
        const service = wholeMonthService(w.start, w.end, upper);
        assert.ok(lower <= upper && annual <= lower);
        assert.ok(upper < service.minimumWageTotal);
        assert.ok(service.amountDays < service.insuredDays); // hypothetical ordinary-only ratio
        assert.equal(composedEkhoPreparation(r, entry), undefined);
        assert.equal(composedMixedRegimePreparation(r, entry), undefined);
        assert.equal(frozenEkhoObservation(r, entry), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        assert.deepEqual(r, before);
    }
    assert.deepEqual(counts, { 2020: 6, 2021: 6 });
});

// Phase 311: removal of unsupported legacy-only estimates is deliberate.
// A positive reported contribution, a year-wide confirmation or an annual
// cap success is not a substitute for the composed service/ceiling screens.
for (const [y, label] of [
    [2011, 'wage/1/0'],
    [2011, 'wage/3600000/0'],
    [2012, 'cap/annual/0'],
    [2014, 'wage/600000/100000'],
    [2015, 'wage/1200000/100000'],
    [2017, 'wage/600000/0'],
    [2020, 'wage/1200000/0'],
    [2021, 'wage/1200000/100000'],
])
    test(`phase 311 unresolved legacy EKHO ${y}/${label}`, async () => {
        const { l } = Array.from(phase301EkhoCases()).find((x) => x.y === y && x.label === label);
        const r = get(l),
            entry = year(r, y),
            before = structuredClone(r);
        assert.ok(phase301FrozenLegacyRow(y, label));
        let reason;
        assert.equal(
            frozenEkhoObservation(r, entry, (x) => {
                reason = x;
            }),
            undefined,
        );
        assert.equal(reason, 'composed-evidence-unresolved');
        assert.equal(composedEkhoPreparation(r, entry), undefined);
        assert.equal(composedMixedRegimePreparation(r, entry), undefined);
        const probe = year(blockedYearProbe(r), y);
        assert.equal(probe.ekhoScenarioAvailable, false);
        assert.equal(probe.composedEkhoCheck, reason);
        if (y <= 2012) assert.equal(probe[`ekho${y}ScenarioCheck`], 'composed-evidence-unresolved');
        for (const a of [[y], { confirmations: [], legacyYears: [y] }, accepted(r, legacyAuditScope(r, y, 'ekho'))]) {
            assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
            assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
            assert.throws(() => privateMakFill(r, a), /Preparation unavailable/);
            assert.throws(() => privateModeComparison(r, a), /Comparison unavailable/);
        }
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        const view = await renderPreview(r);
        assert.equal(
            !!previewFind(
                view,
                (n) =>
                    n.tag === 'button' &&
                    ['EKHO feltételes számítása', `${y}: EKHO feltételes számítása`].includes(n.textContent),
            ),
            false,
        );
        assert.deepEqual(r, before);
    });

// Phase 312: retired acceptance cannot bypass scoped EKHO preparation.
for (const y of [2012, 2013, 2014, 2021])
    test(`phase 312 EKHO ${y} scoped private comparison and retired acceptance`, async () => {
        const r = get(
            y === 2012
                ? cappedEkhoCareer()
                : y === 2013
                  ? ekhoLeaveCareer()
                  : y === 2014
                    ? overlappingEkhoCareer()
                    : ekhoCareer(y),
        );
        const e = year(r, y),
            c = composedEkhoPreparation(r, e);
        assert.ok(c);
        assertRetiredEkhoAcceptance(r, y);
        const a = accepted(r, ...c.scopes),
            report = privateModeComparison(r, a);
        assert.deepEqual(report.confirmedYears, [y]);
        assert.deepEqual(report.makForm.ekhoYears, [y]);
        assert.equal(report.makForm.status, 'not-supported-by-private-helper');
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(report.simplified.final, result.result.simplified.final);
        assert.equal(report.detailed.final, result.result.detailed.calculation.final);
        assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
        const old = accepted(r, legacyAuditScope(r, y, 'ekho')).confirmations[0];
        for (const extra of [old, a.confirmations[0]])
            assert.throws(
                () => privateModeComparison(r, { confirmations: [...a.confirmations, extra] }),
                /Unmatched confirmation/,
            );
        for (const scope of c.scopes)
            assert.equal(
                year(
                    prepareSimplifiedPdf(
                        r,
                        accepted(r, ...c.scopes.filter((s) => s !== scope), legacyAuditScope(r, y, 'ekho')),
                    ),
                    y,
                ).status,
                'unavailable',
                scope.rule,
            );
        const view = await renderPreview(r);
        assert.ok(!previewFind(view, (n) => n.tag === 'button' && n.textContent === 'EKHO feltételes számítása'));
        assert.ok(previewFind(view, (n) => n.tag === 'button' && n.textContent === `${y}: EKHO feltételes számítása`));
    });

// The final service gate recognises distinct mixed-category 2020 overlaps
// even without EKHO in that year. A later monthly EKHO proposal may coexist
// with that proof without extending the non-monthly EKHO eligibility guard.
test('phase 313 monthly EKHO after reconciled mixed 2020 overlap without EKHO', () => {
    const l = independentMixedCareer(2020, ['contractor', 'casual-employment']);
    moveMixedPair(l, 'contractor', '2020-06-01', '2020-06-30', 400000);
    moveMixedPair(l, 'casual-employment', '2020-06-15', '2020-06-16');
    resetEkhoUniqueService(l);
    const control = get(l),
        original = composedMixedRegimePreparation(control, year(control, 2020));
    assert.ok(original);
    const jan = wage(2021, { serial: 201, end: '2021-01-31', regular: 278180, paidPensionContribution: 51463 });
    const feb = wage(2021, {
        serial: 202,
        start: '2021-02-01',
        end: '2021-02-28',
        regular: 41920,
        paidPensionContribution: 7755,
    });
    const e = wage(2021, {
        serial: 203,
        start: feb.start,
        end: feb.start,
        category: 'ekho',
        ekhoEvidence: true,
        regular: null,
        contributionBase: 1000000,
        paidPensionContribution: 39000,
    });
    l.earnings = l.earnings.filter((w) => !w.start.startsWith('2021'));
    l.earnings.push(jan, feb, e);
    l.insurance = l.insurance.filter((i) => !i.start.startsWith('2021'));
    l.insurance.push(insurance({ ...jan, end: feb.end }));
    resetEkhoUniqueService(l);
    const r = get(l),
        mixed = composedMixedRegimePreparation(r, year(r, 2020)),
        ekho = composedEkhoPreparation(r, year(r, 2021));
    assert.deepEqual(mixed, original);
    assert.ok(ekho);
    assert.equal(ekho.trace.monthlyFloor.adjustment, 8300);
    const a = accepted(r, ...mixed.scopes, ...ekho.scopes),
        p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, r.recognisedDays);
    assert.deepEqual(year(p, 2020).row, mixed.row);
    assert.deepEqual(year(p, 2021).row, ekho.row);
    assert.equal(estimatePdfComparison(r, a).status, 'calculated');
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    assert.equal(
        estimatePdfComparison(
            r,
            accepted(r, ...mixed.scopes.filter((s) => s.rule !== 'mixed-regime-overlap-paid'), ...ekho.scopes),
        ).status,
        'unavailable',
    );
});
