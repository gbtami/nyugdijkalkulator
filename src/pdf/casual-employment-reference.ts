import { minimumWage } from '../historical.js';

// Research only. The caller must independently establish qualifying domestic
// employment, the actual daily regime and dates. Neither a generic PDF label
// nor a reported amount proves any of these. See CASUAL-EMPLOYMENT.md.
export type EfoKind =
    | 'agricultural-seasonal'
    | 'tourism-seasonal'
    | 'casual'
    | 'film-extra'
    | 'agricultural-additional';
const kinds: readonly EfoKind[] = [
    'agricultural-seasonal',
    'tourism-seasonal',
    'casual',
    'film-extra',
    'agricultural-additional',
];
function validDay(date: string): boolean {
    return (
        /^\d{4}-\d{2}-\d{2}$/u.test(date) &&
        Number.isFinite(Date.parse(date)) &&
        new Date(date).toISOString().slice(0, 10) === date
    );
}

/** Calendar reference windows only, not a finding of insured status or
 * actual levy. In particular 2009 CLII §7 distinguished ordinary insured
 * employment from special-levy employment within the same dates; existing
 * household contracts also have a separate August 2010 transition. */
export function efoReferenceRegime(
    start: string,
    end: string,
): 'outside-efo-period' | 'transitional-2010' | 'fixed' | 'percentage' | 'cross-regime' | 'invalid-interval' {
    if (!validDay(start) || !validDay(end) || start > end) return 'invalid-interval';
    const regime = (d: string) =>
        d < '2010-04-01' || d > '2026-12-31'
            ? 'outside-efo-period'
            : d < '2010-08-01'
              ? 'transitional-2010'
              : d < '2022-07-01'
                ? 'fixed'
                : 'percentage';
    const a = regime(start),
        b = regime(end);
    if (a !== b || (a === 'outside-efo-period' && start < '2010-04-01' && end > '2026-12-31')) return 'cross-regime';
    return a;
}

/** Confirmed AM stamp, final ordinary schedule only (not cash wage). */
export function amStampBaseReference(date: string, stamp: number): number | undefined {
    if (!validDay(date) || date < '2007-04-01' || date > '2010-03-31') return;
    switch (stamp) {
        case 400:
            return 2700;
        case 700:
            return 3600;
        case 900:
            return 4500;
        case 1100:
            return 5400;
        default:
            return;
    }
}

/** Confirmed historical EFO levy, not actual wages or aggregate tax paid. */
export function fixedEfoBaseReference(date: string, levy: number): number | undefined {
    if (!validDay(date) || date < '2010-08-01' || date > '2022-06-30') return;
    // MÁK guide groups >=1000; only the two exact original amounts are
    // supported here. Higher levy variants require separately verified evidence.
    if (levy === 500) return 1370;
    if (levy === 1000) return 2740;
}

/** Possible aggregate bases for a contiguous interval under the two supported
 * fixed daily reference amounts. A matching amount is not proof of qualifying
 * days, levy/subtype, payment identity or eligibility for a PDF estimate. */
export function fixedEfoIntervalBaseCandidates(start: string, end: string): number[] {
    if (!validDay(start) || !validDay(end) || start > end) return [];
    const days = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
    return [500, 1000].flatMap((levy) => {
        const a = fixedEfoBaseReference(start, levy),
            b = fixedEfoBaseReference(end, levy);
        // The fixed reference has a single continuous effective interval.
        return a !== undefined && a === b ? [a * days] : [];
    });
}

/** Percentage-based EFO. The relationship start is independent of the work
 * date (2022 and 2025 transitions). Reject crossing the 2022 introduction
 * instead of guessing the applicable legacy levy. The additional agricultural
 * tier is a confirmed classification, not inferred from a day counter. */
export function efoDailyBaseReference(date: string, relationshipStart: string, kind: EfoKind): number | undefined {
    if (
        !validDay(date) ||
        !validDay(relationshipStart) ||
        relationshipStart > date ||
        date < '2022-07-01' ||
        date > '2026-12-31' ||
        relationshipStart < '2022-07-01' ||
        !kinds.includes(kind)
    )
        return;
    const seasonal = kind === 'agricultural-seasonal' || kind === 'tourism-seasonal';
    let rate: number; // basis points; round daily to nearest 100 HUF
    if (date >= '2026-01-01') {
        rate = seasonal ? 210 : kind === 'agricultural-additional' ? 315 : kind === 'film-extra' ? 840 : 420;
    } else {
        if (kind === 'agricultural-additional') return;
        if (relationshipStart >= '2025-02-02') rate = seasonal ? 210 : kind === 'film-extra' ? 280 : 420;
        else rate = seasonal ? 140 : 280;
    }
    return Math.round((minimumWage(date.slice(0, 7) + '-01') * rate) / 1_000_000) * 100;
}

/** Candidate amounts, not subtype or inception identification. Refuse a row
 * crossing the July 2022 introduction. For 2025 consider either inception
 * regime where possible; preserve the reported total, never reconstruct pay.
 * The additional agricultural tier needs independent eligibility evidence. */
export function efoIntervalBaseCandidates(start: string, end: string): number[] {
    const regime = efoReferenceRegime(start, end);
    if (regime !== 'fixed' && regime !== 'percentage') return [];
    if (start.slice(0, 4) !== end.slice(0, 4)) return [];
    if (regime === 'fixed') return fixedEfoIntervalBaseCandidates(start, end);
    const inceptions = [start];
    if (start >= '2025-02-02' && start < '2026-01-01') inceptions.push('2025-02-01');
    const amounts = new Set<number>();
    for (const inception of inceptions)
        for (const kind of ['agricultural-seasonal', 'tourism-seasonal', 'casual', 'film-extra'] as const) {
            let total = 0;
            for (let d = Date.parse(start); d <= Date.parse(end); d += 86400000) {
                const base = efoDailyBaseReference(new Date(d).toISOString().slice(0, 10), inception, kind);
                if (base === undefined) return [];
                total += base;
            }
            amounts.add(total);
        }
    return [...amounts].sort((a, b) => a - b);
}
