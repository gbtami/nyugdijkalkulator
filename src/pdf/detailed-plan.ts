import type { BaselineYear } from './estimate-types.js';
import type { DetailedYearPlan } from '../estimates.js';
import {
    ordinaryRegimeForYear,
    sharedHistoricalNonemployeeRateTenths,
    sequentialHistoricalDifferentRateRegimes,
} from '../ordinary-insured-contributions.js';

/** Refine only years with a supported, differently rated reported base.
 * All other earnings years retain their baseline inputs, explicitly. Never
 * infer payment dates or create reviewed-income confirmations from PDF labels. */
export function prepareDetailedPlan(
    years: readonly BaselineYear[],
    includeFallbacks = false,
    deferBenefits = false,
): DetailedYearPlan[] | undefined {
    const plan: DetailedYearPlan[] = years.flatMap((entry): DetailedYearPlan[] => {
        if (!('row' in entry)) return [];
        const fallback: DetailedYearPlan = {
            year: entry.year,
            status: 'simplified',
            reason: 'Nincs további alkalmazott részletes szabály; az egyszerűsített éves adatokat megtartjuk.',
        };
        if (entry.status === 'mixed-regime-scenario') {
            const reason =
                'Külön közölt alapokat feltételezünk; az EFO-ra az egyszerűsített levonás, az EKHO-ra a feltételezett külön nettósítás, minden keresetre közös adószámítás vonatkozik. A két módszer osztónapjai és szolgálati ideje azonosak.';
            if (entry.year <= 2012 && entry.trace.mandateBase)
                return [
                    {
                        year: entry.year,
                        status: 'estimated',
                        row: {
                            ...entry.row,
                            assumedMandateBase: entry.trace.mandateBase,
                            assumedMandatePeriod: '1997-2012-composed-standard',
                        },
                        reason:
                            reason +
                            ' A megbízási alapra feltételezett ' +
                            entry.trace.mandateRateTenths! / 10 +
                            '%-os levonást alkalmazunk; a szokásos járulékrend és a közös plafon feltételezett.',
                    },
                ];
            if (entry.year < 2020 && entry.trace.mandateBase)
                return [
                    {
                        year: entry.year,
                        status: 'estimated',
                        row: {
                            ...entry.row,
                            assumedMandateBase: entry.trace.mandateBase,
                            assumedMandatePeriod: '2013-2019-composed-standard',
                        },
                        reason: reason + ' A megbízási alapra feltételezett 17%-os levonást alkalmazunk.',
                    },
                ];
            if (entry.year === 2020 && entry.trace.oldLawBase)
                return [
                    {
                        year: entry.year,
                        status: 'estimated',
                        row: {
                            ...entry.row,
                            assumedMandateBase: entry.trace.oldLawBase,
                            assumedMandatePeriod: '2020-H1-composed-standard',
                        },
                        reason:
                            reason +
                            ' A július 1. előtti külön megbízási alapra feltételezett 17%-os, a későbbi megbízásra 18,5%-os levonást alkalmazunk; a kifizetési időszak és a különleges átmeneti szabályok, kedvezmények hiánya feltételezett.',
                    },
                ];
            return [
                {
                    ...fallback,
                    reason:
                        reason +
                        (entry.year === 2020 && entry.trace.mandateBase
                            ? ' A július 1. utáni megbízási alapra 18,5%-ot alkalmazunk; a kifizetési időszak és a különleges átmeneti szabályok, kedvezmények hiánya feltételezett.'
                            : ''),
                },
            ];
        }
        if (entry.status === 'taxable-unemployment-efo-scenario')
            return [
                {
                    ...fallback,
                    reason: 'Kutatási változat: az EFO-alap egyszerűsített nettósítása és az ellátás alatti EFO-napok osztóba számítása nem igazolt; a kedvezőbb ellátásszámítást nem végezzük el.',
                },
            ];
        if (entry.status === 'concurrent-efo-scenario')
            return [
                {
                    ...fallback,
                    reason: 'Az EFO közölt ellátási alapjára is az egyszerűsített éves járulék- és adólevonást alkalmazzuk. Az EFO külön nyugdíjszámítási nettósítása nem igazolt; a közölt elméleti járulék nem tényleges levonás.',
                },
            ];
        if (entry.status === 'cooperative-scenario')
            return [
                {
                    year: entry.year,
                    status: 'simplified',
                    reason: 'Feltételes szövetkezeti kereset: a munkaviszony vagy vállalkozási jellegű jogviszony nem azonosítható. A 11,5%-os egyszerűsített levonást megtartjuk, a munkavállalói járulék tényleges alkalmazhatósága nem igazolt.',
                },
            ];
        if (entry.status === 'sequential-1996-scenario')
            return [
                {
                    year: entry.year,
                    status: 'estimated',
                    row: { ...entry.row, assumedEarlyEntrepreneurBase: entry.trace.reportedBase },
                    reason: 'Feltételezés: az 1996. évi külön közölt JEL alapra 10% levonás (6% nyugdíj- és 4% egészségbiztosítási járulék), a JENYI keresetre és jutalomra változatlanul 11,5%. A főfoglalkozás és a kifizetés éve feltételezett; a feltételes alap, plafon, osztónap és szolgálati idő nem változik.',
                },
            ];
        if (entry.status === 'reported-base-baseline' && (entry.year === 1995 || entry.year === 1996)) {
            const kind = entry.year === 1995 ? 'primary-sole-proprietor' : 'primary-company-member';
            const category = entry.year === 1995 ? 'self-employed' : 'primary-company-member';
            const regime = ordinaryRegimeForYear(entry.year, kind);
            const sources = entry.trace.sources;
            if (
                regime &&
                sources.length === 1 &&
                sources.every((s) => s.category === category && s.start >= regime.from && s.end <= regime.to) &&
                entry.row.capAlreadyApplied === true &&
                sources[0]!.base === entry.row.regular
            ) {
                return [
                    {
                        year: entry.year,
                        status: 'estimated',
                        row: { ...entry.row, assumedEarlyEntrepreneurBase: entry.row.regular },
                        reason:
                            'Feltételezés: a közölt vállalkozói alapra a szokásos 10%-os levonást (6% nyugdíj- és 4% egészségbiztosítási járulék) alkalmazzuk 11,5% helyett. A főfoglalkozás, azonos járulékalap és a közölt időszak szerinti kifizetés feltételezett; a tényleges kifizetési időpont és az eltérő szabályok nem igazoltak.' +
                            (entry.year === 1995
                                ? ' Az 1995. évi képzett adókedvezmény egyszerűsített szabálya változatlan.'
                                : ''),
                    },
                ];
            }
        }
        if (entry.status === 'composed-mandate-scenario' && entry.year >= 2020) {
            const base = entry.trace.oldLawBase ?? 0;
            if (!base)
                return [
                    {
                        ...fallback,
                        reason:
                            'A feltételezett szokásos biztosított megbízási alapra is 18,5% levonást alkalmazunk; az egyszerűsített éves nettósítás változatlan.' +
                            (entry.trace.longTerm
                                ? ' A külön tartós megbízási alapot a teljes beszámítható járulékalapnak feltételezzük; nincs további alsóhatár-emelés.' +
                                  (entry.trace.mandateBase > entry.trace.longTerm.reduce((n, t) => n + t.base, 0)
                                      ? ' A többi megbízási címkét szokásos jogviszonynak feltételezzük.'
                                      : '')
                                : entry.year === 2026
                                  ? ' A 2026. évi címkét nem tartós megbízásnak feltételezzük.'
                                  : ''),
                    },
                ];
            return [
                {
                    year: entry.year,
                    status: 'estimated',
                    row: { ...entry.row, assumedMandateBase: base, assumedMandatePeriod: '2020-H1-composed-standard' },
                    reason: 'A külön, július 1. előtti megbízási alapra feltételezett 17%-os levonást, a többi keresetre 18,5%-ot alkalmazunk. A kifizetési időszak, az átmeneti és különleges szabályok hiánya feltételezett.',
                },
            ];
        }
        if (entry.status === 'composed-mandate-scenario' && entry.trace.pre1997Primary)
            return [
                {
                    year: entry.year,
                    status: 'estimated',
                    row: {
                        ...entry.row,
                        ...(entry.trace.mandateBase
                            ? {
                                  assumedMandateBase: entry.trace.mandateBase,
                                  assumedMandatePeriod: '1988-1996-independent-standard' as const,
                              }
                            : {}),
                    },
                    reason:
                        (entry.trace.excludedSecondaryBase !== undefined
                            ? 'A teljes törvényes munkaidős főfoglalkozás mellett végzett megbízást nem számítjuk be (feltételezés). '
                            : '') +
                        (entry.trace.mandateBase
                            ? 'Az egymást nem átfedő, elismert megbízási időszakokat főfoglalkozásnak és a közölt alapot beszámíthatónak feltételezzük. A részletes megbízási levonás 10%; a kifizetés ideje és az alkalmazandó korabeli szabály feltételezett. '
                            : '') +
                        '1997 előtt nincs minimálbér-arányos szolgálatiidő-csökkentés.',
                },
            ];
        if (entry.status === 'composed-mandate-scenario' && entry.year <= 2012)
            return [
                {
                    year: entry.year,
                    status: 'estimated',
                    row: {
                        ...entry.row,
                        assumedMandateBase: entry.trace.mandateBase,
                        assumedMandatePeriod: '1997-2012-composed-standard',
                    },
                    reason:
                        'A közölt megbízási alapra a szokásos ' +
                        entry.trace.rateTenths / 10 +
                        '%-os levonást feltételezzük. A heti 36 órás mentesség, a kifizetés ideje és a közös plafon elszámolása nem igazolt.' +
                        (entry.trace.unexplainedExcludedDays
                            ? ` ${entry.trace.unexplainedExcludedDays} további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek.`
                            : ''),
                },
            ];
        if (entry.status === 'composed-mandate-scenario')
            return [
                {
                    year: entry.year,
                    status: 'estimated',
                    row: {
                        ...entry.row,
                        assumedMandateBase: entry.trace.mandateBase,
                        assumedMandatePeriod: '2013-2019-composed-standard',
                    },
                    reason: 'A közölt megbízási alapra feltételezett 17%-os levonást, a munkabérre és jutalomra 18,5%-ot alkalmazunk. A megbízás biztosítása, külön kifizetése, azonos járulékalapja, kifizetési éve és a szokásos levonás feltételezett. Az átfedő napokat egyszer számoljuk.',
                },
            ];
        if (entry.status === 'mixed-1998-scenario') {
            const { salary, mandateBase, excludedByCeiling } = entry.trace;
            if (
                entry.year === 1998 &&
                excludedByCeiling === 0 &&
                salary > 0 &&
                mandateBase > 0 &&
                salary + mandateBase === entry.row.regular &&
                entry.row.capAlreadyApplied === true
            ) {
                return [
                    {
                        year: 1998,
                        status: 'estimated',
                        row: { ...entry.row, assumedMandateBase: mandateBase, assumedMandatePeriod: '1998-standard' },
                        reason: 'Feltételezés: az 1998. évi külön közölt megbízási alapra 10% levonás (7% nyugdíj- és 3% egészségbiztosítási járulék), a munkabérre változatlanul 11,5%. A megbízás biztosítását, az azonos járulékalapot, az 1998. évi kifizetést és a heti 36 órás mentesség hiányát feltételezzük. A munkaidő nem ismert; mentesség esetén a megbízási levonás 7% lehetne. A plafon nem csökkentette a két alap összegét. A GYES kedvezőbb beszámítása továbbra sem igazolt.',
                    },
                ];
            }
            return [
                {
                    ...fallback,
                    reason: 'A feltételes munkabér/megbízás alapot, együttes plafont és osztónapokat megtartjuk; a plafonnal csökkentett alap megosztása és a GYES kedvezőbb beszámítása nem igazolt.',
                },
            ];
        }
        if (entry.status === 'historical-unemployment-scenario')
            return [
                {
                    ...fallback,
                    reason: 'A feltételes történeti munkabért és jutalmat megtartjuk; a munkanélküli ellátás kedvezőbb beszámítása nem igazolt.',
                },
            ];
        if (entry.status === 'mixed-benefit-baseline' && (entry.trace.exclusionOnly || deferBenefits))
            return [
                {
                    ...fallback,
                    reason: 'Az ellátás nélküli munkabért megtartjuk; a kedvezőbb ellátásszámítás ebben a változatban még nem készült el.',
                },
            ];
        if (entry.status === 'mixed-benefit-baseline')
            return [
                {
                    ...fallback,
                    reason: 'A munkabér az ellátás nélküli éves változat alapja; a két teljes éves nettó összeget külön hasonlítjuk össze.',
                },
            ];
        if (entry.year === 2020 && entry.status === 'reported-base-baseline') {
            // A crossing row may hide an arbitrary allocation; retain the entire
            // annual baseline in this case, even if another row is separable.
            if (entry.trace.sources.some((s) => s.standardRate === null))
                return [
                    {
                        ...fallback,
                        reason: 'A július 1-jén átnyúló megbízási alap időbeli felosztása nem ismert; az egyszerűsített éves adatokat megtartjuk.',
                    },
                ];
            const base = entry.trace.sources
                .filter((s) => s.category === 'contractor' && s.end < '2020-07-01' && s.standardRate === 17)
                .reduce((sum, s) => sum + s.base, 0);
            if (!base) return [fallback];
            return [
                {
                    year: 2020,
                    status: 'estimated',
                    row: { ...entry.row, assumedMandateBase: base, assumedMandatePeriod: '2020-H1' },
                    reason: 'Feltételezés: a július 1. előtti külön közölt megbízási alapra a régi Tbj. általános 17%-os kulcsa alkalmazható; a többi alapra 18,5%. A forrássor időszaka nem igazolt kifizetési időpont; eltérő átmeneti és járványügyi szabályt nem alkalmazunk.',
                },
            ];
        }
        if (entry.status === 'reported-base-baseline' && entry.year >= 1997 && entry.year <= 2012) {
            const { sources, ceiling, reportedBase, rate } = entry.trace;
            // Use only the existing matched nonoverlapping reported-base scenario;
            // never expand the baseline to a mixed sole proprietor or concurrent job.
            const sharedRate = sharedHistoricalNonemployeeRateTenths(entry.year);
            const pair = sequentialHistoricalDifferentRateRegimes(entry.year);
            if (
                (pair || (sharedRate !== undefined && sharedRate !== Math.round(rate * 10))) &&
                sources.some((s) => s.category === 'contractor') &&
                sources.some((s) => s.category === 'company-member' || s.category === 'primary-company-member') &&
                sources.every(
                    (s) =>
                        (s.category === 'contractor' ||
                            s.category === 'company-member' ||
                            s.category === 'primary-company-member') &&
                        s.standardRate ===
                            (pair
                                ? s.category === 'contractor'
                                    ? pair.mandate.rateTenths
                                    : pair.entrepreneur.rateTenths
                                : sharedRate!) /
                                10 &&
                        Number.isSafeInteger(s.base) &&
                        s.base > 0 &&
                        s.start >= `${entry.year}-01-01` &&
                        s.end <= `${entry.year}-12-31` &&
                        s.start <= s.end,
                ) &&
                ceiling &&
                ceiling.days === entry.row.days &&
                entry.row.capAlreadyApplied === true &&
                reportedBase === entry.row.regular &&
                reportedBase <= ceiling.amount &&
                sources.reduce((sum, s) => sum + s.base, 0) === reportedBase &&
                !entry.row.bonus &&
                !entry.row.exempt
            ) {
                const ordered = [...sources].sort((a, b) => a.start.localeCompare(b.start));
                const dateValid = (d: string) =>
                    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
                    Number.isFinite(Date.parse(d)) &&
                    new Date(d).toISOString().slice(0, 10) === d;
                if (
                    ordered.every(
                        (s, i) => dateValid(s.start) && dateValid(s.end) && (i === 0 || ordered[i - 1]!.end < s.start),
                    ) &&
                    ordered.reduce((sum, s) => sum + (Date.parse(s.end) - Date.parse(s.start)) / 86400000 + 1, 0) ===
                        entry.row.days
                ) {
                    if (pair) {
                        if (entry.row.capDays !== undefined) return [fallback];
                        const mandateBase = sources
                            .filter((s) => s.category === 'contractor')
                            .reduce((sum, s) => sum + s.base, 0);
                        return [
                            {
                                year: entry.year,
                                status: 'estimated',
                                row: { ...entry.row, assumedSequentialHistoricalMandateBase: mandateBase },
                                reason:
                                    `Feltételezés: az egymást nem átfedő, teljesen lefedett társas vállalkozói alapra ${String(pair.entrepreneur.rateTenths / 10).replace('.', ',')}%, a megbízási alapra ${String(pair.mandate.rateTenths / 10).replace('.', ',')}% szokásos levonást alkalmazunk. Jogcímenként összesítünk és kerekítünk, majd együttesen számítjuk az éves képzett adót. Az azonos járulékalapokat, az adott évi kifizetést, a szokásos biztosítási jogállást és a mentességek hiányát feltételezzük. A tényleges kifizetés, járulékelszámolás és egyéb foglalkozás nem igazolt. A közölt alap, a plafon, az osztónap és a szolgálati idő változatlan.` +
                                    (entry.year === 2006
                                        ? ' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást mindkét jogcímnél alkalmazzuk, nem a korabeli tényleges járulékkulcsot.'
                                        : ''),
                            },
                        ];
                    }
                    return [
                        {
                            year: entry.year,
                            status: 'estimated',
                            row: { ...entry.row, assumedHistoricalRegime: 'standard-sequential-nonemployee' },
                            reason: `Feltételezés: az egymást nem átfedő, teljesen lefedett társas vállalkozói és megbízási alapokra az adott év azonos szokásos ${String(sharedRate! / 10).replace('.', ',')}%-os levonását alkalmazzuk ${String(rate).replace('.', ',')}% helyett. Az alapokat együttesen kerekítjük; az azonos járulékalapokat, az adott évi kifizetést, a szokásos biztosítási jogállást és a mentességek hiányát feltételezzük. A tényleges kifizetés, járulékelszámolás és egyéb foglalkozás nem igazolt. A képzett adó szabálya, a közölt alap, a plafon, az osztónap és a szolgálati idő változatlan.`,
                        },
                    ];
                }
            }
            // Only a single relationship category, no mixed or concurrent annual
            // allocation. The baseline already verified matched financial coverage.
            const category = sources[0]?.category;
            const kind =
                category === 'contractor'
                    ? 'standard-insured-mandate'
                    : category === 'company-member' ||
                        category === 'primary-company-member' ||
                        category === 'self-employed'
                      ? 'standard-entrepreneur'
                      : undefined;
            const regime = kind ? ordinaryRegimeForYear(entry.year, kind) : undefined;
            const fullYear = regime?.from === `${entry.year}-01-01` && regime.to === `${entry.year}-12-31`;
            const partialWindow =
                entry.year === 2009 &&
                kind === 'standard-entrepreneur' &&
                regime?.from === '2009-01-01' &&
                regime.to === '2009-06-30'
                    ? '2009-H1'
                    : entry.year === 2010 &&
                        kind === 'standard-insured-mandate' &&
                        regime?.from === '2010-01-11' &&
                        regime.to === '2010-12-31'
                      ? '2010-after-jan10'
                      : undefined;
            if (
                kind &&
                regime &&
                (fullYear || partialWindow) &&
                regime.rateTenths !== Math.round(rate * 10) &&
                sources.length > 0 &&
                sources.every(
                    (s) =>
                        s.category === category &&
                        (fullYear ? s.standardRate === regime.rateTenths / 10 : s.standardRate === null) &&
                        s.start >= regime.from &&
                        s.end <= regime.to,
                ) &&
                (!partialWindow ||
                    entry.row.days <= (Date.parse(regime.to) - Date.parse(regime.from)) / 86400000 + 1) &&
                ceiling &&
                ceiling.days === entry.row.days &&
                entry.row.capAlreadyApplied === true &&
                reportedBase === entry.row.regular &&
                reportedBase <= ceiling.amount &&
                sources.reduce((sum, s) => sum + s.base, 0) === reportedBase &&
                !entry.row.bonus &&
                !entry.row.exempt
            ) {
                return [
                    {
                        year: entry.year,
                        status: 'estimated',
                        row: {
                            ...entry.row,
                            assumedHistoricalRegime: kind,
                            ...(partialWindow ? { assumedHistoricalPartialWindow: partialWindow } : {}),
                        },
                        reason:
                            `Feltételezés: az elkülönített, teljesen lefedett közölt ${kind === 'standard-insured-mandate' ? 'megbízási' : 'vállalkozói'} alapra a szokásos ${String(regime.rateTenths / 10).replace('.', ',')}%-os levonást alkalmazzuk ${String(rate).replace('.', ',')}% helyett. Az azonos járulékalapokat, az adott évi kifizetést, a szokásos biztosítási jogállást és a mentességek hiányát feltételezzük. A tényleges kifizetés, járulékelszámolás és egyéb foglalkozás nem igazolt. A képzett adó szabálya, a közölt alap, a plafon, az osztónap és a szolgálati idő változatlan.` +
                            (entry.year === 2006
                                ? ' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást alkalmazzuk, nem a korabeli tényleges járulékkulcsot.'
                                : '') +
                            (partialWindow
                                ? ` A teljes közölt alap kifizetését a ${regime.from}–${regime.to} közötti időszakban feltételezzük, korábbi vagy későbbi szabály szerinti kifizetés nélkül; a forrássor időszaka ezt nem igazolja. Az átmeneten átnyúló alapot nem osztjuk fel.`
                                : ''),
                    },
                ];
            }
        }
        if (
            (entry.status === 'concurrent-baseline' || entry.status === 'sequential-wage-mandate-baseline') &&
            ((entry.year >= 1997 && entry.year <= 2009) || entry.year === 2011 || entry.year === 2012)
        ) {
            // The baseline has already reconciled unique insured days, complete
            // matched paid periods and an unchanged shared cap. Only wage plus
            // mandate, not company-member or other mixed bases, is refined here.
            const { reportedRegular, reportedBase, mandateBase, insuredDays, concurrentDays, excludedDays, ceiling } =
                entry.trace;
            const regime = ordinaryRegimeForYear(entry.year, 'standard-insured-mandate');
            if (
                regime?.from === `${entry.year}-01-01` &&
                regime.to === `${entry.year}-12-31` &&
                Number.isSafeInteger(reportedRegular) &&
                reportedRegular > 0 &&
                Number.isSafeInteger(mandateBase) &&
                mandateBase > 0 &&
                reportedBase === mandateBase &&
                reportedRegular + mandateBase === entry.row.regular &&
                ceiling &&
                ceiling.days === insuredDays &&
                insuredDays === entry.row.days &&
                (entry.status === 'sequential-wage-mandate-baseline'
                    ? concurrentDays === 0
                    : concurrentDays > 0 && concurrentDays <= insuredDays) &&
                excludedDays === 0 &&
                entry.row.regular <= ceiling.amount &&
                entry.row.capAlreadyApplied === true &&
                entry.row.capDays === undefined &&
                !entry.row.bonus &&
                !entry.row.exempt
            ) {
                if (entry.status === 'sequential-wage-mandate-baseline')
                    return [
                        {
                            year: entry.year,
                            status: 'estimated',
                            row: {
                                ...entry.row,
                                assumedMandateBase: mandateBase,
                                assumedMandatePeriod: '1997-2012-sequential-standard',
                            },
                            reason:
                                `Feltételezés: az egymást nem átfedő munkaviszony és megbízás külön közölt alapjaira ${String(entry.trace.rate).replace('.', ',')}%, illetve ${String(regime.rateTenths / 10).replace('.', ',')}% szokásos levonást alkalmazunk. A közölt alapok azonossága, az adott évi kifizetés és a különleges szabályok hiánya feltételezett. A plafon nem csökkentette az alapokat; az osztónap és a szolgálati idő feltételezése változatlan. Az arányos szolgálati idő vegyes jogviszonyok esetén nem számított.` +
                                (entry.year === 2006
                                    ? ' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást alkalmazzuk.'
                                    : '') +
                                (entry.year === 1997 || entry.year === 2012
                                    ? ' Az év eleji kifizetési átmenet nem igazolt.'
                                    : ''),
                        },
                    ];
                const early = entry.year <= 2004;
                const middle = entry.year >= 2005 && entry.year <= 2009;
                // Historical payroll exemption only; its pension-specific treatment is unresolved.
                const exemptionRate = early
                    ? regime.rateTenths / 10 - (entry.year === 1997 || entry.year === 2004 ? 4 : 3)
                    : 14;
                const exemptionNote = early
                    ? ` A heti 36 órás foglalkoztatás miatti teljes egyéni egészségbiztosítási járulékmentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt (a korabeli járulékszabály szerint mentesség esetén ${String(exemptionRate).replace('.', ',')}% lehetne).` +
                      (entry.year === 1997
                          ? ' Az 1997. januári járulékátmenet, illetve a korábbi szabály szerinti kifizetés nem igazolt.'
                          : '')
                    : middle
                      ? entry.year === 2005
                          ? ' A heti 36 órás foglalkoztatás miatti teljes egyéni egészségbiztosítási mentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt.'
                          : entry.year === 2006
                            ? ' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást alkalmazzuk, nem a korabeli tényleges járulékkulcsot. A heti 36 órás foglalkoztatáshoz kapcsolódó egészségbiztosítási mentesség 2006 január–augusztusában nem állt fenn, szeptembertől a pénzbeli járulékra vonatkozott; ezt a mentességet nem alkalmazzuk, nyugdíjszámítási hatása és a munkaidő nem igazolt.'
                            : ' A heti 36 órás munkaviszony miatti pénzbeli egészségbiztosítási mentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt.'
                      : entry.year === 2011
                        ? ' A heti 36 órás munkaviszony miatti pénzbeli egészségbiztosítási mentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt (a korabeli járulék mentesség esetén 14% lehetne).'
                        : ' A 2011. decemberi, 2012. január 10-éig megszerzett és decemberre bevallandó jövedelem átmeneti szabályát nem alkalmazzuk; a tényleges kifizetés nem igazolt.';
                return [
                    {
                        year: entry.year,
                        status: 'estimated',
                        row: {
                            ...entry.row,
                            assumedMandateBase: mandateBase,
                            assumedMandatePeriod: early
                                ? '1997-2004-concurrent-standard'
                                : middle
                                  ? '2005-2009-concurrent-standard'
                                  : '2011-2012-concurrent-standard',
                        },
                        reason:
                            `Feltételezés: a párhuzamos munkaviszony mellett külön közölt megbízási alapra ${String(regime.rateTenths / 10).replace('.', ',')}% szokásos levonást alkalmazunk, a munkabérre változatlanul ${String(entry.trace.rate).replace('.', ',')}%-ot. A közölt alapok azonosságát, az adott évi kifizetést, a szokásos biztosítást és a különleges szabályok hiányát feltételezzük. A közös plafon nem csökkentette az alapokat; az egyszer számított osztónap és a szolgálati idő feltételezése változatlan.` +
                            exemptionNote,
                    },
                ];
            }
        }
        if (
            entry.year < 2013 &&
            (entry.status === 'reported-base-baseline' ||
                entry.status === 'concurrent-baseline' ||
                entry.status === 'sequential-wage-mandate-baseline')
        )
            return [
                {
                    ...fallback,
                    reason: 'A történeti járulékalapra csak az egyszerűsített levonást alkalmazzuk; a jogviszony szerinti járulékalapok és átmeneti szabályok részletes kezelése nem igazolt.',
                },
            ];
        if (entry.year < 2013 || entry.year > 2019) return [fallback];
        const base =
            entry.status === 'concurrent-baseline'
                ? entry.trace.mandateBase
                : entry.status === 'reported-base-baseline'
                  ? entry.trace.sources
                        .filter((s) => s.category === 'contractor' && s.standardRate === 17)
                        .reduce((sum, s) => sum + s.base, 0)
                  : 0;
        if (!base) return [fallback];
        return [
            {
                year: entry.year,
                status: 'estimated',
                row: { ...entry.row, assumedMandateBase: base },
                reason: 'Feltételezés: a közölt megbízási járulékalapra az adott év általános 17%-os kulcsa alkalmazható (18,5% helyett); nincs eltérő fizetési időpont vagy különleges szabály.',
            },
        ];
    });
    return includeFallbacks || plan.some((p) => p.status === 'estimated') ? plan : undefined;
}
