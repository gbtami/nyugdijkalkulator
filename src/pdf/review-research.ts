import { baselineAssumptions } from './review-copy.js';
import { cooperativeConditionalProjection } from './cooperative-conditional-projection.js';
import { el, number } from './review-dom.js';
import { renderResultQualifications } from './review-qualifications.js';
import type { PdfResultQualifications, ResultQualification } from './estimate-types.js';

type CooperativeProjection = NonNullable<ReturnType<typeof cooperativeConditionalProjection>>;
export const cooperativeResearchExplanation =
    'A közölt szövetkezeti kereseteket teljes, beszámítható adóköteles keresetnek feltételezzük. Az elismert szolgálati idő megmarad. A szövetkezeti időszakokra nulla kizárt osztónapot feltételezünk; ez nem igazolt tény, a 10 órás munkanapokból nem vezethető le. 1993 előtt a különleges 30 napos adószámítási változatot használjuk (a pontos értelmezés nem igazolt), a végső havi átlagnál a 365/12 szorzót. A járulékbesorolás és a tényleges plafonelszámolás nem igazolt.';
export const cooperativeRangeExplanation =
    'A legkisebb és legnagyobb tesztelt összeg nem jogi alsó és felső határ; a tényleges nyugdíj mindkettőtől eltérhet. Nem választjuk ki a magasabb összeget. A későbbi keresetek hozzáadása és a MÁK-export ebben a kutatási változatban nem támogatott.';
export const cooperativeModelLabels: Record<string, string> = {
    mixedTaxPeriod: '10%-os levonási feltételezés, vegyes különleges adóidőszak',
    'pensionOnly/thirtyDay': '10%-os levonás, különleges adóidőszak',
    'pensionAndWorker/thirtyDay': '10,2%-os levonás, különleges adóidőszak',
    'pensionHealth/thirtyDay': '10%-os levonás, különleges adóidőszak',
    'pensionHealthAndWorker/thirtyDay': '11%-os levonás, különleges adóidőszak',
    pensionHealth: '10% szövetkezeti, 11% munkaviszonyi levonás',
    pensionHealthAndWorker: '11%-os levonás',
    uniformWorkerLevy: '11% az összes közölt keresetre',
    cooperativeLevyExemptMinimumAllocation:
        '10% a feltételezett legkisebb szövetkezeti részre, 11% a fennmaradó részre',
    cooperativeLevyExemptMaximumAllocation:
        '10% a feltételezett legnagyobb szövetkezeti részre, 11% a fennmaradó részre',
};
export function cooperativeQualifications(p: CooperativeProjection): PdfResultQualifications {
    const q = p.qualifications,
        flags: ResultQualification[] = ['conditional-assumptions'];
    if (q.missingEarningsYears.length) flags.push('known-earnings-only');
    if (q.benefitContinuityYears.length) flags.push('unverified-benefit-continuity');
    if (q.incompleteBenefitYears.length) flags.push('incomplete-benefit-evidence');
    if (q.benefitEfo) flags.push('unverified-benefit-efo-divisor');
    if (q.deferredBenefitYears.length) flags.push('deferred-favourable-calculation');
    return {
        history: q.history,
        earlierHistory: q.earlierHistory,
        uncoveredAfterStatementDays: q.uncoveredAfterStatementDays,
        missingEarningsYears: q.missingEarningsYears,
        benefitYears: q.deferredBenefitYears,
        benefitContinuityYears: q.benefitContinuityYears,
        incompleteBenefitYears: q.incompleteBenefitYears,
        simplified: flags,
        detailed: flags,
    };
}
export function cooperativeDisclosure(p: CooperativeProjection, includeQualifications = true): HTMLElement {
    const details = el('div');
    details.append(
        el('p', `Érintett szövetkezeti évek: ${p.cooperativeYears.join(', ')}.`),
        el('p', cooperativeResearchExplanation),
    );
    const years = p.cooperativeYears;
    if (years.some((y) => y <= 1990))
        details.append(
            el(
                'p',
                '1988–1990 érintett évei: 10%-os levonást feltételezünk, a szövetkezeti és munkabért együtt adóztatjuk.',
            ),
        );
    if (years.includes(1991)) details.append(el('p', '1991: 10% és 10,2% levonási változat.'));
    if (years.includes(1992))
        details.append(el('p', '1992: 10% és 11% levonási változat, az év közbeni járulékváltozással.'));
    if (years.includes(1993))
        details.append(
            el(
                'p',
                '1993: 10% vagy 11% szövetkezeti levonás, 11% munkaviszonyi levonás. Összesített JENYI-keresetnél az összeg feltételezett megoszlásának két szélső változatát és az egységes 11%-ot vizsgáljuk; a tényleges megoszlást nem ismerjük.',
            ),
        );
    details.append(el('p', cooperativeRangeExplanation));
    if (includeQualifications) details.append(renderResultQualifications(cooperativeQualifications(p), 'simplified'));
    const assumptions = el('details');
    assumptions.append(el('summary', 'A kutatási számítás további feltételezései'));
    const list = el('ul');
    for (const a of p.assumptions.otherPreparationAssumptions)
        list.append(
            el(
                'li',
                includeQualifications
                    ? baselineAssumptions[a]
                    : baselineAssumptions[a].replace('Külön megerősített, hiányzó', 'Feltételezett, hiányzó'),
            ),
        );
    assumptions.append(list);
    details.append(assumptions);
    return details;
}

/** Both modes and both hypotheses are equally prominent; no selected amount. */
export function researchAmounts(
    modes: readonly (readonly [string, readonly (readonly [string, number])[], number])[],
    differenceLabel: string,
): HTMLElement {
    const cards = el('div');
    cards.className = 'pdf-research-amounts';
    for (const [mode, values, difference] of modes) {
        const card = el('div');
        card.className = 'pdf-research-mode';
        card.append(el('h5', mode));
        const endpoints = el('div');
        endpoints.className = 'pdf-research-endpoints';
        for (const [label, value] of values) {
            const endpoint = el('div'),
                amount = el('p', `${number.format(value)} Ft/hó`);
            amount.className = 'amount';
            endpoint.append(el('p', label), amount);
            endpoints.append(endpoint);
        }
        card.append(endpoints, el('p', `${differenceLabel}: ${number.format(difference)} Ft/hó.`));
        cards.append(card);
    }
    return cards;
}

// The original opt-in controls remain available to development/parity tests.
// A public-facing local preview is a separate presentation, not applicant
// consent. Hypothetical tokens are confined to that render; only a deliberate
// follow-on action can issue fresh accepted tokens for later earnings.
