// Local developer-only private export. Never contacts MÁK, saves observations,
// or includes identifiers, source rows, PDF paths or original text.
import { prepareSimplifiedPdf, estimateSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { fillOfficialForm } from './official-form.mjs';
import { requirePrivateProposalConfirmations } from './pdf-private-proposal-policy.mjs';

export function privateMakFill(review, acceptance = { confirmations: [] }) {
    const p = prepareSimplifiedPdf(review, acceptance);
    if (p.status !== 'prepared') throw Error('Preparation unavailable');
    if (p.years.some((y) => y.monthlyContributionFloor))
        throw Error('Monthly contribution floor scenario not independently verified for official form');
    if (p.input.earnings.some((r) => r.assumedEkhoBase !== undefined))
        throw Error('EKHO scenario not representable on official form');
    if (p.years.some((y) => y.status === 'mixed-regime-scenario'))
        throw Error('Mixed regime scenario not independently verified for official form');
    if (p.years.some((y) => y.status === 'cooperative-scenario'))
        throw Error('Cooperative scenario not independently verified for official form');
    if (p.years.some((y) => y.status === 'composed-mandate-scenario'))
        throw Error('Concurrent mandate scenario not independently verified for official form');
    if (p.years.some((y) => y.status === 'taxable-unemployment-efo-scenario'))
        throw Error('EFO benefit research scenario not independently verified for official form');
    if (p.years.some((y) => y.status === 'concurrent-efo-scenario'))
        throw Error('EFO scenario not independently verified for official form');
    if (p.years.some((y) => y.status === 'overlapping-wage-scenario'))
        throw Error('Overlapping wage scenario not independently verified for official form');
    if (
        p.years.some(
            (y) =>
                y.status === 'partial-insurance-baseline' &&
                (y.trace.historicalCeiling !== undefined || y.trace.transitionCeiling),
        )
    )
        throw Error('Historical unpaid leave scenario not independently verified for official form');
    if (p.years.some((y) => y.status === 'jenyi-baseline' && y.trace.assumedSicknessDays !== undefined))
        throw Error('Conditional 1993 JENYI sickness scenario not independently verified for official form');
    if (p.years.some((y) => y.status === 'historical-unemployment-scenario'))
        throw Error('Historical unemployment exclusion not independently verified for official form');
    requirePrivateProposalConfirmations(review, p.years, acceptance, 'mak');
    const estimate = estimateSimplifiedPdf(review, acceptance);
    if (estimate.status !== 'calculated') throw Error('Preparation unavailable');
    const result = estimate.result.simplified;
    const qualifications = estimate.qualifications;
    const endDate = new Date(Date.parse(p.input.start) - 86400000).toISOString().slice(0, 10);
    const officialMinimum = Math.ceil((Date.parse(p.input.start) - Date.UTC(1988, 0, 1)) / 86400000 / 2);
    if (
        result.days !== result.actualDays ||
        result.days < officialMinimum ||
        result.serviceYears < 15 ||
        p.input.delayDays !== 0
    )
        throw Error('Not representable on official form');
    // MÁK has separate Jan–Feb and Mar–Dec rows. Do not invent a split.
    if (p.input.earnings.some((r) => r.year === 1992 || (r.year > 1990 && r.exempt !== 0)))
        throw Error('Annual input not representable on official form');
    const rows = p.input.earnings.map(({ year, regular, bonus, exempt, days }) => ({
        period: `${year}-01-01`,
        regular,
        bonus,
        exempt,
        days,
    }));
    const years = Math.min(50, result.serviceYears);
    return {
        snippet: `/* Local diagnostic; not a complete or official estimate. Qualifications: ${JSON.stringify(qualifications)} */\n(${fillOfficialForm.toString()})(${JSON.stringify(rows)}, ${JSON.stringify(endDate)}, ${years}, true)`,
        endDate,
        years,
        days: result.days,
        final: result.final,
        qualifications,
    };
}
