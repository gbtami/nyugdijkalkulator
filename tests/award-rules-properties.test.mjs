import test from 'node:test';
import assert from 'node:assert/strict';
import { awardRules, award2026 } from '../dist/award-rules.js';
import { pensionAmount, pensionAmountForAward } from '../dist/pension.js';
import { netEarningsForAward } from '../dist/net-earnings.js';

test('award rules are explicitly selected, immutable and reject unsupported years', () => {
    assert.equal(awardRules(2026), award2026);
    assert.ok(Object.isFrozen(award2026));
    assert.ok(Object.isFrozen(award2026.degression));
    for (const year of [2025, 2027, NaN]) {
        assert.throws(() => awardRules(year), /Only 2026/);
        assert.throws(() => pensionAmountForAward(year, 1200000, 365, 7300, 'full', 0), /Only 2026/);
        assert.throws(
            () => netEarningsForAward({ year: 2020, days: 365, regular: 1200000, bonus: 0, exempt: 0 }, year),
            /Only 2026/,
        );
    }
});

test('seeded final-stage invariants, seed 0x3902026, 20000 synthetic cases', () => {
    let state = 0x3902026;
    const next = (n) => {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        return (state >>> 0) % n;
    };
    for (let i = 0; i < 20000; i++) {
        const service = 5475 + next(14500),
            amount = 1 + next(service),
            days = 1 + next(15000);
        const type = service >= 7300 ? 'full' : 'partial',
            delay = type === 'full' ? next(service + 1) : 0;
        const gross = next(1000000000),
            args = [gross, days, amount, type, delay, service];
        const r = pensionAmount(...args);
        const label = `seed=0x3902026 iteration=${i}`;
        assert.ok(Number.isSafeInteger(r.final) && r.final >= r.base && r.final % 5 === 0, label);
        assert.ok(r.base <= r.degressed, label);
        assert.ok(pensionAmount(gross + 100000, days, amount, type, delay, service).final >= r.final, label);
        assert.ok(
            pensionAmount(gross, days, Math.min(service, amount + 365), type, delay, service).final >= r.final,
            label,
        );
        assert.deepEqual(pensionAmountForAward(2026, ...args), r, label);
    }
});
