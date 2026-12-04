import test from 'node:test';
import assert from 'node:assert/strict';
import {
    amStampBaseReference as am,
    fixedEfoBaseReference as fixed,
    efoDailyBaseReference as efo,
    efoReferenceRegime,
    efoIntervalBaseCandidates,
} from '../dist/pdf/casual-employment-reference.js';
for (const [stamp, base] of [
    [400, 2700],
    [700, 3600],
    [900, 4500],
    [1100, 5400],
])
    test(`AM final schedule ${stamp}`, () => {
        assert.equal(am('2007-04-01', stamp), base);
        assert.equal(am('2010-03-31', stamp), base);
    });
for (const date of ['1997-01-01', '1997-09-01', '2007-03-31', '2010-04-01', '2010-07-31', '2008-02-30'])
    test(`AM outside verified schedule ${date}`, () => assert.equal(am(date, 400), undefined));
for (const levy of [0, 399, 401, 1000, NaN])
    test(`unknown AM stamp ${levy}`, () => assert.equal(am('2008-01-01', levy), undefined));
for (const [levy, base] of [
    [500, 1370],
    [1000, 2740],
])
    test(`fixed EFO levy ${levy}`, () => {
        for (const date of ['2010-08-01', '2012-02-29', '2022-06-30']) assert.equal(fixed(date, levy), base);
    });
for (const date of ['2010-07-31', '2022-07-01', '2026-01-01', '2020-02-30'])
    test(`fixed EFO outside reference ${date}`, () => assert.equal(fixed(date, 500), undefined));
test('fixed EFO refuses unknown levy', () => assert.equal(fixed('2019-01-01', 3000), undefined));
for (const [date, seasonal, casual, film] of [
    ['2022-07-01', 2800, 5600, 5600],
    ['2022-12-31', 2800, 5600, 5600],
    ['2023-01-01', 3200, 6500, 6500],
    ['2023-11-30', 3200, 6500, 6500],
    ['2023-12-01', 3700, 7500, 7500],
    ['2024-12-31', 3700, 7500, 7500],
    ['2025-01-01', 4100, 8100, 8100],
    ['2025-02-01', 4100, 8100, 8100],
    ['2025-02-02', 6100, 12200, 8100],
    ['2025-12-31', 6100, 12200, 8100],
    ['2026-01-01', 6800, 13600, 27100],
    ['2026-12-31', 6800, 13600, 27100],
])
    test(`percentage-based EFO official daily references ${date}`, () => {
        assert.equal(efo(date, date, 'agricultural-seasonal'), seasonal);
        assert.equal(efo(date, date, 'tourism-seasonal'), seasonal);
        assert.equal(efo(date, date, 'casual'), casual);
        assert.equal(efo(date, date, 'film-extra'), film);
    });
test('2025 reform requires relationship inception not just work date', () => {
    assert.equal(efo('2025-02-03', '2025-02-01', 'casual'), 8100);
    assert.equal(efo('2025-02-03', '2025-02-02', 'casual'), 12200);
});
test('2026 work date and explicitly confirmed additional agricultural tier', () => {
    assert.equal(efo('2026-01-01', '2025-12-31', 'film-extra'), 27100);
    assert.equal(efo('2026-06-01', '2026-06-01', 'agricultural-additional'), 10200);
    assert.equal(efo('2025-06-01', '2025-06-01', 'agricultural-additional'), undefined);
});
for (const [date, start, kind] of [
    ['2022-06-30', '2022-06-30', 'casual'],
    ['2022-07-01', '2022-06-30', 'casual'],
    ['2027-01-01', '2027-01-01', 'casual'],
    ['2026-02-30', '2026-02-01', 'casual'],
    ['2026-01-01', '2026-01-02', 'casual'],
    ['2026-01-01', '2025-02-30', 'casual'],
    ['2026-01-01', '2026-01-01', 'unknown'],
    ['2026-01-01', undefined, 'casual'],
])
    test(`invalid or unsupported EFO reference ${date} ${start} ${kind}`, () =>
        assert.equal(efo(date, start, kind), undefined));

// Date classification is not a classification of the person's levy or status.
for (const [start, end, regime] of [
    ['2010-03-31', '2010-03-31', 'outside-efo-period'],
    ['2010-03-31', '2010-04-01', 'cross-regime'],
    ['2010-04-01', '2010-07-31', 'transitional-2010'],
    ['2010-07-31', '2010-08-01', 'cross-regime'],
    ['2010-08-01', '2010-08-01', 'fixed'],
    ['2022-06-30', '2022-07-01', 'cross-regime'],
    ['2022-07-01', '2026-12-31', 'percentage'],
    ['2026-12-31', '2027-01-01', 'cross-regime'],
    ['2010-04-31', '2010-05-01', 'invalid-interval'],
    ['2010-07-31', '2010-04-01', 'invalid-interval'],
    ['2009-01-01', '2027-01-01', 'cross-regime'],
])
    test(`EFO calendar reference ${start} ${end}`, () => {
        assert.equal(efoReferenceRegime(start, end), regime);
        if (regime !== 'fixed' && regime !== 'percentage') assert.deepEqual(efoIntervalBaseCandidates(start, end), []);
    });
