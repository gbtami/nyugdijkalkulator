// Research only: deliberately unsupported annual inputs, not pension estimates.
import { cases, formRows, periodEnd, serviceYears } from '../tests/oracle/cases.mjs';
import { fillOfficialForm } from './official-form.mjs';

const base = cases.find((c) => c.id === 'service-40');
const baseRows = formRows(base);
const payment = (period, regular, bonus) => ({ period, days: 0, regular, bonus, exempt: 0 });
// For a prior-year gap, retain 2006–2024
// and adding an independently invented, below-ceiling 2005 wage year.
const earlierRows = [
    { period: '2005-01-01', days: 365, regular: 1200000, bonus: 0, exempt: 0 },
    ...baseRows.filter((r) => r.period !== '2025-01-01'),
];
const probes = {
    'award-bonus': [...baseRows, payment('2026-01-01', 0, 1200000)],
    'award-regular': [...baseRows, payment('2026-01-01', 1200000, 0)],
    'prior-control': earlierRows,
    'prior-bonus': [...earlierRows, payment('2025-01-01', 0, 1200000)],
};
const [command = 'list', id] = process.argv.slice(2);
if (command === 'list') console.log(Object.keys(probes).join('\n'));
else {
    if (!Object.hasOwn(probes, id)) throw Error('Unknown zero-day research probe');
    const rows = probes[id];
    if (command === 'show') {
        console.log(
            `Research only: ${id}; service years ${serviceYears(base)}; period end ${periodEnd(base)}; divisor days ${rows.reduce((s, r) => s + r.days, 0)}. Omitted rows blank.`,
        );
        console.table(rows);
    } else if (command === 'fill') {
        console.log(
            `(${fillOfficialForm.toString()})(${JSON.stringify(rows)}, ${JSON.stringify(periodEnd(base))}, ${serviceYears(base)})`,
        );
    } else throw Error('Use list, show ID or fill ID');
}
