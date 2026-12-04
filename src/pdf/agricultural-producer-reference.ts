import { yearDays } from '../historical.js';
import { netEarnings, progressiveTax } from '../net-earnings.js';
import { roundProduct } from '../rounding.js';
import { proportionalPeriodService, type ProportionalServiceTrace } from './proportional-service.js';

/** Research only, not PDF preparation. A confirmed complete pension contribution
 * base and fully recognised, contributory calendar interval are prerequisites.
 * Tny 39(2) applies after 2007; no inference from agricultural revenue, tax,
 * subsidies, contributions paid or insurance dates alone. Avoid 2020 transition
 * and later regime changes until separately audited. */
export function agriculturalProducerServiceReference(
    start: string,
    end: string,
    base: number,
    recognisedDays: number,
): ProportionalServiceTrace | undefined {
    if (start < '2008-01-01' || end > '2019-12-31') return;
    const trace = proportionalPeriodService(start, end, base);
    if (!trace || trace.insuredDays !== recognisedDays) return;
    return trace;
}

/** Research-only comparison for 2026 awards, a single fully recognised and
 * contributory calendar year of old-Tbj producer earnings, 2013–2019.
 * The caller must independently establish the full eligible contribution base
 * and the earning days. The former 6%-of-revenue award rule was repealed in
 * 2025; never apply that reduction or infer the regime from a low base.
 * Compare, do not select, candidate notional deductions based on Tbj 30/A.
 * Neither candidate is an independently validated pension netting rule. */
export function agriculturalProducerFullYearNettingReference(year: number, base: number, recognisedDays: number) {
    if (!Number.isInteger(year) || year < 2013 || year > 2019 || recognisedDays !== yearDays(year)) return;
    const service = agriculturalProducerServiceReference(`${year}-01-01`, `${year}-12-31`, base, recognisedDays);
    if (!service) return;
    const baseline = netEarnings({ year, regular: base, bonus: 0, exempt: 0, days: recognisedDays });
    // In this full-year, regular-only, post-2012 scenario there is no annualisation,
    // supplement or notional credit. Use the same tax, rounding and valorisation
    // as the baseline, changing only the candidate contribution component.
    const candidate = (rateTenths: number) => {
        const afterContributions = roundProduct(base, 1000 - rateTenths, 1000);
        const tax = progressiveTax(year, afterContributions);
        const net = afterContributions - tax;
        return {
            rate: rateTenths / 10,
            afterContributions,
            contributions: base - afterContributions,
            tax,
            net,
            valorised: roundProduct(net, baseline.factorThousandths, 1000),
        };
    };
    return { service, baseline, candidates: { ordinaryOrHigherBase: candidate(170), reducedBase: candidate(140) } };
}
