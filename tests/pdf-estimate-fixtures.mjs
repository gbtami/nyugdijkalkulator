import { composedMissingEarningsPreparation } from '../dist/pdf/missing-earnings.js';
import { composedJenyiSicknessPreparation } from '../dist/pdf/jenyi-baseline.js';
import { composedMixed1998Preparation } from '../dist/pdf/mixed-1998.js';
import { composedSequential1996Preparation } from '../dist/pdf/sequential-1996.js';
// Shared synthetic histories and preparation helpers. No tests are registered here.
import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { efoIntervalBaseCandidates } from '../dist/pdf/casual-employment-reference.js';
import { cappedOrdinaryAbsenceScope, ordinaryAbsenceScope } from '../dist/pdf/ordinary-absence.js';
import { annualSourceRefs, confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import assert from 'node:assert/strict';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimateSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';

export const start = '2026-12-01';

export const days = (start, end) => (Date.parse(end) - Date.parse(start)) / 86400000 + 1;

export function wage(year, overrides = {}) {
    return {
        page: 2,
        serial: year - 2005,
        start: `${year}-01-01`,
        end: `${year}-12-31`,
        category: 'employee',
        regular: 3600000,
        bonus: null,
        profitShare: null,
        exemptRegular: null,
        exemptBonus: null,
        contributionBase: null,
        paidPensionContribution: null,
        unpaidDays: null,
        ...overrides,
    };
}

export function insurance(w, overrides = {}) {
    return {
        page: 1,
        serial: w.serial,
        start: w.start,
        end: w.end,
        category: 'employee',
        recognisedDays: days(w.start, w.end),
        ...overrides,
    };
}

export function career(earnings = Array.from({ length: 20 }, (_, i) => wage(2006 + i)), options = {}) {
    const insured = options.insurance ?? earnings.map((w) => insurance(w));
    const service = insured.reduce((n, r) => n + r.recognisedDays, 0);
    return {
        insurance: insured,
        earnings,
        issues: [],
        requiresReview: true,
        serviceStatements: [
            { start: '2006-01-01', end: '2025-12-31', years: Math.floor(service / 365), days: service % 365 },
        ],
        ...options,
    };
}

export const get = (layout, award = start) => reviewRegistry(layout, award);

export const normal = () => get(career());

export const year = (r, y) => r.years.find((x) => x.year === y);

export const withheld = (r, reason) => {
    const result = estimateSimplifiedPdf(r);
    assert.equal(result.status, 'unavailable');
    assert.ok(result.blockers.includes(reason));
    assert.ok(!('result' in result));
    return result;
};

// Published MÁK guide annual values, independently transcribed for all years.
export const annualCaps = [
    912500, 912500, 915000, 1204500, 1565850, 1854200, 2020320, 2197300, 2368850, 3905500, 5307000, 6000600, 6325450,
    6748850, 7137000, 7446000, 7453300, 7665000, 7942200,
];

export function capReview(y, overrides = {}) {
    const records = career().earnings.filter((w) => !w.start.startsWith(String(y)));
    records.push(wage(y, { regular: annualCaps[y - 1994] + 1, ...overrides }));
    const layout = career(records);
    layout.serviceStatements[0].start = records.map((r) => r.start).sort()[0];
    return get(layout);
}

export function baseCareer(y = 2022, category = 'contractor', overrides = {}) {
    const wages = career().earnings;
    const i = y - 2006;
    wages[i] = { ...wages[i], category, regular: null, contributionBase: 4800000, ...overrides };
    const layout = career(wages);
    layout.insurance[i] = insurance(wages[i], { category });
    return layout;
}

export function cappedBaseReview(y, overrides = {}) {
    const w = wage(y, { category: 'contractor', regular: null, contributionBase: annualCaps[y - 1994], ...overrides });
    const records = career().earnings.filter((r) => !r.start.startsWith(String(y)));
    records.push(w);
    const l = career(records, { insurance: records.map((r) => insurance(r, { category: r.category })) });
    l.serviceStatements[0].start = records.map((r) => r.start).sort()[0];
    return get(l);
}

export function concurrentCareer(y = 2019) {
    const layout = career();
    const extra = wage(y, {
        serial: 31,
        start: `${y}-04-01`,
        end: `${y}-09-30`,
        category: 'contractor',
        regular: null,
        contributionBase: 2400000,
    });
    layout.earnings.push(extra);
    layout.insurance.push(insurance(extra, { category: 'contractor' }));
    return layout; // authority service total unchanged; additional days overlap.
}

export function cappedConcurrentCareer(y, excess = 0) {
    const cap = annualCaps[y - 1994];
    const l = career();
    let w = l.earnings.find((w) => w.start === `${y}-01-01`);
    if (!w) {
        w = wage(y, { serial: 40 });
        l.earnings.push(w);
        l.insurance.push(insurance(w));
        const statement = l.serviceStatements[0];
        statement.start = w.start;
        const service = 7305 + days(w.start, w.end);
        statement.years = Math.floor(service / 365);
        statement.days = service % 365;
    }
    w.regular = Math.floor(cap / 2);
    const extra = wage(y, {
        serial: 41,
        start: `${y}-04-01`,
        end: `${y}-09-30`,
        category: 'contractor',
        regular: null,
        contributionBase: cap - w.regular + excess,
    });
    l.earnings.push(extra);
    l.insurance.push(insurance(extra, { category: 'contractor' }));
    return l;
}

// A complete isolated GYES year is expressly excluded by the MÁK baseline
// guide; the detailed method tests exactly two whole-career alternatives.
export function gyesCareer(y = 2024) {
    const layout = career();
    const e = layout.earnings.find((r) => r.start.startsWith(`${y}-`));
    const i = layout.insurance.find((r) => r.start === e.start);
    Object.assign(e, { category: 'conditional-benefit', benefitKind: 'gyes', regular: null, contributionBase: 342000 });
    Object.assign(i, { category: 'conditional-benefit', benefitKind: 'gyes' });
    return layout;
}

export function transitionCareer(category = 'contractor', secondCategory = category) {
    const l = baseCareer(2020, category),
        r = l.earnings[14];
    r.end = '2020-06-30';
    r.contributionBase = 2100000;
    const next = {
        ...r,
        serial: 50,
        start: '2020-07-01',
        end: '2020-12-31',
        category: secondCategory,
        contributionBase: 3900000,
    };
    l.earnings.push(next);
    l.insurance[14] = insurance(r, { category });
    l.insurance.push(insurance(next, { category: secondCategory }));
    return l;
}

export function jenyiCareer(
    y = 1995,
    records = [wage(y, { category: 'mixed-insured', regular: 600000, bonus: 50000, serial: 50 })],
) {
    const l = career();
    l.earnings.push(...records);
    l.insurance.push(...records.map((r) => insurance(r)));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    l.serviceStatements = [
        {
            start: records.map((r) => r.start).sort()[0],
            end: '2025-12-31',
            years: Math.floor(total / 365),
            days: total % 365,
        },
    ];
    return l;
}

export function earlyJenyi1992(capped = 700000, bonus = 50000) {
    return jenyiCareer(1992, [
        wage(1992, { serial: 50, start: '1992-01-01', end: '1992-02-29', regular: 100000, bonus: 10000 }),
        wage(1992, { serial: 51, category: 'mixed-insured', start: '1992-03-01', regular: capped, bonus }),
    ]);
}

export function sicknessCareer() {
    const l = career();
    l.earnings.find((e) => e.start === '2014-01-01').regular = 800000;
    l.earnings.push(
        wage(2014, {
            serial: 99,
            category: 'unpaid',
            sicknessBenefit: true,
            start: '2014-08-05',
            end: '2014-09-30',
            regular: null,
            unpaidDays: 57,
        }),
    );
    return l;
}

export function partialLeaveCareer(y = 2016) {
    const l = career(),
        i = l.insurance.find((r) => r.start.startsWith(String(y)));
    i.recognisedDays -= 10;
    l.earnings.push(
        wage(y, {
            serial: 50,
            category: 'unpaid',
            unpaidLeave: true,
            start: `${y}-02-01`,
            end: `${y}-02-10`,
            regular: null,
            unpaidDays: 10,
        }),
    );
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    return l;
}

// MÁK published 2026 worked example p. 6 supplies the independent 1988
// annual net checkpoint, not a real person's registry row or whole career.
export function historicBonusCareer(year, overrides = {}) {
    const w = wage(year, { serial: 40, regular: 93000, bonus: 0, exemptBonus: 7000, ...overrides });
    const l = career([w, ...career().earnings]);
    l.serviceStatements[0].start = w.start;
    return l;
}

// Historical GYES exclusion only: independently invented, sequential records.
export function historicalGyesCareer(y = 2000) {
    const b = wage(y, {
        serial: 101,
        end: `${y}-03-31`,
        category: 'conditional-benefit',
        benefitKind: 'gyes',
        regular: null,
        contributionBase: 60000,
    });
    const w = wage(y, { serial: 102, start: `${y}-04-01`, regular: 500000 });
    const l = career([b, w, ...career().earnings], {
        insurance: [
            insurance(b, { category: 'conditional-benefit', benefitKind: 'gyes' }),
            insurance(w),
            ...career().insurance,
        ],
    });
    l.serviceStatements[0].start = `${y}-01-01`;
    return l;
}

// Historical benefit exclusion-only cases: fictional dates and amounts.
export function benefitOnlyHistory(insuranceRows, earnings) {
    const l = career([...earnings, ...career().earnings], { insurance: [...insuranceRows, ...career().insurance] });
    l.serviceStatements[0].start = insuranceRows.map((i) => i.start).sort()[0];
    return l;
}

export function oldBenefit(y, kind, overrides = {}) {
    return wage(y, {
        serial: 101,
        category: 'conditional-benefit',
        benefitKind: kind,
        regular: null,
        contributionBase: 20000,
        ...overrides,
    });
}

export function benefitInsurance(w, overrides = {}) {
    return insurance(w, { category: 'conditional-benefit', benefitKind: w.benefitKind, ...overrides });
}

export function unemploymentHistory() {
    const a = oldBenefit(1990, 'unemploymentAllowance', { start: '1990-09-01', end: '1991-04-30' });
    const b = oldBenefit(1991, 'unemploymentAllowance', { serial: 102, start: '1991-05-01', end: '1991-12-31' });
    const c = oldBenefit(1992, 'unemploymentAllowance', { serial: 103, end: '1992-03-31' });
    return benefitOnlyHistory(
        [a, b, c].map((w) => benefitInsurance(w)),
        [{ ...a, start: '1991-01-01' }, b],
    );
}

// Phase 105: wholly absent historical wages, confirmed scenario only.
export function missingWageHistory() {
    const i = insurance(wage(1994, { serial: 101, start: '1994-04-15', end: '1995-02-10' }));
    return benefitOnlyHistory([i], []);
}

// Phase 107: independently invented, sequential 1996 records. The shorter
// JEL earnings interval must not silently resolve the uncovered insurance.
export function sequentialHistory() {
    const salary = wage(1996, {
        serial: 71,
        category: 'mixed-insured',
        start: '1996-02-01',
        end: '1996-03-31',
        regular: 90000,
        bonus: 10000,
    });
    const jel = wage(1996, {
        serial: 72,
        category: 'primary-company-member',
        start: '1996-08-01',
        end: '1996-10-31',
        regular: null,
        contributionBase: 180000,
    });
    const l = career();
    l.earnings.push(salary, jel);
    l.insurance.push(
        insurance(salary, { category: 'mixed-insured' }),
        insurance(jel, { category: 'company-member', start: '1996-07-01', end: '1996-11-30', recognisedDays: 153 }),
    );
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    l.serviceStatements = [
        { start: '1996-02-01', end: '2025-12-31', years: Math.floor(total / 365), days: total % 365 },
    ];
    return l;
}

// Phase 108: independent synthetic full-year service with GYES around wages,
// and an additional mandate wholly inside the paid wage interval.
export function mixed1998History() {
    const g1 = wage(1998, {
        serial: 81,
        category: 'conditional-benefit',
        benefitKind: 'gyes',
        start: '1998-01-01',
        end: '1998-04-30',
        regular: null,
        contributionBase: 60000,
        paidPensionContribution: 4200,
    });
    const w = wage(1998, {
        serial: 82,
        start: '1998-05-01',
        end: '1998-09-30',
        regular: 300000,
        paidPensionContribution: 21000,
    });
    const m = wage(1998, {
        serial: 83,
        category: 'contractor',
        start: '1998-07-01',
        end: '1998-07-05',
        regular: null,
        contributionBase: 80000,
        paidPensionContribution: 5600,
    });
    const g2 = wage(1998, {
        serial: 84,
        category: 'conditional-benefit',
        benefitKind: 'gyes',
        start: '1998-10-01',
        end: '1998-12-31',
        regular: null,
        contributionBase: 45000,
        paidPensionContribution: 3150,
    });
    const l = career();
    l.earnings.push(g1, w, m, g2);
    l.insurance.push(insurance(wage(1998, { serial: 81 })));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    l.serviceStatements = [
        { start: '1998-01-01', end: '2025-12-31', years: Math.floor(total / 365), days: total % 365 },
    ];
    return l;
}

// Phase 154: renderer structure with a minimal element double, not a browser
// accessibility/layout test. Reuse independently invented calculation cases.
export class PreviewElement {
    constructor(tag) {
        this.tag = tag;
        this.children = [];
        this.textContent = '';
        this.className = '';
        this.open = false;
    }
    append(...children) {
        this.children.push(...children);
    }
    get childElementCount() {
        return this.children.length;
    }
    addEventListener(event, action) {
        if (event === 'click') this.click = action;
        else if (event === 'input') this.oninput = action;
    }
    setAttribute() {}
    replaceChildren(...children) {
        this.children = children;
    }
    replaceWith(next) {
        this.replacement = next;
    }
    querySelector(tag) {
        return previewFind(this, (n) => n.tag === tag);
    }
    focus() {
        this.focused = true;
    }
}

export const previewText = (node) => [node.textContent, ...node.children.map(previewText)].join(' ');

export const previewFind = (node, predicate) =>
    predicate(node) ? node : node.children.map((n) => previewFind(n, predicate)).find(Boolean);

export async function renderPreview(review, confirmations = []) {
    const { renderBaseline } = await import('../dist/pdf/review-ui.js');
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        return renderBaseline(review, confirmations);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
}

// Phase 164: independently invented records; no authentic payroll values.
export function ekhoCareer(y = 2021) {
    const l = career(),
        w = l.earnings.find((r) => r.start.startsWith(String(y)));
    w.paidPensionContribution = 360000;
    const extra = wage(y, {
        serial: 90,
        category: 'ekho',
        ekhoEvidence: true,
        start: `${y}-02-01`,
        end: `${y}-09-30`,
        regular: null,
        contributionBase: 1000000,
        paidPensionContribution: 39000,
    });
    l.earnings.push(extra);
    return l;
}

// Phase 165: synthetic disjoint insurance, distinct-looking overlapping wages.
export function overlapWageCareer(y = 2002) {
    const l = career();
    const a = wage(y, { serial: 80, regular: 900000, paidPensionContribution: 72000, end: `${y}-06-30` });
    const b = wage(y, { serial: 81, regular: 1100000, paidPensionContribution: 88000, start: `${y}-07-01` });
    const extra = wage(y, {
        serial: 82,
        regular: 300000,
        paidPensionContribution: 24000,
        start: y === 2002 ? `${y}-05-01` : a.start,
        end: y === 2002 ? `${y}-12-31` : a.end,
    });
    l.earnings.push(a, b, extra);
    l.insurance.push(insurance(a), insurance(b));
    l.serviceStatements[0].start = `${y}-01-01`;
    l.serviceStatements[0].years++;
    return l;
}

// Phase 167: full-year ordinary employment plus distinct base-only mandates.
export function concurrentMandateCareer(y = 1998) {
    const l = career();
    let w = l.earnings.find((r) => r.start === `${y}-01-01`);
    if (!w) {
        w = wage(y, { serial: 80 });
        l.earnings.push(w);
        l.insurance.push(insurance(w));
        l.serviceStatements[0].start = w.start;
        l.serviceStatements[0].years++;
    }
    Object.assign(w, { regular: 600000, paidPensionContribution: 42000 });
    l.earnings.push(
        wage(y, {
            serial: 81,
            category: 'contractor',
            start: `${y}-02-01`,
            end: `${y}-04-30`,
            regular: null,
            contributionBase: 60000,
            paidPensionContribution: 4200,
        }),
        wage(y, {
            serial: 82,
            category: 'contractor',
            start: `${y}-03-01`,
            end: `${y}-05-31`,
            regular: null,
            contributionBase: 90000,
            paidPensionContribution: 6300,
        }),
    );
    return l;
}

// Use only offered record-scoped acceptance, including for negative controls.
export function historicalLeaveConfirmation(r, y) {
    const scope = ordinaryAbsenceScope(r, year(r, y));
    return scope ? accepted(r, scope) : { confirmations: [] };
}

// Phase 168: exact unpaid leave in a capped 2009 wage-only year.
export function historicalLeaveCareer(gross = 3600000) {
    const l = partialLeaveCareer(2009);
    Object.assign(
        l.earnings.find((w) => w.start === '2009-01-01'),
        { regular: gross, paidPensionContribution: 300000 },
    );
    return l;
}

// Phase 169: independently invented, uncapped 2014 combined scenario.
export function overlappingEkhoCareer() {
    const l = ekhoCareer(2014),
        w = l.earnings.find((r) => r.start === '2014-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    w.end = '2014-06-30';
    w.regular = 1800000;
    i.end = w.end;
    i.recognisedDays = 181;
    const second = wage(2014, { serial: 91, start: '2014-07-01', regular: 1800000, paidPensionContribution: 180000 });
    l.earnings.push(second);
    l.insurance.push(insurance(second));
    l.earnings.push(
        wage(2014, {
            serial: 92,
            start: '2014-04-01',
            end: '2014-09-30',
            regular: 400000,
            paidPensionContribution: 40000,
        }),
    );
    l.earnings.push(
        wage(2014, {
            serial: 93,
            category: 'ekho',
            ekhoEvidence: true,
            start: '2014-02-01',
            end: '2014-09-30',
            regular: null,
            contributionBase: 200000,
            paidPensionContribution: 30000,
        }),
    );
    return l;
}

// Phase 170: hypothetical non-recognised absence, not a new parser category.
export function unidentifiedAbsenceCareer(gross = 3600000) {
    const l = partialLeaveCareer(2007);
    Object.assign(
        l.earnings.find((w) => w.start === '2007-01-01'),
        { regular: gross, paidPensionContribution: 300000 },
    );
    l.earnings.push(
        wage(2007, {
            serial: 51,
            category: 'other',
            start: '2007-04-01',
            end: '2007-04-05',
            regular: null,
            unpaidDays: 5,
        }),
    );
    l.earnings.push(
        wage(2007, {
            serial: 52,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2007-09-01',
            end: '2007-09-05',
            regular: null,
            unpaidDays: 5,
        }),
    );
    l.insurance.find((w) => w.start === '2007-01-01').recognisedDays -= 10;
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    return l;
}

// Phase 171: independent synthetic wages, mandate and unidentified absence.
export function partialMandateCareer(gross = 1200000) {
    const w = wage(2004, { serial: 70, regular: gross, paidPensionContribution: 102000 });
    const l = career();
    l.earnings.push(
        w,
        wage(2004, {
            serial: 71,
            category: 'other',
            start: '2004-02-01',
            end: '2004-02-10',
            regular: null,
            unpaidDays: 10,
        }),
        wage(2004, {
            serial: 72,
            category: 'contractor',
            start: '2004-05-01',
            end: '2004-06-30',
            regular: null,
            contributionBase: 100000,
            paidPensionContribution: 8500,
        }),
    );
    l.insurance.push(insurance(w, { recognisedDays: 356 }));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: w.start, years: Math.floor(total / 365), days: total % 365 });
    return l;
}

// Phase 172: synthetic 2010 with explicit leave and a broad contractual period.
export function mixed2010Career() {
    const l = career(),
        w = l.earnings.find((r) => r.start === '2010-01-01');
    Object.assign(w, { regular: 1800000, bonus: 100000, paidPensionContribution: 180500 });
    l.insurance.find((r) => r.start === w.start).recognisedDays -= 10;
    l.serviceStatements[0].days -= 10; // normal synthetic career has five residual days
    if (l.serviceStatements[0].days < 0) {
        l.serviceStatements[0].years--;
        l.serviceStatements[0].days += 365;
    }
    l.earnings.push(
        wage(2010, {
            serial: 80,
            category: 'unpaid',
            start: '2010-04-01',
            end: '2010-04-10',
            regular: null,
            unpaidDays: 10,
            unpaidLeave: true,
        }),
        wage(2010, {
            serial: 81,
            category: 'other-work',
            start: '2010-01-11',
            end: '2010-08-31',
            regular: null,
            contributionBase: 200000,
            paidPensionContribution: 19000,
        }),
        wage(2010, {
            serial: 82,
            start: '2010-06-01',
            end: '2010-06-30',
            regular: 150000,
            paidPensionContribution: 14250,
        }),
    );
    return l;
}

// Phase 174: deliberately synthetic unresolved day count; no inferred dates.
export function mixed2010UnexplainedCareer(extra = 4) {
    const l = mixed2010Career();
    l.insurance.find((r) => r.start === '2010-01-01').recognisedDays -= extra;
    l.serviceStatements[0].days -= extra;
    if (l.serviceStatements[0].days < 0) {
        l.serviceStatements[0].years--;
        l.serviceStatements[0].days += 365;
    }
    return l;
}

// Phase 175: synthetic full recognised year, separate overlapping earnings,
// explicitly documented unpaid leave; no inferred reduction in service time.
export function ekhoLeaveCareer() {
    const l = ekhoCareer(2013);
    l.earnings.push(wage(2013, { serial: 91, regular: 400000, paidPensionContribution: 40000 }));
    l.earnings.push(
        wage(2013, {
            serial: 92,
            category: 'ekho',
            ekhoEvidence: true,
            regular: null,
            contributionBase: 200000,
            paidPensionContribution: 30000,
        }),
    );
    l.earnings.push(
        wage(2013, {
            serial: 93,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2013-04-08',
            end: '2013-04-12',
            regular: null,
            unpaidDays: 5,
        }),
    );
    l.earnings.push(
        wage(2013, {
            serial: 94,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2013-09-11',
            end: '2013-09-13',
            regular: null,
            unpaidDays: 3,
        }),
    );
    return l;
}

// Phase 176: independently invented, capped 2012 example with partial and full
// recognised employment, separate wages, EKHO and non-earning day reports.
export function cappedEkhoCareer() {
    const l = career(),
        w = l.earnings.find((r) => r.start === '2012-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    w.end = '2012-06-30';
    w.regular = 1800000;
    w.paidPensionContribution = 180000;
    i.end = w.end;
    i.recognisedDays = 177;
    const w2 = wage(2012, { serial: 201, start: '2012-07-01', regular: 1800000, paidPensionContribution: 180000 });
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    l.serviceStatements[0].days -= 5;
    l.earnings.push(
        wage(2012, {
            serial: 202,
            start: '2012-08-01',
            end: '2012-10-31',
            regular: 400000,
            paidPensionContribution: 40000,
        }),
    );
    l.earnings.push(
        wage(2012, {
            serial: 203,
            category: 'ekho',
            ekhoEvidence: true,
            start: '2012-08-01',
            end: '2012-11-30',
            regular: null,
            contributionBase: 1000000,
            paidPensionContribution: 39000,
        }),
    );
    l.earnings.push(
        wage(2012, {
            serial: 204,
            category: 'ekho',
            ekhoEvidence: true,
            start: '2012-08-01',
            end: '2012-11-30',
            regular: null,
            contributionBase: 200000,
            paidPensionContribution: 30000,
        }),
    );
    l.earnings.push(
        wage(2012, {
            serial: 205,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2012-02-01',
            end: '2012-02-03',
            regular: null,
            unpaidDays: 3,
        }),
    );
    l.earnings.push(
        wage(2012, {
            serial: 206,
            category: 'unpaid',
            start: '2012-04-04',
            end: '2012-04-05',
            regular: null,
            unpaidDays: 2,
        }),
    );
    l.earnings.push(
        wage(2012, {
            serial: 207,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2012-09-11',
            end: '2012-09-13',
            regular: null,
            unpaidDays: 3,
        }),
    );
    return l;
}

// Phase 177: synthetic distinct wages, other-work bases, EKHO and leave.
export function mixedEkho2011Career() {
    const l = career(),
        w = l.earnings.find((r) => r.start === '2011-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    w.end = '2011-04-30';
    w.regular = 1200000;
    w.paidPensionContribution = 120000;
    i.end = w.end;
    i.recognisedDays = 120;
    const w2 = wage(2011, { serial: 301, start: '2011-04-15', regular: 2400000, paidPensionContribution: 240000 });
    l.earnings.push(w2);
    l.insurance.push(insurance(w2, { start: '2011-05-01', recognisedDays: 245 }));
    l.earnings.push(
        wage(2011, {
            serial: 302,
            category: 'other-work',
            start: '2011-02-01',
            end: '2011-08-31',
            regular: null,
            contributionBase: 240000,
            paidPensionContribution: 24000,
        }),
    );
    l.earnings.push(
        wage(2011, {
            serial: 303,
            category: 'other-work',
            start: '2011-03-01',
            end: '2011-07-31',
            regular: null,
            contributionBase: 160000,
            paidPensionContribution: 16000,
        }),
    );
    l.earnings.push(
        wage(2011, {
            serial: 304,
            category: 'ekho',
            ekhoEvidence: true,
            start: '2011-02-01',
            end: '2011-03-31',
            regular: null,
            contributionBase: 400000,
            paidPensionContribution: 60000,
        }),
    );
    l.earnings.push(
        wage(2011, {
            serial: 305,
            category: 'ekho',
            ekhoEvidence: true,
            start: '2011-08-01',
            end: '2011-10-31',
            regular: null,
            contributionBase: 600000,
            paidPensionContribution: 23400,
        }),
    );
    l.earnings.push(
        wage(2011, {
            serial: 306,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2011-02-11',
            end: '2011-02-13',
            regular: null,
            unpaidDays: 3,
        }),
    );
    l.earnings.push(
        wage(2011, {
            serial: 307,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2011-03-04',
            end: '2011-03-05',
            regular: null,
            unpaidDays: 2,
        }),
    );
    return l;
}

export function acceptMixed2011(r) {
    const c = composedMixedRegimePreparation(r, year(r, 2011));
    assert.ok(c);
    return accepted(r, ...c.scopes);
}

export function jenyiSickness1993Career() {
    const l = jenyiCareer(1993, [
        wage(1993, {
            category: 'mixed-insured',
            serial: 50,
            regular: 600000,
            bonus: 50000,
            paidPensionContribution: 65000,
        }),
    ]);
    for (const [serial, start, end] of [
        [51, '1993-04-01', '1993-04-05'],
        [52, '1993-10-01', '1993-10-03'],
    ])
        l.earnings.push(
            wage(1993, {
                serial,
                start,
                end,
                category: 'unpaid',
                sicknessBenefit: true,
                regular: null,
                unpaidDays: days(start, end),
            }),
        );
    return l;
}

// Phase 205: only an explicit opt-in can use the corroborated cooperative
// income. The source remains a cooperative record, not an employee record.
export function cooperativeCareer(y, overrides = {}, iOverrides = {}) {
    const w = wage(y, {
        serial: 90,
        category: 'agricultural-cooperative',
        regular: 240000,
        contributionBase: 240000,
        paidPensionContribution: 14400,
        ...overrides,
    });
    const wages = [w, ...career().earnings],
        l = career(wages, {
            insurance: [insurance(w, { category: 'agricultural-cooperative', ...iOverrides }), ...career().insurance],
        });
    l.serviceStatements[0].start = `${y}-01-01`;
    return l;
}

// Phase 222: an invented leap-year ordinary wage, bonus and exact unpaid leave.
export function leave2000Career(regular = 600000, bonus = 25000) {
    const l = career(Array.from({ length: 20 }, (_, i) => wage(2000 + i, { serial: i + 1 })));
    Object.assign(l.earnings[0], { regular, bonus, paidPensionContribution: 50000 });
    l.insurance[0].recognisedDays -= 7;
    l.earnings.push(
        wage(2000, {
            serial: 50,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2000-06-11',
            end: '2000-06-17',
            regular: null,
            unpaidDays: 7,
        }),
    );
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], {
        start: '2000-01-01',
        end: '2019-12-31',
        years: Math.floor(total / 365),
        days: total % 365,
    });
    // Ordinary capped wages must fit the applicable limits in the synthetic history.
    for (const w of l.earnings.slice(1, 13)) w.regular = 1200000;
    return l;
}

export function concurrentEfoFixture(y = 2021) {
    const layout = career();
    const efo = {
        ...wage(y, {
            serial: 70,
            start: `${y}-03-01`,
            end: `${y}-03-02`,
            category: 'casual-employment',
            casualEmploymentEvidence: true,
            regular: null,
            contributionBase: 5480,
            paidPensionContribution: 548,
        }),
    };
    Object.assign(
        layout.earnings.find((w) => w.start === `${y}-01-01`),
        { bonus: 40000, paidPensionContribution: 364000 },
    );
    layout.earnings.push(efo);
    return { layout, efo };
}

export function efoConfirmation(r, y) {
    const c = composedEfoPreparation(r, year(r, y));
    assert.ok(c, 'composed EFO available');
    return accepted(r, ...c.scopes);
}

// Phase 224: invented values, nested uncapped wage record and two exact anchors.
export function nested2019Career() {
    const l = career();
    l.earnings = l.earnings.filter((r) => !r.start.startsWith('2019'));
    l.insurance = l.insurance.filter((r) => !r.start.startsWith('2019'));
    const a = wage(2019, { serial: 80, end: '2019-04-30', regular: 800000, paidPensionContribution: 80000 });
    const b = wage(2019, { serial: 81, start: '2019-05-01', regular: 2400000, paidPensionContribution: 240000 });
    const extra = wage(2019, { serial: 82, end: '2019-02-28', regular: 400000, paidPensionContribution: 40000 });
    l.earnings.push(a, b, extra);
    l.insurance.push(insurance(a), insurance(b));
    return l;
}

// Phase 226: scope acceptance to independent assumptions, not a calendar year.
export const scope = (review, year, rule, sources = annualSourceRefs(review, year)) => ({ year, rule, sources });

export const accepted = (review, ...scopes) => ({
    confirmations: scopes.map((s) => confirmPreparationAssumption(review, s)),
});

// Test-only convenience: select the offered sequential scope and any explicitly
// named missing-earnings years. Runtime callers must obtain explicit consent.
export function missingEarningsConfirmation(r, years) {
    return accepted(
        r,
        ...years.flatMap((y) => {
            const e = year(r, y),
                c = e ? composedMissingEarningsPreparation(r, e) : undefined;
            return c?.scopes ?? [];
        }),
    );
}

export function sequentialConfirmation(r, missingYears = []) {
    const c = composedSequential1996Preparation(r, year(r, 1996));
    return {
        confirmations: [
            ...accepted(r, ...(c?.scopes ?? [])).confirmations,
            ...missingEarningsConfirmation(r, missingYears).confirmations,
        ],
    };
}

export function mixed1998Confirmation(r) {
    const entry = year(r, 1998),
        c = entry ? composedMixed1998Preparation(r, entry) : undefined;
    return accepted(r, ...(c?.scopes ?? []));
}
export function sequentialMixedConfirmation(r, missingYears = []) {
    return {
        confirmations: [
            ...sequentialConfirmation(r, missingYears).confirmations,
            ...mixed1998Confirmation(r).confirmations,
        ],
    };
}

export function wageConfirmation(r, y) {
    const c = composedOverlappingWagePreparation(r, year(r, y));
    assert.ok(c);
    return accepted(r, ...c.scopes);
}

// Phase 227: independently invented histories, through review, annual
// preparation and the complete 2026 estimation pipeline. No authentic fixtures.
export function absenceCareer(y, kind, mode, { regular = 4800000, bonus = 25000, partial = false } = {}) {
    const l = career(),
        w = l.earnings.find((r) => r.start === `${y}-01-01`),
        i = l.insurance.find((r) => r.start === w.start);
    if (partial) {
        w.start = i.start = `${y}-02-14`;
        w.end = i.end = `${y}-11-17`;
    }
    Object.assign(w, { regular, bonus, paidPensionContribution: 123456 });
    i.recognisedDays = days(i.start, i.end) - (kind === 'leave' ? 7 : 0);
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'unpaid',
            regular: null,
            ...(kind === 'leave' ? { unpaidLeave: true } : { sicknessBenefit: true }),
            start: mode === 'count' ? w.start : `${y}-03-05`,
            end: mode === 'count' ? w.end : `${y}-03-11`,
            unpaidDays: 7,
        }),
    );
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    return l;
}

// Phase 229: deliberately invented careers for every daily-ceiling income
// year, not a list of years found in the private documents. The literal cap
// table below is the existing ORD-08 reference, not a new verification.
export const dailyLimits229 = [
    2500, 2500, 2500, 3300, 4290, 5080, 5520, 6020, 6490, 10700, 14500, 16440, 17330, 18490, 19500, 20400, 20420, 21000,
    21700,
];

export function cappedAbsenceCareer(y, kind, mode, { partial = false, regular, bonus = 25000 } = {}) {
    const a = partial ? `${y}-02-14` : `${y}-01-01`,
        b = partial ? `${y}-11-17` : `${y}-12-31`;
    const n = days(a, b),
        limit = dailyLimits229[y - 1994] ?? 2500;
    const w = wage(y, {
        serial: 80,
        start: a,
        end: b,
        regular: regular ?? Math.floor((limit * (n - 7)) / 2),
        bonus,
        paidPensionContribution: 17000,
    });
    const i = insurance(w, { recognisedDays: n - (kind === 'leave' ? 7 : 0) });
    const later = career().earnings.filter((e) => !e.start.startsWith(String(y)));
    const earnings = [...later, w].sort((a, b) => a.start.localeCompare(b.start));
    const l = career(earnings, { insurance: earnings.map((e) => (e === w ? i : insurance(e))) });
    l.serviceStatements[0].start = earnings[0].start;
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'unpaid',
            regular: null,
            ...(kind === 'leave' ? { unpaidLeave: true } : { sicknessBenefit: true }),
            start: mode === 'count' ? a : `${y}-03-05`,
            end: mode === 'count' ? b : `${y}-03-11`,
            unpaidDays: 7,
        }),
    );
    return l;
}

export const cappedConfirmation = (r, y) => {
    const scope = cappedOrdinaryAbsenceScope(r, year(r, y));
    assert.ok(scope);
    return { confirmations: [confirmPreparationAssumption(r, scope)] };
};

// Phase 231: independently invented modern histories; preserve the distinction
// between exact one-month evidence and an explicit aggregate no-uplift assumption.
export function modernAbsenceCareer(
    y,
    kind,
    mode,
    {
        regular = 4800000,
        bonus = 25000,
        from = `${y}-02-01`,
        to = `${y}-10-31`,
        absenceStart = `${y}-03-05`,
        absenceEnd = `${y}-03-11`,
    } = {},
) {
    const l = career();
    l.earnings = l.earnings.filter((w) => !w.start.startsWith(String(y)));
    l.insurance = l.insurance.filter((i) => !i.start.startsWith(String(y)));
    const w = wage(y, { start: from, end: to, regular, bonus, paidPensionContribution: 123456 });
    const absent = days(absenceStart, absenceEnd);
    l.earnings.push(
        w,
        wage(y, {
            serial: 999,
            category: 'unpaid',
            regular: null,
            ...(kind === 'leave' ? { unpaidLeave: true } : { sicknessBenefit: true }),
            start: mode === 'count' ? from : absenceStart,
            end: mode === 'count' ? to : absenceEnd,
            unpaidDays: absent,
        }),
    );
    l.insurance.push(insurance(w, { recognisedDays: days(from, to) - (kind === 'leave' ? absent : 0) }));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], {
        end: y === 2026 ? to : '2025-12-31',
        years: Math.floor(total / 365),
        days: total % 365,
    });
    return l;
}

// Phase 232: distinct sequential ordinary periods, independently invented.
// Include two absence envelopes with known separate owners and an absence-free
// component. The annual input, not a sum of per-relationship net amounts, is
// the comparison target. All years in both uncapped regimes are exercised.
export function composedOrdinaryCareer(y, mode = 'count') {
    const early = y < 1992;
    const first = wage(y, {
        serial: 901,
        start: `${y}-01-01`,
        end: `${y}-03-31`,
        regular: early ? 42000 : 1800000,
        bonus: early ? 2000 : 25000,
        profitShare: early ? 1000 : 0,
        paidPensionContribution: 1234,
    });
    const second = wage(y, {
        serial: 902,
        start: `${y}-05-15`,
        end: `${y}-09-30`,
        regular: early ? 51000 : 2300000,
        bonus: early ? 3000 : 45000,
        paidPensionContribution: 2345,
    });
    const third = wage(y, {
        serial: 903,
        start: `${y}-11-01`,
        end: `${y}-12-31`,
        regular: early ? 23000 : 900000,
        bonus: 0,
        paidPensionContribution: 3456,
    });
    const leave = wage(y, {
        serial: 904,
        category: 'unpaid',
        regular: null,
        unpaidLeave: true,
        unpaidDays: 4,
        start: mode === 'count' ? first.start : `${y}-02-04`,
        end: mode === 'count' ? first.end : `${y}-02-07`,
    });
    const sick = wage(y, {
        serial: 905,
        category: 'unpaid',
        regular: null,
        sicknessBenefit: true,
        unpaidDays: 6,
        start: mode === 'count' ? second.start : `${y}-06-01`,
        end: mode === 'count' ? second.end : `${y}-06-06`,
    });
    const base = career(),
        other = base.earnings.filter((w) => !w.start.startsWith(`${y}-`));
    const insured = [
        insurance(first, { recognisedDays: days(first.start, first.end) - 4 }),
        insurance(second),
        insurance(third),
        ...other.map((w) => insurance(w)),
    ];
    const l = career([first, second, third, leave, sick, ...other], { insurance: insured });
    if (early) l.serviceStatements[0].start = first.start;
    return l;
}

// Phase 233: use the same synthetic composition shape across every daily
// ceiling year, with independent literal cap expectations. One period may
// exceed its own notional share; the cap is an annual shared reference.
export function cappedComposedCareer(y, mode = 'count') {
    const l = composedOrdinaryCareer(y, mode),
        limit = dailyLimits229[y - 1994];
    if (y < 2006) l.serviceStatements[0].start = `${y}-01-01`;
    const [a, b, c] = l.earnings;
    a.regular = Math.floor(limit * (days(a.start, a.end) - 4) * 1.2);
    a.bonus = 2000;
    b.regular = Math.floor(limit * (days(b.start, b.end) - 6) * 0.45);
    b.bonus = 3000;
    c.regular = Math.floor(limit * days(c.start, c.end) * 0.6);
    c.bonus = 0;
    return l;
}

// Phase 234: floors are evaluated before aggregation, on each matched period.
export function modernComposedCareer(y, mode = 'count') {
    const l = composedOrdinaryCareer(y, mode);
    if (y === 2026) {
        l.earnings[2].end = '2026-11-30';
        l.insurance[2] = insurance(l.earnings[2]);
        l.serviceStatements[0].end = '2026-11-30';
        resetComposedService(l);
    }
    return l;
}

export function resetComposedService(l) {
    const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
}

// One period before the September transition, two in the floor regime. Both
// post-transition records have a separately established monthly reference.
export function modernMonthlyComposition(mode = 'exact') {
    const l = modernComposedCareer(2020, mode),
        [a, b, c, leave, sick] = l.earnings;
    Object.assign(a, { start: '2020-07-01', end: '2020-08-31', regular: 600000, bonus: 25000 });
    Object.assign(b, { start: '2020-09-01', end: '2020-09-30', regular: 200000, bonus: 45000 });
    Object.assign(c, { start: '2020-10-01', end: '2020-10-31', regular: 200000, bonus: 0 });
    Object.assign(leave, {
        start: mode === 'count' ? a.start : '2020-07-05',
        end: mode === 'count' ? a.end : '2020-07-08',
    });
    Object.assign(sick, {
        start: mode === 'count' ? b.start : '2020-09-01',
        end: mode === 'count' ? b.end : '2020-09-06',
    });
    l.insurance[0] = insurance(a, { recognisedDays: 58 });
    l.insurance[1] = insurance(b);
    l.insurance[2] = insurance(c);
    resetComposedService(l);
    return l;
}

// Phase 250: later uncapped years, retaining the conditional netting hypothesis.
export function modernEkhoCareer(y) {
    if (y !== 2026) return ekhoCareer(y);
    const l = career(),
        w = wage(y, { end: '2026-09-30', regular: 3600000, paidPensionContribution: 666000 });
    l.earnings.push(
        w,
        wage(y, {
            serial: 90,
            category: 'ekho',
            ekhoEvidence: true,
            start: '2026-02-01',
            end: '2026-09-30',
            regular: null,
            contributionBase: 1000000,
            paidPensionContribution: 39000,
        }),
    );
    l.insurance.push(insurance(w));
    l.serviceStatements[0].end = w.end;
    resetComposedService(l);
    return l;
}

// Phase 253: explicit, disjoint, fully recognised EKHO periods, never infer days from money.
export function independentEkhoCareer(y = 2021) {
    const l = modernEkhoCareer(y),
        w = l.earnings.find((r) => r.start === `${y}-01-01`),
        i = l.insurance.find((r) => r.start === w.start),
        e = l.earnings.at(-1);
    Object.assign(w, { end: `${y}-06-30`, regular: 2400000 });
    Object.assign(i, { end: w.end, recognisedDays: days(w.start, w.end) });
    const base = y === 2026 ? 1200000 : 1000000;
    Object.assign(e, {
        start: `${y}-07-01`,
        end: `${y}-08-31`,
        contributionBase: base,
        paidPensionContribution: base * 0.15,
    });
    l.insurance.push(insurance(e, { category: 'ekho', ekhoEvidence: true }));
    resetComposedService(l);
    return l;
}

// Phase 254: distinct fully paid wage/EKHO insurance; union only after
// relationship-level evidence, never from aggregate reporting geometry alone.
export function resetEkhoUniqueService(l) {
    const union = new Set();
    for (const i of l.insurance) for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += 86400000) union.add(d);
    const n = union.size;
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
}

export function recognisedOverlappingEkhoCareer(y = 2021) {
    const l = independentEkhoCareer(y),
        e = l.earnings.at(-1),
        i = l.insurance.at(-1);
    e.start = i.start = `${y}-06-01`;
    i.recognisedDays = days(i.start, i.end);
    if (y >= 2024) {
        e.contributionBase = 1800000;
        e.paidPensionContribution = 270000;
    }
    resetEkhoUniqueService(l);
    return l;
}

// Phase 255: compose family monetary components, not their annual rows.
// Each family is optional, with at least two present; all days come from
// fully recognised, paid ordinary employment.
export function mixedRegimeCareer(y, families = ['contractor', 'casual-employment', 'ekho']) {
    const l = modernEkhoCareer(y);
    if (!families.includes('ekho')) l.earnings = l.earnings.filter((r) => r.category !== 'ekho');
    if (families.includes('contractor'))
        l.earnings.push(
            wage(y, {
                serial: 91,
                category: 'contractor',
                start: `${y}-03-01`,
                end: `${y}-03-10`,
                regular: null,
                contributionBase: 250000,
                paidPensionContribution: 25000,
            }),
        );
    if (families.includes('casual-employment')) {
        const base = y >= 2023 ? { 2023: 13000, 2024: 15000, 2025: 24400, 2026: 27200 }[y] : 5480;
        l.earnings.push(
            wage(y, {
                serial: 92,
                category: 'casual-employment',
                casualEmploymentEvidence: true,
                start: `${y}-03-01`,
                end: `${y}-03-02`,
                regular: null,
                contributionBase: base,
                paidPensionContribution: base / 10,
            }),
        );
    }
    return l;
}

// Phase 257: capped cross-family composition (synthetic histories).
export function historicalMixedCareer(y, fs = ['contractor', 'ekho', 'casual-employment']) {
    const l = mixedRegimeCareer(y, fs),
        e = l.earnings.find((e) => e.category === 'ekho'),
        f = l.earnings.find((e) => e.category === 'casual-employment');
    if (e && y <= 2007) e.paidPensionContribution = 40000;
    if (f) Object.assign(f, { start: `${y}-08-01`, end: `${y}-08-02` });
    return l;
}

// Phase 258: disjoint, separately recognised periods with distinct day roles.
export function independentMixedCareer(y, fs = ['contractor', 'ekho', 'casual-employment']) {
    const l = historicalMixedCareer(y, fs),
        w = l.earnings.find((e) => e.start === `${y}-01-01`),
        i = l.insurance.find((e) => e.start === w.start);
    Object.assign(w, { end: `${y}-06-30`, regular: 1800000 + (y >= 2024 ? 600000 : 0) });
    Object.assign(i, { end: w.end, recognisedDays: days(w.start, w.end) });
    for (const f of fs) {
        const e = l.earnings.find((e) => e.category === f);
        if (f === 'contractor')
            Object.assign(e, {
                start: `${y}-07-01`,
                end: `${y}-07-31`,
                contributionBase: y === 2021 ? 90000 : 400000,
                paidPensionContribution: 40000,
            });
        if (f === 'ekho')
            Object.assign(e, {
                start: `${y}-09-01`,
                end: `${y}-09-30`,
                contributionBase: y >= 2024 ? 600000 : 400000,
                paidPensionContribution: (y >= 2024 ? 600000 : 400000) * (y <= 2007 ? 0.04 : 0.039),
            });
        l.insurance.push(
            insurance(e, {
                category: f,
                ekhoEvidence: f === 'ekho',
                casualEmploymentEvidence: f === 'casual-employment',
            }),
        );
    }
    resetComposedService(l);
    return l;
}

// Phase 260: exact relationship owners, unique paid union and distinct cap union.
export function moveMixedPair(l, category, from, to, amount) {
    const e = l.earnings.find((e) => e.category === category),
        i = l.insurance.find((i) => i.category === category);
    Object.assign(e, { start: from, end: to });
    Object.assign(i, { start: from, end: to, recognisedDays: days(from, to) });
    if (amount !== undefined) {
        e.contributionBase = amount;
        e.paidPensionContribution =
            category === 'ekho'
                ? Math.round(amount * (Number(from.slice(0, 4)) <= 2007 ? 0.04 : 0.039))
                : Math.round(amount * 0.1);
    }
}

export function overlappingMixedCareer(
    y,
    fs = y < 2010 ? ['contractor', 'ekho'] : ['contractor', 'ekho', 'casual-employment'],
) {
    const l = independentMixedCareer(y, fs);
    // Ordinary wages January–June. Mandate June–July; EKHO July–August.
    if (fs.includes('contractor')) moveMixedPair(l, 'contractor', `${y}-06-01`, `${y}-07-31`, 900000);
    if (y === 2020 && fs.includes('contractor')) moveMixedPair(l, 'contractor', '2020-06-01', '2020-06-30', 400000);
    if (fs.includes('ekho'))
        moveMixedPair(l, 'ekho', `${y}-07-01`, `${y}-08-31`, y >= 2008 && y <= 2012 ? 1000000 : 1800000);
    if (fs.includes('casual-employment')) moveMixedPair(l, 'casual-employment', `${y}-08-31`, `${y}-09-01`);
    resetEkhoUniqueService(l);
    return l;
}

// Phase 265: anchors determine paid days; additional reports consume only money.
export function distinctWageCareer(y = 2018) {
    const l = career(),
        w = l.earnings.find((r) => r.start === `${y}-01-01`);
    w.paidPensionContribution = 360000;
    l.earnings.push(
        wage(y, {
            serial: 985,
            start: `${y}-03-01`,
            end: `${y}-04-30`,
            regular: 200000,
            paidPensionContribution: 20000,
        }),
        wage(y, {
            serial: 986,
            start: `${y}-04-01`,
            end: `${y}-05-31`,
            regular: 100000,
            paidPensionContribution: 10000,
        }),
    );
    return l;
}

// Phase 266: exact, non-earning unidentified intervals; never relabel the PDF.
export const unknownRule = 'unidentified-non-earning-absence';

// Phase 267: combine distinct extra wage money with independently reconciled
// day evidence. No absence-date allocation from additional payment reports.
export const wageAbsenceRule = 'distinct-wage-exact-absences';

export function wageAbsenceCareer(y, kind = 'leave', family = 'ordinary') {
    const l = distinctWageCareer(y),
        i = l.insurance.find((w) => w.start === `${y}-01-01`);
    l.earnings.push(
        wage(y, {
            serial: 990,
            category: kind === 'unknown' ? 'other' : 'unpaid',
            start: `${y}-10-01`,
            end: `${y}-10-10`,
            regular: null,
            unpaidDays: 10,
            ...(kind === 'leave' ? { unpaidLeave: true } : kind === 'sickness' ? { sicknessBenefit: true } : {}),
        }),
    );
    if (kind !== 'sickness') i.recognisedDays -= 10;
    resetComposedService(l);
    if (family === 'mandate')
        l.earnings.push(
            wage(y, {
                serial: 991,
                category: 'contractor',
                start: `${y}-06-01`,
                end: `${y}-06-30`,
                regular: null,
                contributionBase: 100000,
                paidPensionContribution: 10000,
            }),
        );
    if (family === 'ekho')
        l.earnings.push(
            wage(y, {
                serial: 991,
                category: 'ekho',
                ekhoEvidence: true,
                start: `${y}-06-01`,
                end: `${y}-09-30`,
                regular: null,
                contributionBase: 1000000,
                paidPensionContribution: y <= 2007 ? 40000 : 39000,
            }),
        );
    return l;
}

export const wageAbsencePrepare = {
    ordinary: composedOverlappingWagePreparation,
    mandate: composedMandatePreparation,
    ekho: composedEkhoPreparation,
};

// Phase 268: reuse wage anchors, monetary ledger and exact absence evidence
// in EFO and mixed preparation; extra money never adds days or cap capacity.
export function phase268Career(y, kind, family) {
    const l = kind ? wageAbsenceCareer(y, kind, family === 'mixed' ? 'ekho' : 'ordinary') : distinctWageCareer(y);
    if (!kind && family === 'mixed')
        l.earnings.push(
            wage(y, {
                serial: 991,
                category: 'ekho',
                ekhoEvidence: true,
                start: `${y}-06-01`,
                end: `${y}-09-30`,
                regular: null,
                contributionBase: 1000000,
                paidPensionContribution: y <= 2007 ? 40000 : 39000,
            }),
        );
    const from = `${y}-08-01`,
        to = `${y}-08-02`,
        base = efoIntervalBaseCandidates(from, to).at(-1);
    l.earnings.push(
        wage(y, {
            serial: 995,
            category: 'casual-employment',
            casualEmploymentEvidence: true,
            start: from,
            end: to,
            regular: null,
            contributionBase: base,
            paidPensionContribution: base / 10,
        }),
    );
    if (family === 'mixed')
        l.earnings.push(
            wage(y, {
                serial: 996,
                category: 'contractor',
                start: `${y}-06-01`,
                end: `${y}-06-30`,
                regular: null,
                contributionBase: 100000,
                paidPensionContribution: 10000,
            }),
        );
    return l;
}

export const phase268Prepare = { efo: composedEfoPreparation, mixed: composedMixedRegimePreparation };

// Phase 269: same-window payment groups (one insurance owner, no absences).
export const sameWindowRule = 'distinct-wage-same-window';

export function sameWindowCareer(y, family = 'ordinary') {
    const l = family === 'efo' || family === 'mixed' ? phase268Career(y, null, family) : distinctWageCareer(y);
    const w = l.earnings.find((e) => e.start === `${y}-01-01`);
    // Neither exact-window row independently establishes the annual minimum
    // in the 2021 fixture. Their group can; narrower extras cannot.
    w.regular = 1800000;
    Object.assign(
        l.earnings.find((e) => e.serial === 986),
        { start: w.start, end: w.end, regular: 1800001, paidPensionContribution: 180000 },
    );
    if (family === 'mandate')
        l.earnings.push(
            wage(y, {
                serial: 996,
                category: 'contractor',
                start: `${y}-06-01`,
                end: `${y}-06-30`,
                regular: null,
                contributionBase: 100000,
                paidPensionContribution: 10000,
            }),
        );
    if (family === 'ekho')
        l.earnings.push(
            wage(y, {
                serial: 991,
                category: 'ekho',
                ekhoEvidence: true,
                start: `${y}-06-01`,
                end: `${y}-09-30`,
                regular: null,
                contributionBase: 1000000,
                paidPensionContribution: y <= 2007 ? 40000 : 39000,
            }),
        );
    return l;
}

export const phase269Prepare = { ...wageAbsencePrepare, ...phase268Prepare };

export const phase270Prepare = { ...wageAbsencePrepare, ...phase268Prepare };

// Phase 274: special payment reporting windows can span exact absences,
// but cannot supply paid days or insurance evidence on those dates.
export const specialEnvelopeRule = 'special-payment-absence-envelope';

// Phase 275: month-aligned, disjoint reports may jointly establish the
// complete paid envelope of one fully recognised ordinary relationship.
export const partitionRule = 'distinct-wage-partition-coverage';

export function partitionWageCareer(y, family) {
    const l = family === 'efo' || family === 'mixed' ? phase268Career(y, null, family) : sameWindowCareer(y, family);
    l.earnings = l.earnings.filter((e) => ![985, 986].includes(e.serial));
    const w = l.earnings.find((e) => e.start === `${y}-01-01`);
    Object.assign(w, { end: `${y}-06-30`, regular: 1800000, paidPensionContribution: 180000 });
    l.earnings.push(wage(y, { serial: 986, start: `${y}-07-01`, regular: 1800000, paidPensionContribution: 180000 }));
    return l;
}

// Phase 276: same-window wage groups with independently reconciled absences.
export function sameWindowAbsenceCareer(y, kind, family) {
    const l =
        family === 'efo' || family === 'mixed' ? phase268Career(y, kind, family) : wageAbsenceCareer(y, kind, family);
    const a = l.earnings.find((e) => e.start === `${y}-01-01`),
        b = l.earnings.find((e) => e.serial === 986);
    a.regular = 1800000;
    Object.assign(b, { start: a.start, end: a.end, regular: 1800001, paidPensionContribution: 180000 });
    return l;
}

// Phase 277: one cross-owner reporting envelope may support an otherwise
// unmatched owner only under an explicit whole-payment ownership hypothesis.
export const crossOwnerRule = 'distinct-wage-cross-owner-envelope';

export function crossOwnerWageCareer(y, family) {
    const l = partitionWageCareer(y, family),
        a = l.earnings.find((e) => e.start === `${y}-01-01`),
        b = l.earnings.find((e) => e.serial === 986),
        i = l.insurance.find((i) => i.start === a.start);
    Object.assign(i, { end: a.end, recognisedDays: days(a.start, a.end) });
    l.insurance.push(insurance(b, { start: `${y}-07-01`, recognisedDays: days(`${y}-07-01`, b.end) }));
    b.start = `${y}-06-15`;
    if (family === 'mixed') l.earnings.find((e) => e.serial === 991).start = `${y}-07-01`;
    resetComposedService(l);
    return l;
}

// Phase 280: broad work label is preserved; only the calculation view
// conditionally assumes the ordinary insured contractual contribution regime.
export const otherWorkRule = 'other-work-standard-mandate-regime';

export function otherWorkCareer(y, family) {
    const l = historicalMixedCareer(
        y,
        family === 'mixed' ? ['contractor', 'ekho', 'casual-employment'] : ['contractor'],
    );
    const m = l.earnings.find((e) => e.category === 'contractor');
    Object.assign(m, {
        category: 'other-work',
        end: `${y}-03-31`,
        paidPensionContribution: y === 2010 ? 23750 : 25000,
    });
    return l;
}

// Phase 282: payment-only mandate/EKHO envelopes span consecutive ordinary
// owners without splitting money or adding insurance/earning days.
export const specialCrossRule = 'special-payment-cross-relationship';

export function recognitionPreservingEkhoCareer(y) {
    const l = ekhoCareer(y);
    if (y <= 2007) l.earnings.at(-1).paidPensionContribution = 40000;
    l.earnings.push(
        wage(y, {
            serial: 91,
            category: 'unpaid',
            unpaidLeave: true,
            start: `${y}-04-08`,
            end: `${y}-04-12`,
            regular: null,
            unpaidDays: 5,
        }),
    );
    return l;
}

// Phase 300: compose the two existing money-only special-payment hypotheses.
// Independent absences on each side of the owner boundary are not extra days.
export function crossSpecialAbsenceCareer(y, family, kind = 'leave') {
    const l = crossOwnerWageCareer(y, family);
    if (y < 2010) l.earnings = l.earnings.filter((e) => e.category !== 'casual-employment');
    for (const [serial, start, end] of [
        [998, `${y}-06-29`, `${y}-06-30`],
        [999, `${y}-07-01`, `${y}-07-02`],
    ]) {
        l.earnings.push(
            wage(y, {
                serial,
                category: 'unpaid',
                start,
                end,
                regular: null,
                unpaidDays: 2,
                ...(kind === 'sickness' ? { sicknessBenefit: true } : { unpaidLeave: true }),
            }),
        );
        if (kind === 'leave') l.insurance.find((i) => i.start <= start && i.end >= end).recognisedDays -= 2;
    }
    for (const e of l.earnings.filter((e) => ['contractor', 'ekho'].includes(e.category)))
        Object.assign(e, {
            start: `${y}-06-20`,
            end: `${y}-07-10`,
            ...(e.category === 'ekho'
                ? { contributionBase: 200000, paidPensionContribution: y <= 2007 ? 8000 : 7800 }
                : {}),
        });
    resetComposedService(l);
    return l;
}

export function jenyiSicknessConfirmation(r) {
    const entry = year(r, 1993),
        c = entry ? composedJenyiSicknessPreparation(r, entry) : undefined;
    return accepted(r, ...(c?.scopes ?? []));
}

// Exercise the actual import presentation, not the legacy opt-in renderer.
export async function renderResultFirst(review) {
    const { renderPdfResult } = await import('../dist/pdf/review-ui.js');
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        return renderPdfResult(review);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
}
export const visiblePreviewNodes = (node) => [
    node,
    ...(node.tag === 'details' && !node.open
        ? node.children.filter((c) => c.tag === 'summary')
        : node.children
    ).flatMap(visiblePreviewNodes),
];
