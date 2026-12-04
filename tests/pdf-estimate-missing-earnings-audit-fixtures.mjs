// Phase 328: independently invented histories for the final legacy adapter.
// A selected year is a research assumption, not an assertion of zero earnings.
import {
    benefitOnlyHistory,
    career,
    concurrentCareer,
    days,
    insurance,
    missingWageHistory,
    wage,
} from './pdf-estimate-fixtures.mjs';

export const missingInsurance = (start, end = start, overrides = {}) =>
    insurance(wage(Number(start.slice(0, 4)), { serial: 101, start, end }), overrides);
export function reconcileMissing(l) {
    const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], {
        start: l.insurance.map((i) => i.start).sort()[0],
        end: l.insurance
            .map((i) => i.end)
            .sort()
            .at(-1),
        years: Math.floor(n / 365),
        days: n % 365,
    });
}
export function halfCoverageHistory(delta = 0) {
    // 2006–13 and 1988–95 each contain 2,922 days. Vary missing service
    // by one day, holding the actual earnings and divisor unchanged.
    const known = Array.from({ length: 8 }, (_, i) => wage(2006 + i));
    const end = { [-1]: '1995-12-30', 0: '1995-12-31', 1: '1996-01-01' }[delta];
    const missing = missingInsurance('1988-01-01', end);
    const l = career(known, { insurance: [missing, ...known.map((w) => insurance(w))] });
    reconcileMissing(l);
    return l;
}
const single = () => benefitOnlyHistory([missingInsurance('1994-04-15', '1994-12-31')], []);
export function missingEarningsAuditCases() {
    const cases = [];
    const add = (label, mutate = () => {}, y = 1994, selected = [y], make = single) => {
        const l = make();
        mutate(l);
        cases.push({ label, l, y, selected });
    };
    add('original-1994', () => {}, 1994, [1994, 1995], missingWageHistory);
    add('original-1995', () => {}, 1995, [1994, 1995], missingWageHistory);
    add('original-one-selection', () => {}, 1994, [1994], missingWageHistory);
    for (const y of [1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 2000, 2005]) {
        for (const [name, from, to] of [
            ['one', '01-01', '01-01'],
            ['full', '01-01', '12-31'],
            ['february', '02-01', '02-28'],
            ['year-end', '12-31', '12-31'],
        ])
            add(
                `year/${y}/${name}`,
                () => {},
                y,
                [y],
                () => benefitOnlyHistory([missingInsurance(`${y}-${from}`, `${y}-${to}`)], []),
            );
    }
    for (const [name, from, to, y, selected] of [
        ['pre-1988', '1987-12-30', '1988-01-02', 1988, [1988]],
        ['leap', '1992-02-28', '1992-03-01', 1992, [1992]],
        ['leap-cross-year', '1991-12-31', '1992-03-01', 1992, [1991, 1992]],
        ['three-years', '1993-12-31', '1995-01-01', 1994, [1993, 1994, 1995]],
        ['outside-window', '1996-12-30', '1997-01-02', 1996, [1996, 1997]],
    ])
        add(
            `geometry/${name}`,
            () => {},
            y,
            selected,
            () => benefitOnlyHistory([missingInsurance(from, to)], []),
        );
    for (const [name, from, to] of [
        ['adjacent', '1994-01-01', '1994-04-14'],
        ['gap', '1994-01-01', '1994-01-31'],
        ['touching', '1994-01-01', '1994-04-15'],
        ['nested', '1994-05-01', '1994-05-02'],
        ['duplicate-window', '1994-04-15', '1994-12-31'],
    ])
        add(`geometry/${name}`, (l) => {
            l.insurance.unshift(missingInsurance(from, to, { serial: 102 }));
            reconcileMissing(l);
        });
    add('geometry/reconciled-own-overlap', (l) => {
        // The authority total matches unique service, but own-year overlap is
        // still outside the disjoint missing-earnings adapter.
        l.insurance.push(missingInsurance('1994-05-01', '1994-05-02', { serial: 102 }));
    });
    add('geometry/reverse-order', (l) => {
        l.insurance.push(missingInsurance('1994-01-01', '1994-02-01', { serial: 102 }));
        reconcileMissing(l);
        l.insurance.reverse();
    });
    add('geometry/duplicate-reference-disjoint', (l) => {
        l.insurance.push(missingInsurance('1994-01-01', '1994-02-01'));
        reconcileMissing(l);
    });
    for (const category of [
        undefined,
        'self-employed',
        'company-member',
        'primary-company-member',
        'mixed-insured',
        'contractor',
        'long-term-mandate',
        'other-work',
        'agricultural-producer',
        'agricultural-cooperative',
        'casual-employment',
        'ekho',
        'unpaid',
        'passive-sickness',
        'conditional-benefit',
        'other',
        'ambiguous',
    ])
        add(`category/${category}`, (l) => (l.insurance[0].category = category));
    for (const flag of [
        'passiveSicknessBenefit',
        'ekhoEvidence',
        'kataEvidence',
        'agriculturalProducerEvidence',
        'agriculturalCooperativeEvidence',
        'cooperativeEvidence',
        'casualEmploymentEvidence',
        'paidSickLeaveEvidence',
    ])
        add(`hint/${flag}`, (l) => (l.insurance[0][flag] = true));
    for (const kind of ['gyes', 'gyed', 'unemploymentAllowance'])
        add(`hint/benefit/${kind}`, (l) => (l.insurance[0].benefitKind = kind));
    for (const kind of ['employment', 'enterprise-like'])
        add(`defect/cooperative-subtype/${kind}`, (l) => (l.insurance[0].cooperativeSubtype = kind));
    for (const value of [null, 0, 1, -1, -1.5, 1.5, Number.MAX_SAFE_INTEGER + 1])
        add(`workdays/${value}`, (l) => (l.insurance[0].tenHourWorkdays = value));
    for (const field of ['page', 'serial'])
        for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])
            add(`reference/${field}/${value}`, (l) => (l.insurance[0][field] = value));
    for (const value of [0, 1, 260, 261, 262, -1, 1.5])
        add(`recognition/${value}`, (l) => {
            l.insurance[0].recognisedDays = value;
            reconcileMissing(l);
        });
    for (const [name, from, to] of [
        ['normalised-february', '1994-02-30', '1994-04-01'],
        ['normalised-april', '1994-04-31', '1994-05-02'],
        ['reversed', '1994-04-15', '1994-04-14'],
    ])
        add(`date/${name}`, (l) => {
            Object.assign(l.insurance[0], { start: from, end: to, recognisedDays: days(from, to) });
            reconcileMissing(l);
        });
    // A row, even an empty or zero-valued one, is not wholly absent evidence.
    const fields = [
        'regular',
        'bonus',
        'profitShare',
        'exemptRegular',
        'exemptBonus',
        'contributionBase',
        'paidPensionContribution',
    ];
    for (const field of fields)
        for (const value of [null, 0, 10000, -1, 1.5])
            add(`earnings/${field}/${value}`, (l) => {
                const e = wage(1994, {
                    serial: 101,
                    start: l.insurance[0].start,
                    end: l.insurance[0].end,
                    regular: null,
                });
                e[field] = value;
                l.earnings.push(e);
            });
    add('earnings/partial', (l) =>
        l.earnings.push(wage(1994, { serial: 101, start: '1994-05-01', end: '1994-05-31', regular: 10000 })),
    );
    add('earnings/all-zero', (l) => {
        const e = wage(1994, { serial: 101, start: l.insurance[0].start, end: l.insurance[0].end });
        for (const f of fields) e[f] = 0;
        l.earnings.push(e);
    });
    add('structural-error', (l) => l.issues.push({ page: 1, code: 'invalid-row' }));
    add('statement-mismatch', (l) => l.serviceStatements[0].days--);
    add('statement-absent', (l) => (l.serviceStatements = []));
    add('statement-after-award', (l) => (l.serviceStatements[0].end = '2026-12-01'));
    add('other-year-unresolved', (l) => (l.earnings.at(-1).regular = null));
    add('other-year-concurrent', (l) => {
        const overlap = concurrentCareer();
        l.insurance.push(overlap.insurance.at(-1));
        l.earnings.push(overlap.earnings.at(-1));
    });
    for (const delta of [-1, 0, 1])
        add(
            `half/${delta}`,
            () => {},
            1994,
            Array.from({ length: delta === 1 ? 9 : 8 }, (_, i) => 1988 + i),
            () => halfCoverageHistory(delta),
        );
    return cases;
}
