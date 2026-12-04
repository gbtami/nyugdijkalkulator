// Synthetic scenarios only. Nothing in this module contacts the official site.
// Use a future date within the 2026 award year as of 2026-11-25.
const start = '2026-12-01';
const days = (y) => (y % 4 === 0 ? 366 : 365);
const row = (year, regular, options = {}) => ({ year, days: days(year), regular, bonus: 0, exempt: 0, ...options });
const span = (first, last, gross) => Array.from({ length: last - first + 1 }, (_, i) => row(first + i, gross));
function scenario(id, purpose, years, earnings, extra = {}) {
    const { split1992, localOnly, ...overrides } = extra;
    const serviceDays = Math.max(
        years * 365,
        earnings.reduce((sum, r) => sum + r.days, 0),
    );
    if (Math.floor(serviceDays / 365) !== years) throw Error(`Inconsistent synthetic service history: ${id}`);
    return {
        id,
        purpose,
        split1992,
        localOnly,
        input: {
            start,
            historyConfirmed: true,
            serviceDays,
            amountServiceDays: serviceDays,
            pensionType: years >= 20 ? 'full' : 'partial',
            delayDays: 0,
            earnings: [...earnings].sort((a, b) => a.year - b.year),
            ...overrides,
        },
    };
}
const recent = span(2013, 2025, 3600000);
const long = span(2006, 2025, 3600000);
const historical = span(2006, 2025, 2400000);
const nineteen = (gross) => [row(2006, Math.round((gross * 200) / 365), { days: 200 }), ...span(2007, 2025, gross)];
const withRow = (rows, replacement) => [...rows.filter((r) => r.year !== replacement.year), replacement];
export const periodEnd = (c) => new Date(Date.parse(c.input.start) - 86400000).toISOString().slice(0, 10);
export const officialMinimumDays = (c) => Math.ceil((Date.parse(c.input.start) - Date.UTC(1988, 0, 1)) / 86400000 / 2);
export const serviceYears = (c) => Math.floor(c.input.amountServiceDays / 365);
export const cases = [
    scenario('service-15', '15-year multiplier; local-only coverage boundary', 15, recent, {
        localOnly: 'Official form requires half of 1988–award period; a 15-year unscaled history cannot meet it.',
    }),
    ...[19, 20, 25, 26].map((y) =>
        scenario(`service-${y}`, `Service multiplier at ${y} completed years`, y, nineteen(3600000)),
    ),
    ...[36, 37, 40, 41, 49, 50].map((y) =>
        scenario(`service-${y}`, `Service multiplier at ${y} completed years`, y, long),
    ),
    scenario('minimum-partial', 'Low earnings, partial pension (no minimum)', 19, nineteen(180000)),
    scenario('minimum-full', 'Low earnings, full pension (minimum or earnings basis)', 20, span(2006, 2025, 280000)),
    scenario('below-minimum', 'Earnings basis below the minimum pension', 20, span(2006, 2025, 120000)),
    scenario('degression-low', 'Earnings below and near the first degression threshold', 20, span(2006, 2025, 2200000)),
    scenario('degression-mid', 'Earnings between the degression thresholds', 20, span(2006, 2025, 2600000)),
    scenario('degression-high', 'High earnings, both degression bands', 20, [
        ...span(2006, 2012, 2400000),
        ...span(2013, 2025, 9000000),
    ]),
    scenario('partial-2026', 'Partial award year, regular and bonus income', 25, [
        ...historical,
        row(2026, 1800000, { days: 180, bonus: 250000 }),
    ]),
    scenario('bonus-1988', 'Tax-exempt contribution base and bonus in 1988', 25, [
        ...historical,
        row(1988, 93000, { bonus: 15000, exempt: 7000 }),
    ]),
    scenario('bonus-2001', 'Partial year and historic bonus annualisation', 25, [
        ...historical,
        row(2001, 1100000, { days: 210, bonus: 120000 }),
    ]),
    scenario(
        'supergross-2010',
        'Partial-year 2010 supergross tax with bonus',
        20,
        withRow(historical, row(2010, 1300000, { days: 180, bonus: 120000 })),
    ),
    scenario(
        'supergross-2011',
        'Partial-year 2011 supergross tax with bonus',
        20,
        withRow(historical, row(2011, 1700000, { days: 180, bonus: 180000 })),
    ),
    scenario(
        'supergross-2012',
        'Partial-year 2012 supergross threshold',
        20,
        withRow(historical, row(2012, 1800000, { days: 183, bonus: 200000 })),
    ),
    scenario('ceiling-1999', 'Gross at the 1999 contribution ceiling', 25, [...historical, row(1999, 5080 * 365)]),
    scenario('ceiling-2012', 'Gross at the final capped year ceiling', 20, withRow(historical, row(2012, 21700 * 366))),
    scenario('uncapped-2013', 'Above the old ceiling after its abolition', 20, [
        ...historical.filter((r) => r.year !== 2013),
        row(2013, 12000000),
    ]),
    scenario(
        'split-1992',
        'Both 1992 periods, below the cap',
        25,
        [...historical, row(1992, 420000, { bonus: 20000, capAlreadyApplied: true })],
        {
            split1992: [
                { days: 60, regular: 70000, bonus: 0, exempt: 0 },
                { days: 306, regular: 350000, bonus: 20000, exempt: 0 },
            ],
        },
    ),
    // KATA benefit-base amounts entered as ordinary regular gross, as instructed
    // by MÁK's earnings guide. Hold service fixed to isolate baseline netting;
    // these probes do not adjudicate actual KATA service or detailed deductions.
    scenario(
        'kata-baseline-2015',
        'KATA 2015 standard base; isolate simplified netting',
        25,
        withRow(historical, row(2015, 975600)),
    ),
    scenario(
        'kata-baseline-2019-higher',
        'KATA 2019 higher-tier base with midyear change; isolate simplified netting',
        25,
        withRow(historical, row(2019, 1934400)),
    ),
    scenario(
        'kata-baseline-2025',
        'New KATA 2025 base; isolate simplified netting',
        25,
        withRow(historical, row(2025, 1296000)),
    ),
    // Invented ordinary-only annual control: tests the official form arithmetic
    // for partial divisors and aggregated earnings, NOT special EKHO deductions.
    scenario(
        'mixed-history-ordinary-control',
        'Ordinary annual control with historical cap and partial divisors; no EKHO regime',
        25,
        [
            row(1993, 600000, { days: 350, bonus: 50000, capAlreadyApplied: true }),
            ...historical.filter((r) => ![2011, 2012, 2013].includes(r.year)),
            row(2011, 4100000, { days: 340, bonus: 100000 }),
            row(2012, 4600000, { days: 352 }),
            row(2013, 4800000, { days: 345 }),
        ],
    ),
    // Fixed 2025 gross selected offline to expose the documented +8 HUF total
    // discrepancy in the final 5-HUF rounding; not an official observation.
    scenario('rounding-2001', 'Amplifies the known 2001 intermediate discrepancy to a 5 HUF final difference', 25, [
        ...historical.filter((r) => r.year !== 2025),
        row(2025, 2402551),
        row(2001, 1995494, { bonus: 180000 }),
    ]),
];
export function formRows(c) {
    return c.input.earnings.flatMap((r) =>
        r.year === 1992
            ? c.split1992.map((p, i) => ({ ...p, period: `1992-${i === 0 ? '01-01' : '03-01'}` }))
            : [{ period: `${r.year}-01-01`, days: r.days, regular: r.regular, bonus: r.bonus, exempt: r.exempt }],
    );
}
