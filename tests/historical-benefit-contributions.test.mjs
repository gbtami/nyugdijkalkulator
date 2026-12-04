import test from 'node:test';
import assert from 'node:assert/strict';
import { historicalBenefitContribution } from '../dist/historical-benefit-contributions.js';
import { netIsolatedBenefit } from '../dist/benefit-netting.js';
const input = (kind, year, overrides = {}) => ({
    kind,
    paymentFrom: `${year}-01-01`,
    paymentTo: `${year}-12-31`,
    gross: 123400,
    regimeConfirmed: true,
    ...overrides,
});
for (const [year, rate] of [
    [1998, 7],
    [1999, 8],
    [2000, 8],
]) {
    for (const kind of ['gyes', 'gyet', 'unemploymentAllowance'])
        test(`${kind} ${year} contribution stage`, () => {
            const r = historicalBenefitContribution(input(kind, year));
            assert.equal(r.pensionContributionRate, rate);
            assert.equal(r.pensionContribution, year === 1998 ? 8638 : 9872);
            assert.equal(r.afterContributions + r.pensionContribution, 123400);
            assert.equal('net' in r, false);
        });
}
test('2000 GYED reinstatement; do not infer a 1998/99 rule', () => {
    assert.equal(historicalBenefitContribution(input('gyed', 2000)).pensionContributionRate, 8);
    for (const year of [1998, 1999])
        assert.throws(() => historicalBenefitContribution(input('gyed', year)), RangeError);
});
test('1992 unemployment contribution without early-regime confirmation only from March 1', () => {
    const r = historicalBenefitContribution(input('unemploymentAllowance', 1992, { paymentFrom: '1992-03-01' }));
    assert.equal(r.pensionContribution, 7404);
    assert.equal(r.afterContributions, 115996);
    for (const date of ['1992-02-29', '1992-01-01'])
        assert.throws(
            () => historicalBenefitContribution(input('unemploymentAllowance', 1992, { paymentFrom: date })),
            RangeError,
        );
});
test('1996 amended GYES regime starts April 15; 1997 remains explicit', () => {
    assert.equal(
        historicalBenefitContribution(input('gyes', 1996, { paymentFrom: '1996-04-15' })).pensionContributionRate,
        6,
    );
    assert.equal(historicalBenefitContribution(input('gyes', 1997)).pensionContributionRate, 6);
    assert.throws(() => historicalBenefitContribution(input('gyes', 1996, { paymentFrom: '1996-04-14' })), RangeError);
});
test('historical contribution support does not imply netting support', () => {
    for (const year of [1992, 1996, 1997, 1998, 1999, 2000])
        assert.throws(
            () => netIsolatedBenefit({ kind: 'gyes', year, gross: 123400, days: 100, isolatedConfirmed: true }),
            RangeError,
        );
});
test('unknown regimes, invalid dates, mixed years and unverified amounts fail closed', () => {
    for (const value of [
        input('gyes', 1999, { regimeConfirmed: false }),
        input('gyes', 1999, { paymentFrom: '1999-02-29' }),
        input('gyes', 1999, { paymentFrom: '1999-12-31', paymentTo: '1999-12-30' }),
        input('gyes', 1999, { paymentTo: '2000-01-01' }),
        input('gyes', 2001),
        input('unemploymentAllowance', 1991),
        input('gyet', 1997),
        input('jobseekerAllowance', 1999),
        input('gyes', 1999, { gross: 0 }),
        input('gyes', 1999, { gross: 1.5 }),
        input('gyes', 1999, { gross: NaN }),
    ])
        assert.throws(() => historicalBenefitContribution(value), RangeError);
});

// Phase 122: only explicitly confirmed pre-Flt categories; no registry inference.
test('1990 transitional unemployment allowance has its own 5% rule', () => {
    const r = historicalBenefitContribution(input('transitionalUnemploymentAllowance', 1990));
    assert.equal(r.pensionContribution, 6170);
    assert.equal(r.afterContributions, 117230);
    for (const year of [1989, 1991, 1992])
        assert.throws(
            () => historicalBenefitContribution(input('transitionalUnemploymentAllowance', year)),
            RangeError,
        );
});
test('old unemployment aid without early-regime confirmation supported from May 1, 1990 only', () => {
    const r = historicalBenefitContribution(input('oldUnemploymentAid', 1990, { paymentFrom: '1990-05-01' }));
    assert.equal(r.pensionContributionRate, 5);
    assert.equal(r.afterContributions, 117230);
    assert.throws(
        () => historicalBenefitContribution(input('oldUnemploymentAid', 1990, { paymentFrom: '1990-04-30' })),
        RangeError,
    );
    for (const year of [1989, 1991, 1992])
        assert.throws(() => historicalBenefitContribution(input('oldUnemploymentAid', year)), RangeError);
});
test('early unemployment contribution cases require exact category and confirmation', () => {
    for (const kind of ['oldUnemploymentAid', 'transitionalUnemploymentAllowance']) {
        assert.throws(
            () =>
                historicalBenefitContribution(input(kind, 1990, { paymentFrom: '1990-05-01', regimeConfirmed: false })),
            RangeError,
        );
        assert.throws(
            () =>
                historicalBenefitContribution(
                    input(kind, 1990, { paymentFrom: '1990-05-01', paymentTo: '1991-01-01' }),
                ),
            RangeError,
        );
        assert.throws(
            () => netIsolatedBenefit({ kind, year: 1990, gross: 123400, days: 100, isolatedConfirmed: true }),
            RangeError,
        );
    }
    for (const kind of ['historicalUnemploymentBenefit', 'unemploymentAllowance'])
        assert.throws(
            () => historicalBenefitContribution(input(kind, 1990, { paymentFrom: '1990-05-01' })),
            RangeError,
        );
});

// Phase 148: explicitly reviewed historical liability, not a PDF label or
// automatic payment-date inference. The two sides of March 1992 remain separate.
test('1991 ordinary unemployment allowance after April transition', () => {
    const reviewed = { paymentFrom: '1991-04-01', earlyUnemploymentRegimeConfirmed: true };
    const r = historicalBenefitContribution(input('unemploymentAllowance', 1991, reviewed));
    assert.equal(r.pensionContributionRate, 5);
    assert.equal(r.pensionContribution, 6170);
    assert.equal(r.afterContributions, 117230);
    for (const overrides of [
        { earlyUnemploymentRegimeConfirmed: undefined },
        { earlyUnemploymentRegimeConfirmed: false },
        { paymentFrom: '1991-03-31' },
        { regimeConfirmed: false },
    ])
        assert.throws(
            () => historicalBenefitContribution(input('unemploymentAllowance', 1991, { ...reviewed, ...overrides })),
            RangeError,
        );
});
test('early 1992 allowance ends on leap day; no splitting or guessing', () => {
    const reviewed = { paymentTo: '1992-02-29', earlyUnemploymentRegimeConfirmed: true };
    assert.equal(
        historicalBenefitContribution(input('unemploymentAllowance', 1992, reviewed)).pensionContributionRate,
        5,
    );
    assert.equal(
        historicalBenefitContribution(input('unemploymentAllowance', 1992, { ...reviewed, paymentFrom: '1992-02-29' }))
            .pensionContributionRate,
        5,
    );
    for (const overrides of [
        { paymentTo: '1992-03-01' },
        { earlyUnemploymentRegimeConfirmed: undefined },
        { paymentTo: '1992-02-30' },
    ])
        assert.throws(
            () => historicalBenefitContribution(input('unemploymentAllowance', 1992, { ...reviewed, ...overrides })),
            RangeError,
        );
    assert.equal(
        historicalBenefitContribution(
            input('unemploymentAllowance', 1992, { paymentFrom: '1992-03-01', earlyUnemploymentRegimeConfirmed: true }),
        ).pensionContributionRate,
        6,
    );
});
test('confirmed continuing old aid is distinct from transitional allowance', () => {
    for (const [year, paymentTo] of [
        [1991, '1991-12-31'],
        [1992, '1992-02-29'],
    ]) {
        assert.equal(
            historicalBenefitContribution(
                input('oldUnemploymentAid', year, { paymentTo, earlyUnemploymentRegimeConfirmed: true }),
            ).pensionContributionRate,
            5,
        );
        assert.throws(
            () => historicalBenefitContribution(input('oldUnemploymentAid', year, { paymentTo })),
            RangeError,
        );
        assert.throws(
            () =>
                historicalBenefitContribution(
                    input('transitionalUnemploymentAllowance', year, {
                        paymentTo,
                        earlyUnemploymentRegimeConfirmed: true,
                    }),
                ),
            RangeError,
        );
    }
    assert.throws(
        () =>
            historicalBenefitContribution(
                input('oldUnemploymentAid', 1992, { paymentTo: '1992-03-01', earlyUnemploymentRegimeConfirmed: true }),
            ),
        RangeError,
    );
});
test('1997 GYED contribution discrepancy does not authorise a general 6% rate or a zero deduction', () => {
    assert.throws(
        () => historicalBenefitContribution(input('gyed', 1997, { earlyUnemploymentRegimeConfirmed: true })),
        RangeError,
    );
    assert.equal(historicalBenefitContribution(input('gyes', 1997)).pensionContributionRate, 6);
    for (const year of [1991, 1992, 1997])
        assert.throws(
            () =>
                netIsolatedBenefit({
                    kind: year === 1997 ? 'gyed' : 'unemploymentAllowance',
                    year,
                    gross: 123400,
                    days: 100,
                    isolatedConfirmed: true,
                }),
            RangeError,
        );
});
