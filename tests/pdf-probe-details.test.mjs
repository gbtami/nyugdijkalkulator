import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';

const interval = {
    page: 987,
    serial: 654,
    start: '1998-02-13',
    end: '1998-09-24',
    category: 'conditional-benefit',
    benefitKind: 'gyes',
};
const i = { ...interval, recognisedDays: 224 };
const e = {
    ...interval,
    regular: null,
    bonus: 0,
    profitShare: null,
    exemptRegular: null,
    exemptBonus: null,
    contributionBase: 1234567,
    paidPensionContribution: 123456,
    unpaidDays: null,
};
const make = (insurance = [i], earnings = [e]) =>
    reviewRegistry(
        {
            insurance,
            earnings,
            issues: [],
            requiresReview: true,
            serviceStatements: [{ start: '1998-01-01', end: '1998-12-31', years: 0, days: 224 }],
        },
        '2026-12-01',
    );

test('blocked-year details project only field states and relative intervals without personal source values', () => {
    const review = make(
        [{ ...i, privateText: 'FICTIONAL NAME' }],
        [{ ...e, regular: 1, privateText: 'FICTIONAL EMPLOYER' }],
    );
    const before = structuredClone(review),
        result = blockedYearProbe(review),
        year = result.years.find((y) => y.year === 1998);
    assert.equal(result.preparationStatus, 'unavailable');
    assert.ok(result.blockers.includes('unresolved-years'));
    assert.deepEqual(year.insurance, [
        { category: 'conditional-benefit', benefitKind: 'gyes', span: 'within-year', flags: [], recognition: 'full' },
    ]);
    assert.deepEqual(year.earnings, [
        {
            category: 'conditional-benefit',
            benefitKind: 'gyes',
            span: 'within-year',
            flags: [],
            fields: {
                regular: 'positive',
                bonus: 'zero',
                profitShare: 'empty',
                exemptRegular: 'empty',
                exemptBonus: 'empty',
                contributionBase: 'positive',
                paidPensionContribution: 'positive',
                unpaidDays: 'empty',
            },
            relationToInsurance: ['exact'],
        },
    ]);
    const json = JSON.stringify(result);
    for (const forbidden of ['FICTIONAL', '1998-02-13', '1998-09-24', '1234567', '123456', '"page"', '"serial"', '224'])
        assert.ok(!json.includes(forbidden), forbidden);
    assert.deepEqual(review, before);
});
test('missing earnings and absent benefit subtype remain visible', () => {
    const r = blockedYearProbe(make([{ ...i, benefitKind: undefined, recognisedDays: 50 }], []));
    const y = r.years.find((y) => y.year === 1998);
    assert.deepEqual(y.earnings, []);
    assert.equal(y.insurance[0].benefitKind, null);
    assert.equal(y.insurance[0].recognition, 'partial');
    assert.ok(y.issues.includes('no-earnings-record'));
    assert.ok(!r.years.some((y) => y.year === 1999));
});
test('relative interval relations retain disjoint and partial overlaps without actual dates', () => {
    const records = [
        i,
        { ...i, serial: 2, start: '1998-10-01', end: '1998-10-31', recognisedDays: 31 },
        { ...i, serial: 3, start: '1998-02-01', end: '1998-12-31', recognisedDays: 334 },
        { ...i, serial: 4, start: '1998-03-01', end: '1998-03-31', recognisedDays: 31 },
        { ...i, serial: 5, start: '1998-09-01', end: '1998-10-01', recognisedDays: 31 },
    ];
    const y = blockedYearProbe(make(records)).years.find((y) => y.year === 1998);
    assert.deepEqual(y.earnings[0].relationToInsurance, ['exact', 'disjoint', 'contained', 'contains', 'overlap']);
});

test('early sole proprietor diagnostic distinguishes partial months and ceiling failures without values', () => {
    const row = {
        ...e,
        start: '1995-02-02',
        end: '1995-02-28',
        category: 'self-employed',
        benefitKind: undefined,
        contributionBase: 30001,
        regular: 1,
    };
    const insurance = { ...row, recognisedDays: 27 };
    function checks(w, i) {
        const r = reviewRegistry(
            {
                insurance: [i],
                earnings: [w],
                issues: [],
                requiresReview: true,
                serviceStatements: [{ start: '1995-01-01', end: '1995-12-31', years: 0, days: i.recognisedDays }],
            },
            '2026-12-01',
        );
        const details = blockedYearProbe(r).years.find((y) => y.year === 1995);
        return details.soleProprietorChecks;
    }
    assert.deepEqual(checks(row, insurance), {
        wholeMonths: false,
        monthlyAggregateWithinLimit: null,
        dailyAggregateWithinLimit: true,
    });
    const w = { ...row, start: '1995-02-01', contributionBase: 72001 };
    assert.deepEqual(checks(w, { ...insurance, start: w.start, recognisedDays: 28 }), {
        wholeMonths: true,
        monthlyAggregateWithinLimit: true,
        dailyAggregateWithinLimit: false,
    });
    w.contributionBase = 80001;
    assert.deepEqual(checks(w, { ...insurance, start: w.start, recognisedDays: 28 }), {
        wholeMonths: true,
        monthlyAggregateWithinLimit: false,
        dailyAggregateWithinLimit: false,
    });
});

test('blocked-year diagnostics report calendar coverage and pairwise relations, not eligibility or amounts', () => {
    const insurance = [
        {
            ...i,
            start: '1996-01-01',
            end: '1996-06-30',
            recognisedDays: 182,
            category: 'mixed-insured',
            benefitKind: undefined,
        },
        {
            ...i,
            serial: 8,
            start: '1996-07-01',
            end: '1996-12-31',
            recognisedDays: 184,
            category: 'company-member',
            benefitKind: undefined,
        },
    ];
    const wages = [
        {
            ...e,
            start: insurance[0].start,
            end: insurance[0].end,
            category: 'mixed-insured',
            benefitKind: undefined,
            regular: 180000,
            contributionBase: 0,
        },
        {
            ...e,
            serial: 9,
            start: '1996-08-01',
            end: '1996-12-31',
            category: 'primary-company-member',
            benefitKind: undefined,
            contributionBase: 150000,
        },
    ];
    const review = reviewRegistry(
        {
            insurance,
            earnings: wages,
            issues: [],
            requiresReview: true,
            serviceStatements: [{ start: '1996-01-01', end: '1996-12-31', years: 1, days: 1 }],
        },
        '2026-12-01',
    );
    const y = blockedYearProbe(review).years.find((y) => y.year === 1996);
    assert.deepEqual(y.insuranceCalendarCoverage, ['full', 'partial']);
    assert.deepEqual(y.earningsInsuranceCalendarCoverage, ['full', 'full']);
    assert.deepEqual(y.earningsIntervalRelations, [
        ['exact', 'disjoint'],
        ['disjoint', 'exact'],
    ]);
    assert.deepEqual(y.earningsDailyAggregateWithinLimit, [true, true]);
    assert.deepEqual(y.insuranceIntervalRelations, [
        ['exact', 'disjoint'],
        ['disjoint', 'exact'],
    ]);
    assert.equal(y.sequential1996ScenarioAvailable, true);
    const json = JSON.stringify(y);
    for (const forbidden of ['1996-08-01', '180000', '150000']) assert.ok(!json.includes(forbidden));
});
test('prepared rows half-coverage check is independent of unresolved years and does not change calculation', () => {
    const insurance = [],
        earnings = [];
    for (let year = 2001; year <= 2020; year++) {
        const start = `${year}-01-01`,
            end = `${year}-12-31`,
            span = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
        insurance.push({ page: 1, serial: year, start, end, category: 'employee', recognisedDays: span });
        if (year !== 2001)
            earnings.push({
                ...e,
                page: 2,
                serial: year,
                start,
                end,
                category: 'employee',
                benefitKind: undefined,
                regular: 1200000,
                contributionBase: 0,
            });
    }
    const total = insurance.reduce((n, r) => n + r.recognisedDays, 0),
        layout = {
            insurance,
            earnings,
            issues: [],
            requiresReview: true,
            serviceStatements: [
                { start: '2001-01-01', end: '2020-12-31', years: Math.floor(total / 365), days: total % 365 },
            ],
        };
    const result = blockedYearProbe(reviewRegistry(layout, '2026-12-01'));
    assert.equal(result.preparedRowsMeetHalfCoverage, true);
    assert.equal(result.preparationStatus, 'unavailable');
    assert.ok(result.years.some((y) => y.year === 2001 && y.insuranceCalendarCoverage[0] === 'none'));
    const short = blockedYearProbe(reviewRegistry({ ...layout, earnings: earnings.slice(-3) }, '2026-12-01'));
    assert.equal(short.preparedRowsMeetHalfCoverage, false);
    const invalid = blockedYearProbe(
        reviewRegistry({ ...layout, issues: [{ page: 1, code: 'invalid-row' }] }, '2026-12-01'),
    );
    assert.equal(invalid.preparedRowsMeetHalfCoverage, null);
});

test('EKHO ratio probe exposes only arithmetic categories and preserves blockers', () => {
    for (const year of [2006, 2007, 2008, 2011, 2015, 2020, 2021, 2022, 2023, 2024, 2025, 2026]) {
        const start = `${year}-01-01`,
            end = year === 2026 ? '2026-11-30' : `${year}-12-31`,
            span = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
        const insurance = [{ ...i, start, end, category: 'employee', benefitKind: undefined, recognisedDays: span }];
        const regular = {
            ...e,
            start,
            end,
            category: 'employee',
            benefitKind: undefined,
            regular: 3200000,
            contributionBase: 0,
        };
        const rounded = year <= 2007 ? 4001 : 3901;
        const ekho = {
            ...regular,
            category: 'ekho',
            ekhoEvidence: true,
            regular: null,
            contributionBase: 100019,
            paidPensionContribution: rounded,
        };
        const earnings = [
            regular,
            ekho,
            { ...ekho, serial: 2, paidPensionContribution: rounded - 1 },
            { ...ekho, serial: 3, paidPensionContribution: 3800 },
            { ...ekho, serial: 4, paidPensionContribution: null },
            { ...ekho, paidPensionContribution: 15003 },
            { ...ekho, paidPensionContribution: 15002 },
        ].map((r, index) => ({ ...r, serial: index + 1 }));
        const review = reviewRegistry(
            {
                insurance,
                earnings,
                issues: [],
                requiresReview: true,
                serviceStatements: [{ start, end, years: Math.floor(span / 365), days: span % 365 }],
            },
            '2026-12-01',
        );
        const result = blockedYearProbe(review),
            y = result.years.find((y) => y.year === year);
        assert.ok(y.issues.includes('ekho-unresolved'));
        assert.equal(result.preparationStatus, 'unavailable');
        assert.deepEqual(
            y.earnings.map((r) => r.ekhoRatioCheck),
            [undefined, 'rounded-match', 'within-one-forint', 'different', 'unavailable', 'different', 'different'],
        );
        assert.deepEqual(
            y.earnings.map((r) => r.ekhoFullRateCheck),
            [undefined, 'different', 'different', 'different', 'unavailable', 'rounded-match', 'within-one-forint'],
        );
        for (const value of ['100019', String(rounded), String(rounded - 1), '3800', '3200000', '15003', '15002'])
            assert.ok(!JSON.stringify(y).includes(value));
    }
});

function cooperativeProbe(
    year,
    insuranceOverride = {},
    earningsOverride = {},
    extraInsurance = [],
    extraEarnings = [],
    layoutIssues = [],
) {
    const start = `${year}-02-01`,
        end = `${year}-03-31`,
        days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
    const insurance = {
        page: 13,
        serial: 21,
        start,
        end,
        category: 'agricultural-cooperative',
        recognisedDays: days,
        ...insuranceOverride,
    };
    const earnings = {
        ...e,
        page: 14,
        serial: 31,
        start,
        end,
        category: 'agricultural-cooperative',
        benefitKind: undefined,
        regular: 67891,
        bonus: 12345,
        contributionBase: 80236,
        paidPensionContribution: 6789,
        ...earningsOverride,
    };
    const rows = [insurance, ...extraInsurance],
        total = rows.reduce((n, r) => n + r.recognisedDays, 0);
    const review = reviewRegistry(
        {
            insurance: rows,
            earnings: [earnings, ...extraEarnings],
            issues: layoutIssues,
            requiresReview: true,
            serviceStatements: [
                { start: `${year}-01-01`, end: `${year}-12-31`, years: Math.floor(total / 365), days: total % 365 },
            ],
        },
        '2026-12-01',
    );
    const result = blockedYearProbe(review),
        y = result.years.find((y) => y.year === year);
    assert.equal(result.preparationStatus, 'unavailable');
    assert.ok(y.issues.includes('agricultural-cooperative-unresolved'));
    for (const forbidden of [start, end, '67891', '12345', '80236', '6789', '"page"', '"serial"'])
        assert.ok(!JSON.stringify(y).includes(forbidden));
    return y.cooperativeChecks;
}

test('cooperative probe separates historical averaging from later source shapes', () => {
    assert.deepEqual(cooperativeProbe(1992), { status: 'historical-averaging' });
    assert.deepEqual(cooperativeProbe(1993), {
        status: 'isolated-source',
        incomeShape: 'matching-columns',
        regularPresent: true,
        paidContributionPresent: true,
        salaryWithinDailyAggregate: null,
        baseWithinDailyAggregate: null,
    });
    assert.deepEqual(cooperativeProbe(1994), {
        status: 'isolated-source',
        incomeShape: 'matching-columns',
        regularPresent: true,
        paidContributionPresent: true,
        salaryWithinDailyAggregate: true,
        baseWithinDailyAggregate: true,
    });
    assert.equal(cooperativeProbe(1996, {}, { contributionBase: 200000 }).incomeShape, 'different-columns');
    assert.equal(cooperativeProbe(1996, {}, { contributionBase: 200000 }).baseWithinDailyAggregate, false);
    assert.equal(cooperativeProbe(1996, {}, { contributionBase: 0 }).incomeShape, 'salary-only');
    assert.equal(cooperativeProbe(1996, {}, { regular: null, bonus: null }).incomeShape, 'base-only');
    assert.equal(
        cooperativeProbe(1996, {}, { regular: null, bonus: 0, contributionBase: 0 }).incomeShape,
        'no-positive-income',
    );
    assert.equal(cooperativeProbe(1996, {}, { paidPensionContribution: null }).paidContributionPresent, false);
    assert.equal(cooperativeProbe(2021).baseWithinDailyAggregate, null);
});
test('cooperative probe refuses ambiguous, multiple, partial and special source records', () => {
    assert.equal(
        cooperativeProbe(1996, { category: 'ambiguous', agriculturalCooperativeEvidence: true }).status,
        'ambiguous-category',
    );
    assert.equal(cooperativeProbe(1996, { recognisedDays: 10 }).status, 'interval-or-recognition');
    assert.equal(cooperativeProbe(1996, {}, { end: '1996-03-30' }).status, 'interval-or-recognition');
    assert.equal(cooperativeProbe(1996, { tenHourWorkdays: 20 }).status, 'special-evidence');
    assert.equal(cooperativeProbe(1996, {}, { paidSickLeaveEvidence: true }).status, 'special-evidence');
    assert.equal(cooperativeProbe(1996, {}, { profitShare: 100 }).status, 'special-fields');
    assert.equal(cooperativeProbe(1996, {}, { regular: -1 }).status, 'special-fields');
    assert.equal(
        cooperativeProbe(1996, {}, {}, [], [{ ...e, start: '1996-05-01', end: '1996-05-31' }]).status,
        'not-isolated',
    );
    assert.equal(cooperativeProbe(1996, {}, {}, [], [], [{ page: 1, code: 'invalid-row' }]).status, 'review-issues');
});

function legacyProbe(year, category, overrides = {}) {
    const start = `${year}-04-01`,
        end = `${year}-04-30`;
    const row = {
        ...e,
        start,
        end,
        category,
        benefitKind: undefined,
        regular: 61001,
        bonus: 0,
        profitShare: 0,
        contributionBase: 61001,
        paidPensionContribution: 6100,
        ...overrides,
    };
    const insurance = { ...i, start, end, category, benefitKind: undefined, recognisedDays: 30 };
    const review = reviewRegistry(
        {
            insurance: [insurance],
            earnings: [row],
            issues: [],
            requiresReview: true,
            serviceStatements: [{ start: `${year}-01-01`, end: `${year}-12-31`, years: 0, days: 30 }],
        },
        '2026-12-01',
    );
    const before = structuredClone(review),
        result = blockedYearProbe(review),
        y = result.years.find((y) => y.year === year);
    assert.ok(y);
    assert.equal(result.preparationStatus, 'unavailable');
    assert.deepEqual(review, before);
    for (const forbidden of ['61001', '6100', start, end, '"page"', '"serial"'])
        assert.ok(!JSON.stringify(y).includes(forbidden));
    return y;
}
test('legacy reporting probe separates remuneration and base for both historical form labels', () => {
    for (const [category, form] of [
        ['mixed-insured', 'JENYI'],
        ['primary-company-member', 'JEL'],
    ]) {
        const y = legacyProbe(1996, category);
        assert.deepEqual(y.earningsDailyAggregateWithinLimit, [null]);
        assert.deepEqual(y.earnings[0].legacyReportingChecks, {
            form,
            status: 'modern-mapping-unverified',
            incomeShape: 'matching-columns',
            remunerationWithinDailyAggregate: true,
            baseWithinDailyAggregate: true,
            contributionPresent: true,
            separateExemptFieldsPresent: false,
        });
        const different = legacyProbe(1996, category, { contributionBase: 90001 }).earnings[0].legacyReportingChecks;
        assert.equal(different.incomeShape, 'different-columns');
        assert.equal(different.baseWithinDailyAggregate, false);
        assert.equal(different.remunerationWithinDailyAggregate, true);
    }
});
test('legacy reporting probe does not reinterpret contribution fields or apply a hybrid early ceiling', () => {
    const early = legacyProbe(1993, 'mixed-insured', { paidPensionContribution: 0, exemptBonus: 100 }).earnings[0]
        .legacyReportingChecks;
    assert.equal(early.remunerationWithinDailyAggregate, null);
    assert.equal(early.baseWithinDailyAggregate, null);
    assert.equal(early.contributionPresent, false);
    assert.equal(early.separateExemptFieldsPresent, true);
    assert.equal(
        legacyProbe(1996, 'mixed-insured', { paidPensionContribution: -1 }).earnings[0].legacyReportingChecks.status,
        'invalid-fields-or-interval',
    );
    assert.equal(
        legacyProbe(1996, 'primary-company-member', { regular: null, bonus: null, contributionBase: 0 }).earnings[0]
            .legacyReportingChecks.incomeShape,
        'no-positive-income',
    );
});
test('legacy reporting probe marks unverified source boundaries and does not extrapolate to later years', () => {
    assert.equal(
        legacyProbe(1992, 'mixed-insured', { start: '1992-02-01' }).earnings[0].legacyReportingChecks.status,
        'interval-unverified',
    );
    assert.equal(
        legacyProbe(1996, 'primary-company-member', { end: '1997-01-01' }).earnings[0].legacyReportingChecks.status,
        'interval-unverified',
    );
    assert.equal(legacyProbe(1997, 'mixed-insured').earnings[0].legacyReportingChecks, undefined);
});

test('early payment-only and partially covered earnings remain blocked without invented insured days', () => {
    const insurance = [
        {
            ...i,
            start: '1988-01-01',
            end: '1988-01-31',
            recognisedDays: 31,
            category: 'employee',
            benefitKind: undefined,
        },
        {
            ...i,
            serial: 8,
            start: '1988-02-01',
            end: '1988-02-29',
            recognisedDays: 29,
            category: 'employee',
            benefitKind: undefined,
        },
    ];
    const wages = [
        {
            ...e,
            start: '1988-01-01',
            end: '1988-02-29',
            category: 'other',
            benefitKind: undefined,
            regular: 23456,
            contributionBase: 0,
        },
        {
            ...e,
            serial: 9,
            start: '1988-02-15',
            end: '1988-03-15',
            category: 'other',
            benefitKind: undefined,
            regular: 34567,
            contributionBase: 0,
        },
        {
            ...e,
            serial: 10,
            start: '1988-04-01',
            end: '1988-04-30',
            category: 'other',
            benefitKind: undefined,
            regular: 45678,
            contributionBase: 0,
        },
    ];
    const review = reviewRegistry(
        {
            insurance,
            earnings: wages,
            issues: [],
            requiresReview: true,
            serviceStatements: [{ start: '1988-01-01', end: '1988-12-31', years: 0, days: 60 }],
        },
        '2026-12-01',
    );
    const before = structuredClone(review),
        result = blockedYearProbe(review),
        y = result.years.find((y) => y.year === 1988);
    assert.equal(result.preparationStatus, 'unavailable');
    assert.deepEqual(y.earningsInsuranceCalendarCoverage, ['full', 'partial', 'none']);
    assert.deepEqual(y.insuranceCalendarCoverage, ['full', 'full']);
    assert.deepEqual(review, before);
    for (const forbidden of ['23456', '34567', '45678', '1988-04-01', '1988-02-15', '"page"', '"serial"'])
        assert.ok(!JSON.stringify(y).includes(forbidden));
});
test('reverse calendar coverage clips cross-year earnings and does not infer actual paid days', () => {
    const insurance = [
        { ...i, start: '1991-12-01', end: '1992-01-31', recognisedDays: 10, category: 'other', benefitKind: undefined },
    ];
    const wages = [
        {
            ...e,
            start: '1991-12-01',
            end: '1992-02-29',
            category: 'other',
            benefitKind: undefined,
            regular: 67891,
            contributionBase: 0,
        },
    ];
    const review = reviewRegistry(
        {
            insurance,
            earnings: wages,
            issues: [],
            requiresReview: true,
            serviceStatements: [{ start: '1991-01-01', end: '1992-12-31', years: 0, days: 10 }],
        },
        '2026-12-01',
    );
    const result = blockedYearProbe(review);
    assert.equal(result.preparationStatus, 'unavailable');
    assert.deepEqual(result.years.find((y) => y.year === 1991).earningsInsuranceCalendarCoverage, ['full']);
    assert.deepEqual(result.years.find((y) => y.year === 1992).earningsInsuranceCalendarCoverage, ['partial']);
});
