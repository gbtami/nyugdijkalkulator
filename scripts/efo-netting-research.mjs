// Synthetic sensitivity only. No PDF input, no official form transfer,
// no legal selection of a deduction rate, and no public estimator option.
import { pathToFileURL } from 'node:url';
import { employeeRate, yearDays } from '../dist/historical.js';
import { annualNotionalTax, netEarnings } from '../dist/net-earnings.js';
import { calculatePension, pensionAmount } from '../dist/pension.js';
import { roundProduct } from '../dist/rounding.js';
import { fixedEfoBaseReference, efoDailyBaseReference } from '../dist/pdf/casual-employment-reference.js';

export function syntheticEfoNettingComparison(year) {
    if (!Number.isInteger(year) || year < 2010 || year > 2025)
        throw new RangeError('Synthetic completed income years 2010–2025 only');
    // Twenty hypothetical casual days wholly within ordinary paid coverage,
    // spread across September and October. Hold all service/divisor days fixed.
    const date = `${year}-09-01`;
    const base = 20 * (year < 2022 ? fixedEfoBaseReference(date, 1000) : efoDailyBaseReference(date, date, 'casual'));
    const earnings = Array.from({ length: 21 }, (_, i) => ({
        year: 2005 + i,
        days: yearDays(2005 + i),
        regular: i < 5 ? 1200000 : 3600000,
        bonus: 0,
        exempt: 0,
    }));
    const row = earnings.find((r) => r.year === year);
    const ordinary = row.regular;
    row.regular += base;
    if (year <= 2012) Object.assign(row, { capAlreadyApplied: true, capDays: row.days, assumedEfoOutsideCap: base });
    const serviceDays = earnings.reduce((n, r) => n + r.days, 0);
    const input = {
        start: '2026-01-01',
        historyConfirmed: true,
        serviceDays,
        amountServiceDays: serviceDays,
        pensionType: 'full',
        delayDays: 0,
        earnings,
    };
    const baseline = calculatePension(input),
        annual = netEarnings(row);
    const ordinaryAfter = roundProduct(ordinary, 1000 - Math.round(employeeRate(year) * 10), 1000);
    const alternatives = [
        ['ordinary-fallback', annual.regularAfterContributions],
        ['hypothetical-10-percent', ordinaryAfter + roundProduct(base, 9, 10)],
        ['hypothetical-zero', ordinaryAfter + base],
    ];
    return {
        year,
        base,
        ordinaryRate: employeeRate(year),
        alternatives: alternatives.map(([hypothesis, R]) => {
            const { tax } = annualNotionalTax(year, row.days, R, annual.bonusAfterContributions);
            const net = R + annual.bonusAfterContributions - tax;
            const valorised = roundProduct(net, annual.factorThousandths, 1000);
            const final = pensionAmount(
                baseline.total - annual.valorised + valorised,
                baseline.days,
                serviceDays,
                'full',
                0,
                serviceDays,
            ).final;
            return { hypothesis, annualNet: net, final, delta: final - baseline.final };
        }),
    };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    if (process.argv.length !== 2) throw new Error('No external inputs accepted; synthetic research only');
    console.log(
        'Synthetic sensitivity only; all hypotheses use the existing annual notional tax stage. Not legally validated alternatives.',
    );
    for (const year of [2012, 2019, 2025]) {
        const result = syntheticEfoNettingComparison(year);
        console.log(`${year}: EFO base ${result.base} HUF, ordinary contribution rate ${result.ordinaryRate}%`);
        console.table(result.alternatives);
    }
}
