import { el, number } from './review-dom.js';
import type { PdfResultQualifications, ResultQualification } from './estimate-types.js';

// Keep each qualification beside its own amount, not in expert details.
// A detailed benefit choice does not retroactively qualify the simple amount.
export function renderResultQualifications(
    q: PdfResultQualifications,
    mode: 'simplified' | 'detailed',
    compact = false,
): HTMLElement {
    const panel = el('div');
    panel.className = 'pdf-result-qualifications';
    const flags = q[mode];
    if (flags === null) return panel;
    const labels: Record<ResultQualification, string> = {
        'unverified-benefit-efo-divisor':
            'Nem igazolt EFO-osztónapok és ellátáskizárás (2020): kutatási számítás, nem teljes nyugdíjbecslés.',
        'supported-estimate':
            'Becslés a támogatott szabályok és a rendelkezésre álló adatok alapján; nem hatósági számítás.',
        'conditional-assumptions': 'Feltételezésen alapuló számítás; a feltételezések nem igazolt történeti tények.',
        'unverified-benefit-continuity': `Nem igazolt ellátási folytonosság (${q.benefitContinuityYears?.join(', ')}): a JENYI bér és a történeti ellátás kizárása feltételezés. Kutatási számítás, nem teljes nyugdíjbecslés.`,
        'incomplete-benefit-evidence': `Hiányos ellátási adatok (${q.incompleteBenefitYears?.join(', ')}): a hiányzó ellátási összeg ismeretlen, nem nulla.`,
        'known-earnings-only': `Hiányos kereseti adatok (${q.missingEarningsYears.join(', ')}): csak az ismert keresetekkel végzett kutatási számítás, nem teljes nyugdíjbecslés. A hiányzó kereset nem nulla.`,
        'deferred-favourable-calculation': `Kedvezőbb ellátásszámítás ebben a változatban nem történt (${q.benefitYears.join(', ')}); a kedvezőbb beszámítás nem eldöntött.`,
    };
    const lowWageWarning = q.partTimeBelowMinimumMonths?.length
        ? `A megadott havi bér a munkaidővel arányos minimálbér alatt van (${q.partTimeBelowMinimumMonths.join(', ')}). A számítás feltételezi, hogy a megadott bér a teljes tényleges járulékalap. Ha ez eltér, a nyugdíj összege is eltérhet.`
        : undefined;
    if (lowWageWarning) {
        const warning = el('p', lowWageWarning);
        warning.className = 'notice';
        panel.append(warning);
    }
    if (compact) {
        // Keep material qualifications visible, while moving their full wording
        // (including special-case exclusions) into a closed disclosure.
        const short: Record<ResultQualification, string> = {
            'supported-estimate': 'Becslés, nem hatósági számítás.',
            'conditional-assumptions': 'Feltételezéseken alapuló számítás; az összeg eltérhet.',
            'known-earnings-only': `Hiányos kereseti adatok (${q.missingEarningsYears.join(', ')}); a hiányzó kereset nem nulla. Nem teljes nyugdíjbecslés.`,
            'deferred-favourable-calculation': `Az ellátások kedvezőbb beszámítása nem eldöntött (${q.benefitYears.join(', ')}).`,
            'unverified-benefit-efo-divisor': 'Az EFO-osztónapok és az ellátáskizárás nem igazoltak.',
            'unverified-benefit-continuity': `Az ellátási folytonosság nem igazolt (${q.benefitContinuityYears?.join(', ')}).`,
            'incomplete-benefit-evidence': `Hiányos ellátási adatok (${q.incompleteBenefitYears?.join(', ')}); a hiányzó összeg nem nulla.`,
        };
        for (const flag of flags) panel.append(el('p', short[flag]));
        if (q.earlierHistory === 'not-established')
            panel.append(el('p', 'A korábbi életpálya teljessége nem igazolt.'));
        if (q.uncoveredAfterStatementDays !== null && q.uncoveredAfterStatementDays > 0)
            panel.append(
                el(
                    'p',
                    `A PDF vége utáni ${number.format(q.uncoveredAfterStatementDays)} nap nem szerepel a számításban.`,
                ),
            );
        const details = el('details');
        details.append(el('summary', 'A számítás korlátai és hatóköre'), renderResultQualifications(q, mode));
        panel.append(details);
        return panel;
    }
    for (const flag of flags) panel.append(el('p', labels[flag]));
    if (q.earlierHistory === 'not-established')
        panel.append(
            el(
                'p',
                'Nem igazolt, hogy a dokumentum kezdete előtti szolgálati idő és kereset teljes körűen szerepel-e a számításban. Korábban egyeztetett időszak hiányozhat; ez nem teljes életpályára igazolt becslés.',
            ),
        );
    panel.append(
        el(
            'p',
            'A rögzített nyugdíj, az egészségügyi többlet-szolgálati idő, a magánnyugdíjpénztári korrekció és a nemzetközi esetek nem részei ennek a számításnak. A PDF ezek hiányát nem igazolja.',
        ),
    );
    panel.append(
        el(
            'p',
            q.history === 'reported-history-only'
                ? 'Csak a nyilvántartott adatok alapján.'
                : 'A nyilvántartott adatok és a megadott későbbi béridőszakok alapján.',
        ),
    );
    if (q.uncoveredAfterStatementDays !== null && q.uncoveredAfterStatementDays > 0)
        panel.append(
            el(
                'p',
                `A dokumentum vége után ${number.format(q.uncoveredAfterStatementDays)} nap nincs lefedve; erre nem számolunk keresetet vagy szolgálati időt.`,
            ),
        );
    return panel;
}
