import test from 'node:test';
import assert from 'node:assert/strict';
import { career, wage, insurance, get, PreviewElement, previewFind, previewText } from './pdf-estimate-fixtures.mjs';
import { efoBenefitResidualChecks, taxableUnemploymentEfoDraft } from '../dist/pdf/efo-benefit-probe.js';
import { taxableUnemploymentEfoNettingReferences } from '../dist/pdf/efo-benefit-netting-reference.js';
import { confirmPreparationAssumption, missingPreparationAssumptions } from '../dist/pdf/preparation-contracts.js';
import {
    prepareSimplifiedPdf,
    estimatePdfComparison,
    estimateSupplementedPdf,
} from '../dist/pdf/simplified-estimate.js';
import { coverageAudit, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { renderBaseline } from '../dist/pdf/review-ui.js';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';

// Independently invented dates, amounts and geometry; no authentic PDF data.
function layout() {
    const a = wage(2020, {
        serial: 91,
        start: '2020-01-01',
        end: '2020-03-31',
        regular: 780000,
        paidPensionContribution: 78000,
    });
    const extra = wage(2020, {
        serial: 92,
        start: '2020-03-01',
        end: '2020-03-15',
        regular: 50000,
        paidPensionContribution: 5000,
    });
    const b = wage(2020, {
        serial: 93,
        start: '2020-04-01',
        end: '2020-05-31',
        category: 'conditional-benefit',
        benefitKind: 'jobseekerAllowance',
        regular: null,
        contributionBase: 180000,
        paidPensionContribution: 18000,
    });
    const c = wage(2020, {
        serial: 94,
        start: '2020-06-01',
        end: '2020-12-31',
        regular: 2000000,
        paidPensionContribution: 200000,
    });
    const absent = wage(2020, {
        serial: 95,
        start: '2020-08-03',
        end: '2020-08-07',
        category: 'unpaid',
        sicknessBenefit: true,
        regular: null,
        unpaidDays: 5,
    });
    const efo = (serial, start, end, base) =>
        wage(2020, {
            serial,
            start,
            end,
            category: 'casual-employment',
            casualEmploymentEvidence: true,
            regular: null,
            contributionBase: base,
            paidPensionContribution: base / 10,
        });
    const earnings = [
        a,
        extra,
        b,
        c,
        absent,
        efo(96, '2020-02-01', '2020-02-02', 2740),
        efo(97, '2020-04-10', '2020-04-10', 2740),
        efo(98, '2020-07-01', '2020-07-01', 1370),
    ];
    const l = career();
    l.earnings = l.earnings.filter((r) => !r.start.startsWith('2020')).concat(earnings);
    l.insurance = l.insurance
        .filter((r) => !r.start.startsWith('2020'))
        .concat([
            insurance(a),
            insurance(b, { category: 'conditional-benefit', benefitKind: 'jobseekerAllowance' }),
            insurance(c),
        ]);
    return l;
}
const examine = (l) => efoBenefitResidualChecks(get(l), 2020);
const find = (l, serial) => l.earnings.find((r) => r.serial === serial && r.start.startsWith('2020'));

test('mixed EFO benefit diagnostic separates wages, benefit, and EFO containment', () => {
    const r = get(layout()),
        before = structuredClone(r),
        c = efoBenefitResidualChecks(r, 2020);
    assert.equal(c.status, 'compared');
    assert.equal(c.allRowsContained, true);
    assert.equal(c.compatibleOwners, true);
    assert.equal(c.wageAbsenceGroup, 'available');
    assert.equal(c.combinedWageMinimum, true);
    assert.deepEqual(
        c.efoChecks.map((x) => x.calendarLocation),
        ['ordinary', 'benefit', 'ordinary'],
    );
    assert.ok(
        c.efoChecks.every(
            (x) =>
                x.baseReferenceMatch &&
                x.theoreticalContributionMatch &&
                x.monetaryComponentAvailable &&
                !x.overlapsReportedAbsence,
        ),
    );
    assert.equal(c.efoIntervalsDisjoint, true);
    assert.deepEqual(c.benefitChecks, [
        {
            insuranceLabel: 'jobseekerAllowance',
            earningsLabels: ['jobseekerAllowance'],
            matchingSupportedLabels: true,
            exactCoverage: true,
            baseOnlyFields: true,
            positiveBases: true,
            tenPercentContributionReference: true,
            containsEfo: true,
        },
    ]);
    assert.equal(c.benefitEfoDayRule, 'not-established');
    const { residualYears, ...summary } = residualBlockerAudit(r);
    assert.deepEqual(summary, coverageAudit(r));
    assert.equal(summary.allExistingScenarios.status, 'unavailable');
    assert.deepEqual(residualYears.find((y) => y.year === 2020).efoBenefitChecks, c);
    assert.deepEqual(
        annualProposalInventory(
            r,
            r.years.find((y) => y.year === 2020),
        ).all(),
        [],
    );
    assert.deepEqual(r, before);
    assert.doesNotMatch(JSON.stringify(c), /\d|"page"|"serial"|"sources"|"trace"|"row"/);
});
test('unidentified benefit remains distinct from explicit matching classification', () => {
    const l = layout();
    delete find(l, 93).benefitKind;
    delete l.insurance.find((i) => i.serial === 93).benefitKind;
    const c = examine(l);
    assert.equal(c.benefitChecks[0].insuranceLabel, 'unidentified');
    assert.equal(c.benefitChecks[0].matchingSupportedLabels, false);
});
test('conflicting benefit labels fail the classification check', () => {
    const l = layout();
    find(l, 93).benefitKind = 'gyes';
    assert.equal(examine(l).benefitChecks[0].matchingSupportedLabels, false);
});
test('partial benefit coverage remains independent of monetary field shape', () => {
    const l = layout();
    find(l, 93).end = '2020-05-30';
    const c = examine(l);
    assert.equal(c.benefitChecks[0].exactCoverage, false);
    assert.equal(c.benefitChecks[0].baseOnlyFields, true);
});
test('zero benefit base does not corroborate payment', () => {
    const l = layout();
    find(l, 93).contributionBase = 0;
    assert.equal(examine(l).benefitChecks[0].positiveBases, false);
});
test('EFO arithmetic discrepancy does not affect the independent wage screen', () => {
    const l = layout();
    find(l, 97).paidPensionContribution++;
    const c = examine(l);
    assert.equal(c.efoChecks[1].baseReferenceMatch, true);
    assert.equal(c.efoChecks[1].theoreticalContributionMatch, false);
    assert.equal(c.efoChecks[1].monetaryComponentAvailable, false);
    assert.equal(c.wageAbsenceGroup, 'available');
});
test('invalid EFO base can still match theoretical contribution', () => {
    const l = layout();
    Object.assign(find(l, 97), { contributionBase: 3000, paidPensionContribution: 300 });
    const c = examine(l);
    assert.equal(c.efoChecks[1].baseReferenceMatch, false);
    assert.equal(c.efoChecks[1].theoreticalContributionMatch, true);
    assert.equal(c.efoChecks[1].monetaryComponentAvailable, false);
});
test('EFO crossing boundary is not contained even with matching base', () => {
    const l = layout();
    Object.assign(find(l, 97), { start: '2020-03-31', end: '2020-04-01' });
    const c = examine(l);
    assert.equal(c.allRowsContained, false);
    assert.equal(c.efoChecks[1].calendarLocation, 'cross-boundary');
    assert.equal(c.efoChecks[1].monetaryComponentAvailable, true);
});
test('EFO overlapping sickness is not treated as an ordinary paid day', () => {
    const l = layout();
    Object.assign(find(l, 98), { start: '2020-08-04', end: '2020-08-04' });
    const c = examine(l);
    assert.equal(c.efoChecks[2].overlapsReportedAbsence, true);
    assert.equal(c.benefitEfoDayRule, 'not-established');
});
test('overlapping EFO dates are independently detected', () => {
    const l = layout();
    Object.assign(find(l, 98), { start: '2020-02-01', end: '2020-02-01' });
    assert.equal(examine(l).efoIntervalsDisjoint, false);
});
test('negative monetary cells and impossible dates cannot pass source screen', () => {
    const l = layout();
    find(l, 97).paidPensionContribution = -1;
    assert.equal(examine(l).status, 'source-unresolved');
    const m = layout();
    find(m, 97).start = '2020-02-30';
    assert.equal(examine(m).status, 'source-unresolved');
});
test('sickness requires compatible owner', () => {
    const l = layout();
    Object.assign(find(l, 95), { start: '2020-04-03', end: '2020-04-07' });
    const c = examine(l);
    assert.equal(c.compatibleOwners, false);
    assert.equal(c.wageAbsenceGroup, 'unresolved');
});
test('no diagnostic for an unrelated year or absence of benefit or EFO', () => {
    assert.equal(efoBenefitResidualChecks(get(layout()), 2019), undefined);
    assert.equal(examine(career()), undefined);
});

function taxableLayout() {
    const l = layout();
    find(l, 93).benefitKind = 'taxableUnemploymentBenefit';
    l.insurance.find((i) => i.serial === 93).benefitKind = 'taxableUnemploymentBenefit';
    return l;
}
test('taxable unemployment EFO draft accounts for every cell without selecting a divisor', () => {
    const r = get(taxableLayout()),
        before = structuredClone(r),
        draft = taxableUnemploymentEfoDraft(r, 2020);
    assert.ok(draft);
    assert.equal(draft.status, 'research-only');
    assert.equal(draft.ledger.cells.length, 56);
    assert.equal(draft.ordinaryGross, 2830000);
    assert.equal(draft.efoBase, 6850);
    assert.equal(draft.benefitEfoBase, 2740);
    assert.equal(draft.recognisedDays, 366);
    assert.equal(draft.benefitDays, 61);
    assert.equal(draft.ordinaryDays, 300);
    assert.equal(draft.benefitEfoDays, 1);
    assert.deepEqual(draft.divisorReferences, { ordinaryOnly: 300, ordinaryPlusBenefitEfo: 301 });
    assert.equal(draft.excludedBenefitBase, 180000);
    assert.equal(draft.ledger.totals.regular, 2836850);
    assert.equal(draft.ledger.totals.deduction, 0);
    const { residualYears, ...summary } = residualBlockerAudit(r);
    assert.deepEqual(summary, coverageAudit(r));
    assert.equal(summary.allExistingScenarios.status, 'calculated');
    assert.equal(summary.allExistingScenarios.unverifiedBenefitEfoDivisorCount, 1);
    assert.equal(
        residualYears.some((y) => y.year === 2020),
        false,
    );
    const c = efoBenefitResidualChecks(r, 2020);
    assert.equal(c.benefitChecks[0].matchingSupportedLabels, false);
    assert.equal(c.benefitEfoDayRule, 'not-established');
    assert.doesNotMatch(JSON.stringify(c), /\d|"page"|"serial"|"sources"|"ledger"|"ordinaryDays"/);
    assert.deepEqual(
        annualProposalInventory(
            r,
            r.years.find((y) => y.year === 2020),
        )
            .all()
            .map((p) => p.kind),
        ['taxableUnemploymentEfo'],
    );
    assert.deepEqual(r, before);
});
for (const [label, mutate] of [
    [
        'conflicting category',
        (l) => {
            find(l, 93).benefitKind = 'jobseekerAllowance';
        },
    ],
    [
        'missing benefit days',
        (l) => {
            find(l, 93).end = '2020-05-30';
        },
    ],
    [
        'unexpected benefit money',
        (l) => {
            find(l, 93).bonus = 1;
        },
    ],
    [
        'wrong benefit contribution',
        (l) => {
            find(l, 93).paidPensionContribution++;
        },
    ],
    [
        'wrong EFO contribution',
        (l) => {
            find(l, 97).paidPensionContribution++;
        },
    ],
    [
        'cross-boundary EFO',
        (l) => {
            Object.assign(find(l, 97), { start: '2020-03-31', end: '2020-04-01' });
        },
    ],
    [
        'EFO in absence',
        (l) => {
            Object.assign(find(l, 98), { start: '2020-08-04', end: '2020-08-04' });
        },
    ],
    [
        'duplicate reference',
        (l) => {
            find(l, 97).serial = 96;
        },
    ],
    [
        'no benefit EFO',
        (l) => {
            Object.assign(find(l, 97), { start: '2020-02-05', end: '2020-02-05' });
        },
    ],
    [
        'partial recognition',
        (l) => {
            l.insurance.find((i) => i.serial === 93).recognisedDays--;
        },
    ],
])
    test(`taxable unemployment draft rejects ${label}`, () => {
        const l = taxableLayout();
        mutate(l);
        assert.equal(taxableUnemploymentEfoDraft(get(l), 2020), undefined);
    });

const references = (l) => taxableUnemploymentEfoNettingReferences(get(l), 2020);
test('all three references keep ordinary money and EFO, and count included benefit EFO days only once', () => {
    const r = get(taxableLayout()),
        before = structuredClone(r),
        d = taxableUnemploymentEfoNettingReferences(r, 2020);
    assert.ok(d);
    assert.equal(d.status, 'research-only');
    assert.equal(d.favourableDecision, 'not-established');
    const a = d.ordinaryOnly,
        b = d.ordinaryPlusBenefitEfo,
        c = d.included;
    assert.deepEqual([a.days, b.days, c.days], [300, 301, 361]);
    assert.equal(d.recognisedDays, 366);
    assert.equal(a.eligibleGross, 2836850);
    assert.equal(b.eligibleGross, a.eligibleGross);
    assert.equal(c.eligibleGross, 3016850);
    assert.equal(a.regularAfterContributions, 2312033);
    assert.equal(b.regularAfterContributions, a.regularAfterContributions);
    assert.equal(c.benefitAfterContributions, 162000);
    assert.equal(c.regularAfterContributions, 2474033);
    assert.equal(d.includedLedger.cells.length, 56);
    assert.equal(d.includedLedger.totals.deduction, 0);
    assert.equal(d.includedLedger.cells.filter((x) => x.role === 'excluded').length, 0);
    assert.equal(
        d.includedLedger.cells.filter((x) => x.source.field === 'paidPensionContribution' && x.role === 'corroborating')
            .length,
        7,
    );
    assert.equal(a.net, a.regularAfterContributions - a.tax);
    assert.equal(b.net, b.regularAfterContributions - b.tax);
    assert.equal(c.net, c.regularAfterContributions - c.tax);
    // Independent 2020 flat-tax reference, rounded at the same annual stages.
    const tax = (after, days) => Math.round((Math.round(Math.round((after * 366) / days) * 0.15) * days) / 366);
    for (const n of [a, b, c])
        assert.equal(n.tax, tax(n.regularAfterContributions + n.bonusAfterContributions, n.days));
    assert.deepEqual(r, before);
});
test('bonus accounting survives all references and uses one annual tax stage', () => {
    const l = taxableLayout();
    find(l, 92).bonus = 12345;
    const d = references(l);
    assert.ok(d);
    assert.equal(d.includedLedger.totals.bonus, 12345);
    for (const n of [d.ordinaryOnly, d.ordinaryPlusBenefitEfo, d.included]) {
        assert.equal(n.bonusAfterContributions, 10061);
        const after = n.regularAfterContributions + n.bonusAfterContributions;
        assert.equal(n.net, after - n.tax);
        assert.equal(
            n.tax,
            Math.round(
                (Math.round(
                    (Math.round((n.regularAfterContributions * 366) / n.days) + n.bonusAfterContributions) * 0.15,
                ) *
                    n.days) /
                    366,
            ),
        );
    }
});
test('split benefit coverage aggregates its contribution reference only once', () => {
    const l = taxableLayout(),
        b = find(l, 93);
    const original = { ...b };
    Object.assign(b, { end: '2020-04-30', contributionBase: 90004, paidPensionContribution: 9000 });
    l.earnings.push({
        ...original,
        serial: 99,
        start: '2020-05-01',
        contributionBase: 89996,
        paidPensionContribution: 9000,
    });
    const d = references(l);
    assert.ok(d);
    assert.equal(d.included.benefitAfterContributions, 162000);
    assert.equal(d.included.days, 361);
    assert.equal(d.includedLedger.cells.length, 63);
    assert.deepEqual(d.included, references(taxableLayout()).included);
});
test('additional EFO inside benefit adds only its own previously excluded divisor day', () => {
    const l = taxableLayout();
    l.earnings.push({ ...find(l, 97), serial: 99, start: '2020-04-11', end: '2020-04-11' });
    const d = references(l);
    assert.ok(d);
    assert.deepEqual([d.ordinaryOnly.days, d.ordinaryPlusBenefitEfo.days, d.included.days], [300, 302, 361]);
    assert.equal(d.recognisedDays, 366);
    assert.equal(d.included.eligibleGross, 3019590);
});
test('prospective scope requirements preserve the exact wage, absence and floor sources but authorize nothing', () => {
    const r = get(taxableLayout()),
        d = taxableUnemploymentEfoNettingReferences(r, 2020);
    assert.ok(d);
    assert.equal(d.monthlyFloorAssumed, true);
    const floor = d.scopes.find((s) => s.rule === 'composed-efo-ordinary-floor');
    assert.ok(floor);
    assert.deepEqual(
        floor.sources.map((s) => [s.table, s.serial]),
        [
            ['insurance', 94],
            ['earnings', 94],
            ['earnings', 95],
        ],
    );
    assert.ok(d.scopes.some((s) => s.rule === 'taxable-unemployment-efo-research' && s.sources.length === 11));
    assert.deepEqual(missingPreparationAssumptions(r, d.scopes, { confirmations: [] }), d.scopes);
    const acceptance = { confirmations: d.scopes.map((s) => confirmPreparationAssumption(r, s)) };
    assert.deepEqual(missingPreparationAssumptions(r, d.scopes, acceptance), []);
    assert.equal(prepareSimplifiedPdf(r, acceptance).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, acceptance).status, 'unavailable');
    assert.deepEqual(
        annualProposalInventory(
            r,
            r.years.find((y) => y.year === 2020),
        )
            .all()
            .map((p) => p.kind),
        ['taxableUnemploymentEfo'],
    );
    const other = get(taxableLayout());
    assert.deepEqual(missingPreparationAssumptions(other, d.scopes, acceptance), d.scopes);
});
for (const [label, mutate] of [
    [
        'conflicting category',
        (l) => {
            find(l, 93).benefitKind = 'jobseekerAllowance';
        },
    ],
    [
        'incomplete benefit coverage',
        (l) => {
            find(l, 93).end = '2020-05-30';
        },
    ],
    [
        'wrong theoretical contribution',
        (l) => {
            find(l, 97).paidPensionContribution++;
        },
    ],
    [
        'overlapping absence',
        (l) => {
            Object.assign(find(l, 98), { start: '2020-08-04', end: '2020-08-04' });
        },
    ],
    [
        'missing earnings source',
        (l) => {
            l.earnings = l.earnings.filter((r) => r !== find(l, 94));
        },
    ],
    [
        'structural issue',
        (l) => {
            l.issues.push({ code: 'unanchored-cell', page: 2 });
        },
    ],
])
    test(`netting references reject ${label}`, () => {
        const l = taxableLayout();
        mutate(l);
        assert.equal(references(l), undefined);
    });
test('research netting references do not extrapolate the income year or award year', () => {
    const r = get(taxableLayout());
    assert.equal(taxableUnemploymentEfoNettingReferences(r, 2019), undefined);
    assert.equal(taxableUnemploymentEfoNettingReferences({ ...r, start: '2027-01-01' }, 2020), undefined);
});

const proposal = (r) =>
    annualProposalInventory(
        r,
        r.years.find((y) => y.year === 2020),
    ).get('taxableUnemploymentEfo');
const accepted = (r, scopes = proposal(r).scopes) => ({
    confirmations: scopes.map((s) => confirmPreparationAssumption(r, s)),
});

test('scoped retained-EFO-day research alternative preserves netting and full service', () => {
    const r = get(taxableLayout()),
        before = structuredClone(r),
        p = proposal(r);
    assert.ok(p);
    assert.ok(p.scopes.some((s) => s.rule === 'taxable-unemployment-efo-retained-days' && s.sources.length === 11));
    assert.ok(!p.scopes.some((s) => s.rule === 'taxable-unemployment-efo-research'));
    const ref = taxableUnemploymentEfoNettingReferences(r, 2020).ordinaryPlusBenefitEfo;
    const a = accepted(r),
        prepared = prepareSimplifiedPdf(r, a);
    assert.equal(prepared.status, 'prepared');
    const y = prepared.years.find((y) => y.year === 2020);
    assert.equal(y.status, 'taxable-unemployment-efo-scenario');
    assert.equal(y.trace.ledger.cells.length, 56);
    assert.equal(y.row.days, 301);
    assert.equal(y.trace.divisorHypothesis, 'retain-benefit-efo-days');
    assert.equal(y.contributionFloorUnresolved, true);
    assert.equal(prepared.input.serviceDays, 7305);
    assert.equal(prepared.input.amountServiceDays, 7305);
    const e = estimatePdfComparison(r, a);
    assert.equal(e.status, 'calculated');
    assert.deepEqual(
        e.result.simplified.annual.find((y) => y.year === 2020),
        { ...ref, supplementDates: [] },
    );
    assert.equal(e.result.detailed.status, 'conditional-calculated');
    assert.deepEqual(
        e.result.detailed.calculation.annual.find((y) => y.year === 2020),
        { ...ref, supplementDates: [] },
    );
    assert.deepEqual(e.result.detailed.deferredBenefitYears, [2020]);
    assert.equal(e.result.detailed.benefitUpperBound, null);
    for (const mode of ['simplified', 'detailed'])
        assert.deepEqual(e.qualifications[mode], [
            'conditional-assumptions',
            'unverified-benefit-efo-divisor',
            'deferred-favourable-calculation',
        ]);
    assert.throws(() => privateMakFill(r, a), /EFO benefit research scenario not independently verified/);
    assert.throws(() => privateModeComparison(r, a), /Unmatched confirmation/);
    assert.deepEqual(r, before);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
});

test('every active scope required; old research scope and foreign or copied tokens do not authorize preparation', () => {
    const r = get(taxableLayout()),
        p = proposal(r),
        a = accepted(r);
    for (let i = 0; i < p.scopes.length; i++)
        assert.equal(
            estimatePdfComparison(
                r,
                accepted(
                    r,
                    p.scopes.filter((_, k) => k !== i),
                ),
            ).status,
            'unavailable',
        );
    assert.equal(
        estimatePdfComparison(r, accepted(r, taxableUnemploymentEfoDraft(r, 2020).scopes)).status,
        'unavailable',
    );
    assert.equal(estimatePdfComparison(r, { confirmations: p.scopes }).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, structuredClone(a)).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, accepted(get(taxableLayout()), p.scopes)).status, 'unavailable');
});

test('UI discloses hypothesis and accepts individual/grouped scopes; reset removes result', () => {
    const r = get(taxableLayout()),
        previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        for (const predicate of [
            (n) => n.tag === 'button' && n.textContent === '2020: EFO és munkanélküli ellátás – kutatási számítás',
            (n) => n.className === 'primary pdf-scenario-primary',
        ]) {
            const view = renderBaseline(r);
            assert.equal(
                previewFind(view, (n) => n.className === 'amount'),
                undefined,
            );
            assert.match(previewText(view), /A havi járulékalap-emelés hiánya külön feltételezés/);
            const b = previewFind(view, predicate);
            assert.ok(b);
            b.click();
            const result = view.replacement;
            assert.ok(result);
            assert.ok(previewFind(result, (n) => n.className === 'amount'));
            assert.match(previewText(result), /Nem igazolt EFO-osztónapok és ellátáskizárás \(2020\)/);
            assert.match(previewText(result), /Kedvezőbb ellátásszámítás ebben a változatban nem történt/);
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
        }
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('supplemented earnings preserve the EFO research qualifications and original calculation', () => {
    const r = get(taxableLayout()),
        a = accepted(r),
        e = estimatePdfComparison(r, a);
    const s = estimateSupplementedPdf(r, [{ from: '2026-02', to: '2026-04', monthlyGross: 420000, dailyHours: 8 }], a);
    assert.deepEqual(s.qualifications, {
        ...e.qualifications,
        history: 'reported-history-with-supplement',
        uncoveredAfterStatementDays: 245,
    });
    assert.deepEqual(estimatePdfComparison(r, a), e);
});

test('coverage counts the EFO research alternative even with an independent unresolved year', () => {
    const l = taxableLayout();
    l.earnings.find((e) => e.start === '2019-01-01').category = 'other';
    const r = get(l),
        { residualYears, ...summary } = residualBlockerAudit(r);
    assert.deepEqual(summary, coverageAudit(r));
    assert.equal(summary.allExistingScenarios.status, 'unavailable');
    assert.equal(summary.allExistingScenarios.unverifiedBenefitEfoDivisorCount, 1);
    assert.deepEqual(
        residualYears.map((y) => y.year),
        [2019],
    );
    assert.equal(summary.newlyPreparedYearCount, 1);
    assert.doesNotMatch(JSON.stringify(summary), /2836850|180000|"(?:page|serial|scopes|payload|ledger)":/);
});
