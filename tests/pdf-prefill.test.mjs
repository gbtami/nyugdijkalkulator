import test from 'node:test';
import assert from 'node:assert/strict';
import { PrefillSession, hasEnteredValues } from '../dist/pdf/prefill.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { availableDays, calculateForm, demoFields, earlyPeriodDefinitions, emptyRows } from '../dist/form-data.js';

// Independent fictional ordinary history from the service-40 synthetic oracle case.
const start = '2026-12-01';
function fixture() {
    const insurance = [],
        earnings = [];
    for (let year = 2006; year <= 2025; year++) {
        const interval = { serial: year - 2005, start: `${year}-01-01`, end: `${year}-12-31`, category: 'employee' };
        insurance.push({ ...interval, page: 1, recognisedDays: availableDays(year, start) });
        earnings.push({
            ...interval,
            page: 2,
            unpaidDays: null,
            regular: 3600000,
            bonus: 0,
            profitShare: 0,
            exemptRegular: 0,
            exemptBonus: 0,
            contributionBase: 0,
            paidPensionContribution: null,
        });
    }
    return {
        insurance,
        earnings,
        issues: [],
        serviceStatements: [{ start: '2006-01-01', end: '2025-12-31', years: 20, days: 5 }],
        requiresReview: true,
    };
}
const create = () => new PrefillSession(reviewRegistry(fixture(), start));
const fields = () => ({ ...demoFields(), rows: emptyRows(), confirmed: false });
const write = (f, rows) => ({
    ...f,
    rows: f.rows.map((r) => {
        const updated = rows.find((x) => x.year === r.year);
        return updated ? { ...updated, exempt: updated.year > 1990 ? '' : updated.exempt } : r;
    }),
});
const edit = (f, year, changes) => ({ ...f, rows: f.rows.map((r) => (r.year === year ? { ...r, ...changes } : r)) });

test('reviewed ordinary PDF history reaches the independently observed service-40 pension', () => {
    const s = create();
    let f = fields();
    const years = s.review.years.filter((y) => y.candidate).map((y) => y.year);
    assert.equal(years.length, 20);
    assert.equal(s.pending(f).length, 39);
    const proposed = s.planTransfer(f, years);
    assert.equal(s.pending(f).length, 39);
    f = write(f, proposed);
    s.confirmTransfer(f, years);
    assert.equal(s.pending(f).length, 19);
    assert.equal(f.years, '40');
    assert.equal(f.confirmed, false);
    for (const year of s.pending(f)) s.resolveManually(f, year, 'no-earnings');
    assert.deepEqual(s.pending(f), []);
    assert.equal(calculateForm({ ...f, confirmed: true }).final, 414320);
});
test('a nonempty target blocks the whole selected batch, including explicit zero', () => {
    const s = create();
    const f = edit(fields(), 2007, { regular: '0' });
    assert.throws(() => s.planTransfer(f, [2006, 2007]));
    assert.equal(s.status(f, 2006), 'pending');
    assert.equal(s.status(f, 2007), 'pending');
    assert.equal(s.planTransfer(f, [2006]).length, 1);
});
test('a pending transfer cannot confirm incorrect or partially written values', () => {
    const s = create();
    let f = fields();
    f = write(f, s.planTransfer(f, [2006, 2007]));
    f = edit(f, 2007, { days: '12' });
    assert.throws(() => s.confirmTransfer(f, [2006, 2007]));
    assert.equal(s.status(f, 2006), 'pending');
});
test('editing an imported or manually confirmed year invalidates its review', () => {
    const s = create();
    let f = fields();
    f = write(f, s.planTransfer(f, [2006]));
    s.confirmTransfer(f, [2006]);
    assert.equal(s.status(f, 2006), 'imported');
    f = edit(f, 2006, { bonus: '10' });
    assert.equal(s.status(f, 2006), 'changed');
    s.resolveManually(f, 2006, 'manual');
    assert.equal(s.status(f, 2006), 'manual');
    f = edit(f, 2006, { days: '20' });
    assert.equal(s.status(f, 2006), 'changed');
});
test('unknown years cannot silently become no earnings; explicit review required and tracked', () => {
    const s = create();
    let f = fields();
    assert.ok(s.pending(f).includes(2026));
    assert.throws(() => s.resolveManually(f, 2026, 'manual'));
    s.resolveManually(f, 2026, 'no-earnings');
    assert.equal(s.status(f, 2026), 'no-earnings');
    f = edit(f, 2026, { regular: '1234', days: '10' });
    assert.equal(s.status(f, 2026), 'changed');
    assert.throws(() => s.resolveManually(f, 2026, 'no-earnings'));
    s.resolveManually(f, 2026, 'manual');
    assert.equal(s.status(f, 2026), 'manual');
});
test('changing historical input mode or values invalidates the reviewed year', () => {
    const s = create();
    let f = fields();
    const periods = earlyPeriodDefinitions(1992).map((p) => ({ period: p.period, regular: '', bonus: '', days: '' }));
    f = edit(f, 1992, { earlyPeriods: periods });
    assert.equal(hasEnteredValues(f.rows.find((r) => r.year === 1992)), false);
    s.resolveManually(f, 1992, 'no-earnings');
    f = edit(f, 1992, { earlyPeriods: periods.map((p, i) => (i ? p : { ...p, regular: '30000', days: '31' })) });
    assert.equal(s.status(f, 1992), 'changed');
    s.resolveManually(f, 1992, 'manual');
    f = edit(f, 1992, { earlyPeriods: undefined, capConfirmed: true, regular: '30000', days: '31' });
    assert.equal(s.status(f, 1992), 'changed');
});
test('conditional benefits cannot be marked ordinary or as no earnings', () => {
    const l = fixture();
    l.earnings[0].category = 'conditional-benefit';
    const s = new PrefillSession(reviewRegistry(l, start));
    const f = fields();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.planTransfer(f, [2006]));
    assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
    assert.throws(() => s.resolveManually(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'manual'));
});
test('structural and unconfirmed coverage failures cannot be bypassed by manual confirmation', () => {
    for (const l of [
        { ...fixture(), issues: [{ page: 1, code: 'invalid-row' }] },
        { ...fixture(), serviceStatements: [] },
    ]) {
        const s = new PrefillSession(reviewRegistry(l, start));
        assert.equal(s.status(fields(), 2006), 'unsupported');
        assert.throws(() => s.resolveManually(fields(), 2006, 'no-earnings'));
    }
});
test('date changes, duplicate selections, missing and duplicate target years fail closed', () => {
    const s = create();
    const f = fields();
    assert.throws(() => s.planTransfer(f, [2006, 2006]));
    assert.throws(() => s.pending({ ...f, start: '2026-11-01' }));
    assert.throws(() => s.resolveManually({ ...f, start: '2026-11-01' }, 2006, 'no-earnings'));
    assert.throws(() => s.planTransfer({ ...f, rows: f.rows.filter((r) => r.year !== 2006) }, [2006]));
    assert.throws(() => s.planTransfer({ ...f, rows: [...f.rows, f.rows.find((r) => r.year === 2006)] }, [2006]));
});

test('batch confirmation lists only blank undocumented years and is atomic', () => {
    const s = create();
    let f = fields();
    const allowed = s.blankReviewYears(f);
    assert.equal(allowed.length, 19);
    assert.ok(allowed.includes(2026));
    assert.ok(!allowed.includes(2006));
    assert.throws(() => s.resolveBlankYears(f, [1988, 2006]));
    assert.equal(s.status(f, 1988), 'pending');
    assert.throws(() => s.resolveBlankYears(f, [1988, 1988]));
    f = edit(f, 1989, { regular: '0' });
    assert.ok(!s.blankReviewYears(f).includes(1989));
    s.resolveBlankYears(f, [1988, 2026]);
    assert.equal(s.status(f, 1988), 'no-earnings');
    assert.equal(s.status(f, 2026), 'no-earnings');
    f = edit(f, 2026, { regular: '500' });
    assert.equal(s.status(f, 2026), 'changed');
    assert.ok(!s.blankReviewYears(f).includes(2026));
});
test('a year with insurance-only evidence is never batch-confirmable', () => {
    const l = fixture();
    l.earnings = l.earnings.filter((r) => !r.start.startsWith('2006'));
    const s = new PrefillSession(reviewRegistry(l, start));
    assert.ok(!s.blankReviewYears(fields()).includes(2006));
    assert.throws(() => s.resolveBlankYears(fields(), [2006]));
});

test('simplified mode is opt-in, records partial transfer, and invalidates edited rows', () => {
    const l = fixture();
    const r = l.earnings[0];
    r.end = '2006-06-30';
    r.regular = 1800000;
    l.earnings.push({
        ...r,
        serial: 50,
        start: '2006-07-01',
        end: '2006-12-31',
        category: 'conditional-benefit',
        regular: null,
        contributionBase: 100000,
    });
    const s = new PrefillSession(reviewRegistry(l, start));
    let f = fields();
    assert.throws(() => s.planTransfer(f, [2006]));
    assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
    s.enableSimplified();
    f = write(f, s.planTransfer(f, [2006]));
    s.confirmTransfer(f, [2006]);
    assert.equal(s.status(f, 2006), 'partial');
    assert.deepEqual(s.incompleteYears(f), [2006]);
    f = edit(f, 2006, { bonus: '10' });
    assert.equal(s.status(f, 2006), 'changed');
    assert.ok(s.pending(f).includes(2006));
    s.resolveSimplified(f, 2006, 'simplified-manual');
    assert.deepEqual(s.incompleteYears(f), [2006]);
});
test('omitting an unresolved year is distinct from independently verified no earnings', () => {
    const l = fixture();
    l.earnings[0].category = 'conditional-benefit';
    const s = new PrefillSession(reviewRegistry(l, start));
    let f = fields();
    s.enableSimplified();
    assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
    assert.throws(() => s.resolveSimplified(f, 2006, 'simplified-manual'));
    s.resolveSimplified(f, 2006, 'omitted');
    assert.equal(s.status(f, 2006), 'omitted');
    assert.deepEqual(s.incompleteYears(f), [2006]);
    assert.throws(() => s.resolveSimplified(f, 1988, 'omitted'));
    f = edit(f, 2006, { regular: '10' });
    assert.equal(s.status(f, 2006), 'changed');
});
test('simplified mode cannot bypass unknown document layout or coverage', () => {
    for (const extra of [{ issues: [{ page: 1, code: 'invalid-row' }] }, { serviceStatements: [] }]) {
        const s = new PrefillSession(reviewRegistry({ ...fixture(), ...extra }, start));
        s.enableSimplified();
        assert.throws(() => s.resolveSimplified(fields(), 2006, 'omitted'));
        assert.equal(s.status(fields(), 2006), 'unsupported');
    }
});

test('ordinary engine consumes reviewed partial inputs without altering service time or bypassing coverage', () => {
    const l = fixture();
    const r = l.earnings[0];
    r.end = '2006-12-30';
    r.regular = 3500000;
    l.earnings.push({
        ...r,
        serial: 50,
        start: '2006-12-31',
        end: '2006-12-31',
        category: 'conditional-benefit',
        regular: null,
        contributionBase: 100,
    });
    const s = new PrefillSession(reviewRegistry(l, start));
    s.enableSimplified();
    let f = fields();
    const years = s.review.years.filter((y) => y.candidate || y.partialCandidate).map((y) => y.year);
    f = write(f, s.planTransfer(f, years));
    s.confirmTransfer(f, years);
    s.resolveBlankYears(f, s.blankReviewYears(f));
    assert.deepEqual(s.pending(f), []);
    assert.deepEqual(s.incompleteYears(f), [2006]);
    assert.equal(f.years, '40');
    const calc = calculateForm({ ...f, confirmed: true });
    assert.ok(calc.final > 0);
    assert.equal(calc.days, 7304);
});

test('explicit EKHO is not manually reclassified or omitted in incomplete mode', () => {
    const l = fixture();
    l.earnings[0].category = 'ekho';
    const s = new PrefillSession(reviewRegistry(l, start));
    const f = fields();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
    assert.throws(() => s.resolveManually(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'manual'));
    s.enableSimplified();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
    assert.throws(() => s.resolveSimplified(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'simplified-manual'));
});

test('partially recognised insurance cannot be silently omitted in incomplete mode', () => {
    const l = fixture();
    l.insurance[0].recognisedDays--;
    l.serviceStatements[0].days--;
    const s = new PrefillSession(reviewRegistry(l, start)),
        f = fields();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
    s.enableSimplified();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
});

for (const category of ['employee', 'contractor', 'company-member'])
    test(`unresolved ${category} earnings cannot be manually overridden or omitted`, () => {
        const l = fixture();
        l.earnings[0].category = category;
        l.earnings.push({ ...l.earnings[0], serial: 99 });
        const s = new PrefillSession(reviewRegistry(l, start)),
            f = fields(),
            filled = edit(f, 2006, { regular: '3600000', days: '365' });
        assert.equal(s.status(f, 2006), 'unsupported');
        assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
        assert.throws(() => s.resolveManually(filled, 2006, 'manual'));
        s.enableSimplified();
        assert.equal(s.status(f, 2006), 'unsupported');
        assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
        assert.throws(() => s.resolveSimplified(filled, 2006, 'simplified-manual'));
        assert.throws(() => s.planTransfer(f, [2006]));
        assert.equal(s.planTransfer(f, [2007]).length, 1);
    });

test('unresolved profit sharing cannot be manually reclassified or omitted in incomplete mode', () => {
    const l = fixture();
    l.earnings[0].profitShare = 1000;
    const s = new PrefillSession(reviewRegistry(l, start)),
        f = fields();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
    s.enableSimplified();
    assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
    assert.throws(() => s.planTransfer(f, [2006]));
});

test('separate paid sick leave cannot be omitted or manually overridden in either review mode', () => {
    const l = fixture();
    l.earnings[0].paidSickLeaveEvidence = true;
    const s = new PrefillSession(reviewRegistry(l, start)),
        f = fields();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
    s.enableSimplified();
    assert.equal(s.status(f, 2006), 'unsupported');
    assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
});

test('post-2012 sole-proprietor regime cannot be omitted or partially transferred in incomplete mode', () => {
    const l = fixture(),
        w = l.earnings.find((w) => w.start === '2013-01-01');
    Object.assign(w, { category: 'self-employed', regular: null, contributionBase: 3600000 });
    l.insurance.find((i) => i.start === w.start).category = 'self-employed';
    const s = new PrefillSession(reviewRegistry(l, start)),
        f = fields();
    s.enableSimplified();
    assert.equal(s.status(f, 2013), 'unsupported');
    assert.throws(() => s.resolveSimplified(f, 2013, 'omitted'));
    assert.throws(() =>
        s.resolveSimplified(edit(f, 2013, { regular: '3600000', days: '365' }), 2013, 'simplified-manual'),
    );
    assert.throws(() => s.planTransfer(f, [2013]));
});

for (const table of ['insurance', 'earnings'])
    test(`explicit KATA in ${table} cannot be reclassified or omitted`, () => {
        const l = fixture();
        l[table][0].kataEvidence = true;
        const s = new PrefillSession(reviewRegistry(l, start)),
            f = fields();
        assert.equal(s.status(f, 2006), 'unsupported');
        assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
        assert.throws(() => s.resolveManually(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'manual'));
        s.enableSimplified();
        assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
        assert.throws(() =>
            s.resolveSimplified(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'simplified-manual'),
        );
    });

for (const table of ['insurance', 'earnings'])
    test(`agricultural producer evidence in ${table} cannot be reclassified or omitted`, () => {
        const l = fixture();
        l[table][0].agriculturalProducerEvidence = true;
        const s = new PrefillSession(reviewRegistry(l, start)),
            f = fields();
        assert.equal(s.status(f, 2006), 'unsupported');
        assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
        assert.throws(() => s.resolveManually(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'manual'));
        s.enableSimplified();
        assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
        assert.throws(() =>
            s.resolveSimplified(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'simplified-manual'),
        );
        assert.throws(() => s.planTransfer(f, [2006]));
    });

for (const table of ['insurance', 'earnings'])
    test(`casual employment evidence in ${table} cannot be reclassified or omitted`, () => {
        const l = fixture();
        l[table][0].casualEmploymentEvidence = true;
        const s = new PrefillSession(reviewRegistry(l, start)),
            f = fields();
        assert.equal(s.status(f, 2006), 'unsupported');
        assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
        assert.throws(() => s.resolveManually(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'manual'));
        s.enableSimplified();
        assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
        assert.throws(() =>
            s.resolveSimplified(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'simplified-manual'),
        );
        assert.throws(() => s.planTransfer(f, [2006]));
    });

for (const table of ['insurance', 'earnings'])
    test(`cooperative evidence in ${table} cannot be reclassified or omitted`, () => {
        const l = fixture();
        l[table][0].agriculturalCooperativeEvidence = true;
        const s = new PrefillSession(reviewRegistry(l, start)),
            f = fields();
        assert.equal(s.status(f, 2006), 'unsupported');
        assert.throws(() => s.resolveManually(f, 2006, 'no-earnings'));
        assert.throws(() => s.resolveManually(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'manual'));
        s.enableSimplified();
        assert.throws(() => s.resolveSimplified(f, 2006, 'omitted'));
        assert.throws(() =>
            s.resolveSimplified(edit(f, 2006, { regular: '100', days: '1' }), 2006, 'simplified-manual'),
        );
    });
