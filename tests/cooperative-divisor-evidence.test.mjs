import test from 'node:test';
import assert from 'node:assert/strict';
import { cooperativeDivisorEvidence as audit } from '../dist/pdf/cooperative-divisor-evidence.js';
import { cooperativeCompatibilityAudit } from '../scripts/pdf-coverage-audit.mjs';
import { get, career, wage, insurance } from './pdf-estimate-fixtures.mjs';

function layout(year = 1991, unpaidDays = null) {
    const w = wage(year, {
        serial: 80,
        category: 'agricultural-cooperative',
        regular: 210000,
        paidPensionContribution: 21000,
        unpaidDays,
    });
    const l = career();
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category: w.category, tenHourWorkdays: 180 }));
    const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
    l.serviceStatements = [{ start: w.start, end: '2025-12-31', years: Math.floor(n / 365), days: n % 365 }];
    return l;
}
for (const [value, expected] of [
    [null, 'blank-present'],
    [0, 'zero-only'],
    [7, 'reported-indicator'],
])
    test(`absence field ${value} is ${expected}, not divisor proof`, () => {
        const r = get(layout(1991, value)),
            before = structuredClone(r),
            a = audit(r, 1991);
        assert.equal(a.status, 'observed');
        assert.equal(a.recognition, 'full');
        assert.equal(a.workdayFields, 'positive');
        assert.equal(a.absenceFields, expected);
        assert.equal(a.excludedDayEvidence, 'not-established');
        assert.equal(a.policy, 'withhold');
        assert.equal(a.rule, 'special-pre-1993');
        assert.deepEqual(r, before);
        assert.equal(
            cooperativeCompatibilityAudit(r).annual.find((x) => x.year === 1991).cooperativeDivisorEvidence.policy,
            'withhold',
        );
    });
test('1993 uses general rule even with historical workday field', () => {
    const a = audit(get(layout(1993)), 1993);
    assert.equal(a.rule, 'general-from-1993');
    assert.equal(a.policy, 'withhold');
});
test('a zero or missing workday count cannot establish absence', () => {
    for (const [units, expected] of [
        [0, 'zero'],
        [null, 'missing'],
    ]) {
        const l = layout();
        l.insurance.at(-1).tenHourWorkdays = units;
        const a = audit(get(l), 1991);
        assert.equal(a.workdayFields, expected);
        assert.equal(a.excludedDayEvidence, 'not-established');
    }
});
test('partial recognition is not an exclusion count', () => {
    const l = layout();
    l.insurance.at(-1).recognisedDays -= 11;
    l.serviceStatements[0].days -= 11;
    const a = audit(get(l), 1991);
    assert.equal(a.recognition, 'not-full');
    assert.equal(a.policy, 'withhold');
});
test('unrelated ordinary years and incomplete source references are distinguished', () => {
    const r = get(layout());
    assert.equal(audit(r, 2006), null);
    r.sourceRecords.earnings = r.sourceRecords.earnings.filter((e) => e.serial !== 80);
    assert.equal(audit(r, 1991).status, 'source-unresolved');
});
test('aggregate earnings overlapping two relationships do not establish ownership of an absence', () => {
    const l = layout(1993, 4),
        i = l.insurance.at(-1);
    i.end = '1993-02-28';
    i.recognisedDays = 59;
    const employee = {
        ...i,
        serial: 81,
        start: '1993-03-01',
        end: '1993-12-31',
        recognisedDays: 306,
        category: 'employee',
        tenHourWorkdays: 0,
    };
    l.insurance.push(employee);
    l.earnings.at(-1).category = 'mixed-insured';
    const a = audit(get(l), 1993);
    assert.equal(a.multipleInsuranceIntervalsTouched, true);
    assert.equal(a.absenceFields, 'reported-indicator');
    assert.equal(a.policy, 'withhold');
});

test('absence flags matter without a numeric count; unrelated employee rows do not', () => {
    const l = layout();
    const w = l.earnings.at(-1);
    w.sicknessBenefit = true;
    assert.equal(audit(get(l), 1991).absenceFields, 'reported-indicator');
    delete w.sicknessBenefit;
    w.end = '1991-06-30';
    const i = l.insurance.at(-1);
    i.end = w.end;
    i.recognisedDays = 181;
    const employee = wage(1991, { serial: 81, start: '1991-07-01', unpaidDays: 4 });
    l.earnings.push(employee);
    l.insurance.push(insurance(employee));
    assert.equal(audit(get(l), 1991).absenceFields, 'blank-present');
});
