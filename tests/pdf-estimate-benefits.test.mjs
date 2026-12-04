import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareSimplifiedPdf, estimateSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { days, get, gyesCareer, insurance, wage, withheld, year } from './pdf-estimate-fixtures.mjs';

test('isolated 2024 GYES is a documented exclusion from baseline, not a missing or zero-income source record', () => {
    const r = get(gyesCareer()),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.deepEqual(year(p, 2024), {
        year: 2024,
        status: 'benefit-baseline',
        trace: { kind: 'gyes', year: 2024, gross: 342000, days: 366 },
    });
    assert.ok(p.assumptions.includes('isolated-benefit'));
    assert.equal(p.input.earnings.length, 19);
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(year(r, 2024).candidate, null);
    assert.ok(year(r, 2024).issues.includes('conditional-benefit'));
    const baseline = estimateSimplifiedPdf(r),
        comparison = estimatePdfComparison(r);
    assert.equal(baseline.status, 'calculated');
    assert.equal(baseline.result.detailed.status, 'not-prepared');
    assert.deepEqual(comparison.result.simplified, baseline.result.simplified);
    assert.equal(baseline.result.simplified.days, 6939);
    assert.equal(baseline.result.simplified.final, 281700);
    const d = comparison.result.detailed;
    assert.equal(d.status, 'favourable-calculated');
    assert.equal(d.years.length, 19);
    assert.ok(d.years.every((y) => y.status === 'simplified'));
    const c = d.comparison;
    assert.equal(c.netting.net, 307800);
    assert.equal(c.netting.pensionContribution, 34200);
    assert.equal(c.netting.tax, 0);
    assert.equal(c.included.final, 270280);
    assert.equal(c.included.days, 7305);
    assert.equal(c.excluded.final, 281700);
    assert.equal(c.excluded.days, 6939);
    assert.equal(c.preferred, 'excluded');
    assert.equal(c.included.serviceYears, c.excluded.serviceYears);
    assert.equal(d.difference, 0);
    assert.deepEqual(r, copy);
});

test('the higher inclusion alternative is selected when the fictional common earnings are sufficiently low', () => {
    const l = gyesCareer();
    for (const e of l.earnings) if (e.category === 'employee') e.regular = 10000;
    // Retain the low earnings counterexample, but supply earlier recognised
    // service so the assumed reduction does not leave fewer than 15 amount-years.
    const old = insurance(wage(1978, { serial: 99, end: '1987-12-31' }));
    l.insurance.push(old);
    const total = 7305 + old.recognisedDays;
    l.serviceStatements = [{ start: old.start, end: '2025-12-31', years: Math.floor(total / 365), days: total % 365 }];
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    const d = e.result.detailed;
    assert.equal(d.status, 'favourable-calculated');
    assert.equal(d.comparison.preferred, 'included');
    assert.ok(d.difference > 0);
    assert.equal(d.difference, d.comparison.included.final - e.result.simplified.final);
});

for (const y of [2021, 2025])
    test(`isolated full-year GYES supported boundary ${y}`, () => {
        const e = estimatePdfComparison(get(gyesCareer(y)));
        assert.equal(e.status, 'calculated');
        assert.equal(e.result.detailed.status, 'favourable-calculated');
        assert.equal(e.result.detailed.comparison.netting.days, 365);
    });

for (const y of [2020, 2019])
    test(`GYES outside new automatic scope ${y} is not silently omitted`, () =>
        withheld(get(gyesCareer(y)), 'unresolved-years'));

for (const [name, mutate] of [
    ['coarse benefit hint only', (l) => delete l.earnings[18].benefitKind],
    ['missing insurance hint', (l) => delete l.insurance[18].benefitKind],
    ['no reported base', (l) => (l.earnings[18].contributionBase = null)],
    ['zero base', (l) => (l.earnings[18].contributionBase = 0)],
    ['salary as well as base', (l) => (l.earnings[18].regular = 10000)],
    ['bonus as well as base', (l) => (l.earnings[18].bonus = 1)],
    ['absence in benefit row', (l) => (l.earnings[18].unpaidDays = 1)],
    [
        'partial benefit dates',
        (l) => {
            l.earnings[18].end = l.insurance[18].end = '2024-12-30';
            l.insurance[18].recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    [
        'partial recognition',
        (l) => {
            l.insurance[18].recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    ['another benefit earnings record', (l) => l.earnings.push({ ...l.earnings[18], serial: 99 })],
    ['another ordinary earnings record', (l) => l.earnings.push(wage(2024, { serial: 99 }))],
    ['insurance evidence of concurrent employment', (l) => l.insurance.push(insurance(wage(2024, { serial: 99 })))],
])
    test(`GYES preparation refuses ${name}`, () => {
        const l = gyesCareer();
        mutate(l);
        withheld(get(l), 'unresolved-years');
    });

test('multiple isolated full-year GYES rows keep the simplified calculation, not arbitrary subset optimisation', () => {
    const l = gyesCareer();
    const other = gyesCareer(2023);
    l.earnings[17] = other.earnings[17];
    l.insurance[17] = other.insurance[17];
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'favourable-unavailable');
    assert.equal(e.result.simplified.days, 6574);
    assert.equal(e.years.filter((y) => y.status === 'benefit-baseline').length, 2);
});

test('excluded branch must have sufficient earnings coverage without invented supplementation', () => {
    const l = gyesCareer();
    l.earnings = l.earnings.filter((w) => w.start >= '2017-01-01');
    l.insurance = l.insurance.filter((w) => w.start >= '2017-01-01');
    const old = {
        page: 1,
        serial: 99,
        start: '1970-01-01',
        end: '1987-12-31',
        category: 'employee',
        recognisedDays: days('1970-01-01', '1987-12-31'),
    };
    l.insurance.push(old);
    const service = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    l.serviceStatements = [
        { start: old.start, end: '2025-12-31', years: Math.floor(service / 365), days: service % 365 },
    ];
    withheld(get(l), 'insufficient-coverage');
});

test('mandate refinement is included in both detailed GYES alternatives', () => {
    const l = gyesCareer();
    Object.assign(l.earnings[13], { category: 'contractor', regular: null, contributionBase: 6000000 });
    l.insurance[13].category = 'contractor';
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    const d = e.result.detailed;
    assert.equal(d.status, 'favourable-calculated');
    assert.equal(d.years.find((y) => y.year === 2019).row.assumedMandateBase, 6000000);
    assert.equal(
        d.comparison.commonAnnual.find((y) => y.year === 2019).assumedMandateContribution.contributions,
        1020000,
    );
    assert.equal(d.comparison.preferred, 'excluded');
    assert.equal(d.difference, d.comparison.excluded.final - e.result.simplified.final);
    assert.ok(d.difference > 0);
});

function modernBenefitCareer(kind, y = 2024, span = undefined, gross = 342000) {
    const l = gyesCareer(y),
        e = l.earnings.find((r) => r.start === `${y}-01-01`),
        i = l.insurance.find((r) => r.start === e.start);
    e.benefitKind = i.benefitKind = kind;
    e.contributionBase = gross;
    if (span !== undefined) {
        const end = new Date(Date.UTC(y, 0, span)).toISOString().slice(0, 10);
        e.end = i.end = end;
        i.recognisedDays = span;
        const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
        Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    }
    return l;
}

for (const [kind, y, span, gross, net, tax] of [
    ['gyet', 2021, undefined, 342000, 307800, 0],
    ['gyet', 2025, undefined, 342000, 307800, 0],
    ['gyed', 2021, undefined, 2400000, 1836000, 324000],
    ['gyed', 2024, undefined, 2400000, 1836000, 324000],
    ['jobseekerAllowance', 2024, 90, 600000, 459000, 81000],
    ['jobseekerAllowance', 2025, 1, 6000, 4590, 810],
])
    test(`automatic isolated ${kind} ${y} uses benefit-specific netting`, () => {
        const r = get(modernBenefitCareer(kind, y, span, gross)),
            p = prepareSimplifiedPdf(r),
            e = estimatePdfComparison(r);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'calculated');
        assert.equal(year(p, y).status, 'benefit-baseline');
        assert.equal(year(p, y).trace.kind, kind);
        assert.deepEqual(e.result.simplified, estimateSimplifiedPdf(r).result.simplified);
        const d = e.result.detailed;
        assert.equal(d.status, 'favourable-calculated');
        const c = d.comparison;
        assert.equal(c.netting.kind, kind);
        assert.equal(c.netting.net, net);
        assert.equal(c.netting.tax, tax);
        assert.equal(c.netting.pensionContribution, gross / 10);
        assert.equal(c.included.days - c.excluded.days, span ?? days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(c.included.serviceYears, c.excluded.serviceYears);
        assert.equal(c.excluded.final, e.result.simplified.final);
        assert.equal(d.difference, Math.max(c.included.final, c.excluded.final) - e.result.simplified.final);
    });

for (const [kind, y, span] of [
    ['gyed', 2025, undefined],
    ['gyet', 2020, undefined],
    ['gyed', 2020, undefined],
    ['jobseekerAllowance', 2020, 90],
    ['jobseekerAllowance', 2024, 91],
    ['jobseekerAllowance', 2024, undefined],
    ['gyed', 2024, 90],
    ['gyet', 2024, 90],
])
    test(`automatic ${kind} refuses unsupported ${y}/${span ?? 'full year'}`, () =>
        withheld(get(modernBenefitCareer(kind, y, span)), 'unresolved-years'));

test('different exact benefit hints are not interchangeable', () => {
    const l = modernBenefitCareer('gyet');
    l.earnings[18].benefitKind = 'gyed';
    withheld(get(l), 'unresolved-years');
});

test('jobseeker allowance dates must match even if both periods have the same duration', () => {
    const l = modernBenefitCareer('jobseekerAllowance', 2024, 90);
    Object.assign(l.earnings[18], { start: '2024-01-02', end: '2024-03-31' });
    withheld(get(l), 'unresolved-years');
});

function mixedCareer(kind = 'jobseekerAllowance', gross = 600000, y = 2024) {
    const l = modernBenefitCareer(kind, y, 90, gross);
    const end = l.earnings.find((r) => r.start === `${y}-01-01`).end;
    const next = new Date(Date.parse(end) + 86400000).toISOString().slice(0, 10);
    const w = wage(y, { serial: 99, start: next, regular: 2700000 });
    l.earnings.push(w);
    l.insurance.push(insurance(w));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    return l;
}

for (const [kind, gross, tax, net] of [
    ['jobseekerAllowance', 600000, 411075, 2329425],
    ['gyed', 600000, 411075, 2329425],
    ['gyes', 85500, 330075, 1947375],
    ['gyet', 85500, 330075, 1947375],
])
    test(`sequential ${kind} retains wages and recalculates complete annual alternatives`, () => {
        const r = get(mixedCareer(kind, gross)),
            p = prepareSimplifiedPdf(r),
            e = estimatePdfComparison(r);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, 7305);
        const y = year(p, 2024);
        assert.equal(y.status, 'mixed-benefit-baseline');
        assert.equal(y.row.days, 276);
        assert.equal(y.row.regular, 2700000);
        assert.equal(e.status, 'calculated');
        assert.deepEqual(e.result.simplified, estimateSimplifiedPdf(r).result.simplified);
        const d = e.result.detailed;
        assert.equal(d.status, 'favourable-calculated');
        const c = d.comparison;
        assert.equal(c.netting.tax, null);
        assert.equal(c.mixedAnnual.included.tax, tax);
        assert.equal(c.mixedAnnual.included.net, net);
        assert.equal(c.mixedAnnual.excluded.net, 1870425);
        assert.equal(c.excluded.final, e.result.simplified.final);
        assert.equal(c.included.days, 7305);
        assert.equal(c.excluded.days, 7215);
        assert.equal(c.included.serviceYears, c.excluded.serviceYears);
        assert.equal(d.difference, Math.max(c.included.final, c.excluded.final) - e.result.simplified.final);
    });

for (const [name, mutate] of [
    [
        'overlap',
        (l) => {
            l.earnings.at(-1).start = l.insurance.at(-1).start = '2024-03-30';
            l.insurance.at(-1).recognisedDays++;
            l.serviceStatements[0].days++;
        },
    ],
    [
        'unmatched wage',
        (l) => {
            l.earnings.at(-1).start = '2024-04-01';
        },
    ],
    ['bonus', (l) => (l.earnings.at(-1).bonus = 1)],
    ['unpaid wage', (l) => (l.earnings.at(-1).unpaidDays = 1)],
    ['missing wage', (l) => (l.earnings.at(-1).regular = null)],
    [
        'unmatched insurance',
        (l) => {
            l.insurance.push({ ...l.insurance.at(-1), serial: 100 });
        },
    ],
    [
        'second benefit',
        (l) => {
            l.earnings.push({ ...l.earnings[18], serial: 100 });
        },
    ],
    ['unknown benefit', (l) => delete l.insurance[18].benefitKind],
])
    test(`mixed year refuses ${name}`, () => {
        const l = mixedCareer();
        mutate(l);
        withheld(get(l), 'unresolved-years');
    });

test('mixed GYED 2025 remains unsupported', () => withheld(get(mixedCareer('gyed', 600000, 2025)), 'unresolved-years'));

test('mixed year with high benefit can favour inclusion', () => {
    const e = estimatePdfComparison(get(mixedCareer('gyed', 3600000)));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'favourable-calculated');
    assert.equal(e.result.detailed.comparison.preferred, 'included');
    assert.ok(e.result.detailed.difference > 0);
});

test('mixed and isolated benefit years preserve baseline without arbitrary grouping', () => {
    const l = mixedCareer(),
        other = modernBenefitCareer('gyes', 2023);
    l.earnings[17] = other.earnings[17];
    l.insurance[17] = other.insurance[17];
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'favourable-unavailable');
});

test('different isolated benefit years preserve baseline but do not optimise arbitrary groups', () => {
    const l = modernBenefitCareer('gyet'),
        other = modernBenefitCareer('gyed', 2023);
    l.earnings[17] = other.earnings[17];
    l.insurance[17] = other.insurance[17];
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'favourable-unavailable');
});

test('mixed benefit supports separated wage records and a gap without inventing earnings days', () => {
    const l = mixedCareer();
    const w = l.earnings.at(-1),
        i = l.insurance.at(-1);
    w.end = i.end = '2024-06-30';
    i.recognisedDays = 92;
    w.regular = 900000;
    const next = wage(2024, { serial: 100, start: '2024-08-01', regular: 1500000 });
    l.earnings.push(next);
    l.insurance.push(insurance(next));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(year(e, 2024).row.days, 245);
    assert.equal(year(e, 2024).row.regular, 2400000);
    assert.equal(e.result.detailed.status, 'favourable-calculated');
    assert.equal(e.result.detailed.comparison.included.days - e.result.detailed.comparison.excluded.days, 90);
    assert.equal(e.result.detailed.comparison.excluded.final, e.result.simplified.final);
});

test('mixed alternative retains other historical mandate refinements', () => {
    const l = mixedCareer();
    Object.assign(l.earnings[13], { category: 'contractor', regular: null, contributionBase: 6000000 });
    l.insurance[13].category = 'contractor';
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    const d = e.result.detailed;
    assert.equal(d.status, 'favourable-calculated');
    assert.equal(
        d.comparison.commonAnnual.find((y) => y.year === 2019).assumedMandateContribution.contributions,
        1020000,
    );
    assert.equal(d.years.find((y) => y.year === 2024).status, 'simplified');
});

test('different statutory benefit categories across years retain exactly the simplified baseline', () => {
    const l = mixedCareer(),
        other = modernBenefitCareer('gyes', 2023);
    l.earnings[17] = other.earnings[17];
    l.insurance[17] = other.insurance[17];
    const r = get(l),
        base = estimateSimplifiedPdf(r),
        e = estimatePdfComparison(r);
    assert.equal(base.status, 'calculated');
    assert.equal(e.status, 'calculated');
    assert.deepEqual(e.result.simplified, base.result.simplified);
    assert.equal(e.result.detailed.status, 'favourable-unavailable');
    assert.equal(e.result.simplified.days, 6850);
    assert.match(e.result.detailed.reason, /csoportosítás/);
});

test('broad taxable unemployment category cannot enable the existing automatic modern benefit route', () => {
    const l = modernBenefitCareer('taxableUnemploymentBenefit', 2024);
    withheld(get(l), 'unresolved-years');
});
