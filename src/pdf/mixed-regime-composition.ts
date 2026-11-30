import {ekhoRegime} from '../ekho-regime.js';
import {ordinaryRegimeForYear} from '../ordinary-insured-contributions.js';
import {ordinaryDailyCeiling} from './ordinary-money.js';
import {proportionalPeriodService} from './proportional-service.js';
import {roundProduct} from '../rounding.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {SourceRow,EarningsRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';
import {emptyOrZero,positiveMoney,inclusiveSpan,withinCalendarYear} from './preparation-evidence.js';
import {combinedOrdinaryMinimum,prepareOrdinaryRelationship} from './ordinary-absence.js';
import {mandateMonetaryComponent,longTermMandateReportedFloor,type LongTermMandateTrace} from './mandate-composition.js';
import {efoMonetaryComponent} from './efo-composition.js';
import {ekhoMonetaryComponent,historicalEkhoCeiling} from './ekho-composition.js';
import {accountMonetaryCells,annualSourceRefs,preparationScopeValid,type AssumptionScope,type MonetaryDecision,type AccountedMonetaryCell} from './preparation-contracts.js';

const families=['contractor','long-term-mandate','casual-employment','ekho'] as const;
type Family=typeof families[number];
const components={contractor:mandateMonetaryComponent,'long-term-mandate':mandateMonetaryComponent,'casual-employment':efoMonetaryComponent,ekho:ekhoMonetaryComponent};
const special=(r:SourceRow)=>r.benefitKind||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.paidSickLeaveEvidence||r.passiveSicknessBenefit;
const absence=(r:SourceRow)=>r.unpaidLeave||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit;
const overlaps=(a:SourceRow,b:SourceRow)=>a.start<=b.end&&b.start<=a.end;
export interface MixedIndependentPeriod {category:Family;start:string;end:string;days:number;amountDays:number;insurance:{page:number;serial:number};earnings:{page:number;serial:number}}
export interface MixedRegimeTrace {salary:number;bonus:number;mandateBase:number;longTerm?:readonly LongTermMandateTrace[];oldLawBase?:number;efoBase:number;ekhoOriginalBase:number;ekhoGross:number;days:number;independentPeriods?:readonly MixedIndependentPeriod[];historicalCeiling?:number;mandateRateTenths?:number;assumedOrdinaryFloor:boolean;monetaryCells:readonly AccountedMonetaryCell[]}

/** Capped and uncapped cross-family composition. Payment-only special records remain wholly contained in ordinary employment.
 * Separately recognised, disjoint periods may add days under scoped hypotheses.
 * Reuse existing family-specific service and deduction screens.
 * Do not infer identity or additional service from the payment envelopes. */
export function composedMixedRegimePreparation(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:MixedRegimeTrace;scopes:AssumptionScope[]}|undefined {
  const {year,issues}=entry,regime=ekhoRegime(year),capped=year<=2012;
  if(year<2006||year>2026||!regime||!review.start.startsWith('2026-')||!review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    issues.some(i=>!['contractual-coverage-unconfirmed','insured-income-regime','casual-employment-unresolved','ekho-unresolved','unrecognised-category','contribution-base','missing-regular','overlapping-earnings','insurance-coverage','partial-document-year','missing-earnings',...(capped?['mixed-ceiling']:[])].includes(i)))return;
  const {insurance,earnings}=sourceRecordsForYear(review,year),wages=earnings.filter(r=>r.category==='employee');
  const groups=new Map(families.map(f=>[f,earnings.filter(r=>r.category===f)]));
  const active=families.filter(f=>groups.get(f)!.length>0);
  const activeIncomeFamilies=new Set(active.map(f=>f==='long-term-mandate'?'contractor':f));
  if(activeIncomeFamilies.size<2||
    (year!==2026&&active.includes('long-term-mandate'))||!wages.length||insurance.filter(i=>i.category==='employee').length!==wages.length||wages.length+active.reduce((n,f)=>n+groups.get(f)!.length,0)!==earnings.length||
    insurance.length!==entry.insuranceSources.length||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>special(r)||absence(r)||!withinCalendarYear(r,year)||r.start<review.coverage!.start||r.end>review.coverage!.end||r.end>=review.start)||
    insurance.some(i=>!(i.category==='employee'||active.some(f=>f===i.category))||!!i.ekhoEvidence!==(i.category==='ekho')||!!i.casualEmploymentEvidence!==(i.category==='casual-employment')||!emptyOrZero(i.tenHourWorkdays??null)||i.recognisedDays!==inclusiveSpan(i))||
    wages.some(w=>w.ekhoEvidence||w.casualEmploymentEvidence||!emptyOrZero(w.unpaidDays)||!positiveMoney(w.paidPensionContribution)))return;
  let mandateRateTenths:number|undefined;
  const mandateFrom=year===2020?'2020-07-01':year===2010?'2010-01-11':`${year}-01-01`;
  if(active.includes('contractor')) {
    if(!issues.includes('contractual-coverage-unconfirmed')&&!insurance.some(i=>i.category==='contractor'))return;
    const m=ordinaryRegimeForYear(year,year<2020?'standard-insured-mandate':'standard-unified-insured');
    if(m?.from!==mandateFrom||m.to!==`${year}-12-31`||(!capped&&m.rateTenths!==(year<2020?170:185)))return;
    mandateRateTenths=m.rateTenths;
  }
  if(active.includes('ekho')&&!issues.includes('ekho-unresolved')||active.includes('casual-employment')&&!issues.includes('casual-employment-unresolved'))return;
  const allOrdered=[...insurance].sort((a,b)=>a.start.localeCompare(b.start));
  if(allOrdered.some((i,k)=>k>0&&i.start<=allOrdered[k-1]!.end))return;
  const ordered=allOrdered.filter(i=>i.category==='employee'),specialInsurance=allOrdered.filter(i=>i.category!=='employee');
  // Retain the standalone mandate restriction on shared months, even for
  // disjoint periods: monthly allocation is not established by the PDF.
  if(specialInsurance.some(i=>i.category==='contractor'&&allOrdered.some(j=>j!==i&&i.start.slice(0,7)<=j.end.slice(0,7)&&j.start.slice(0,7)<=i.end.slice(0,7))))return;
  const decisions:MonetaryDecision[]=[],used=new Set<EarningsRow>(),floorSources:AssumptionScope['sources'][number][]=[];
  let salary=0,days=0;
  for(const i of ordered) {
    const matches=wages.filter(w=>w.start===i.start&&w.end===i.end);
    if(matches.length!==1||used.has(matches[0]!))return;
    const w=matches[0]!,c=prepareOrdinaryRelationship(year,i,w,[],capped);
    if(c.status!=='prepared'||c.proportionalService||c.row.exempt)return;
    used.add(w);decisions.push(...c.trace.monetaryCells);salary+=c.row.regular;days+=c.row.days;
    if(c.trace.modernFloor?.mode==='assumed-no-monthly-uplift')floorSources.push({table:'insurance',page:i.page,serial:i.serial},{table:'earnings',page:w.page,serial:w.serial});
  }
  if(used.size!==wages.length||!combinedOrdinaryMinimum(year,ordered,salary))return;
  const totals:Record<Family,number>={contractor:0,'long-term-mandate':0,'casual-employment':0,ekho:0};
  const keys=new Set<string>(),usedSpecial=new Set<SourceRow>();
  const independentPeriods:MixedIndependentPeriod[]=[],independentSources=new Map<Family,AssumptionScope['sources'][number][]>();
  let independentEfoDays=0,independentEkhoGross=0;
  const longTerm:LongTermMandateTrace[]=[];
  const timingSources:AssumptionScope['sources'][number][]=[];
  let oldLawBase=0;
  const refs=annualSourceRefs(review,year),scopes:AssumptionScope[]=[{year,rule:'mixed-regime-distinct-payments',sources:refs}];
  for(const f of active) {
    let last='';
    const rows=[...groups.get(f)!].sort((a,b)=>a.start.localeCompare(b.start));
    for(const r of rows) {
      const c=components[f](r),key=[r.start,r.end,r.contributionBase].join('/');
      // Same-family restrictions match the existing components; identical
      // envelopes and bases across labels may be duplicate reporting.
      if(!c||keys.has(key)||(f!=='ekho'&&r.start<=last))return;
      const matching=specialInsurance.filter(i=>overlaps(i,r));
      if(matching.length) {
        // Exclusive exact owner, no second payment overlapping this insurance.
        if(matching.length!==1)return;
        const i=matching[0]!;
        if(i.category!==f||i.start!==r.start||i.end!==r.end||usedSpecial.has(i)||earnings.some(e=>e!==r&&overlaps(e,i)))return;
        let amountDays=i.recognisedDays;
        if(f==='casual-employment')independentEfoDays+=i.recognisedDays;
        else if(f==='long-term-mandate') {
          const floor=longTermMandateReportedFloor(r);
          if(floor===undefined)return;
          // Tny 39 does not enumerate Tbj 6(1)(l). Do not apply the
          // ordinary mandate's proportional amount-service calculation.
          longTerm.push({base:r.contributionBase!,floor,days:i.recognisedDays,additionalDays:i.recognisedDays,
            insurance:{page:i.page,serial:i.serial},earnings:{page:r.page,serial:r.serial}});
        } else {
          const gross=f==='ekho'?Math.floor(r.contributionBase!*regime.grossPercent/100):r.contributionBase!;
          const service=proportionalPeriodService(i.start,i.end,gross);
          if(!service||service.insuredDays!==i.recognisedDays)return;
          if(f==='ekho') {
            if(gross<service.minimumWageTotal||service.amountDays!==i.recognisedDays)return;
            independentEkhoGross+=gross;
          } else if(gross*100<Math.round(service.minimumWageTotal*30))return;
          amountDays=service.amountDays;
        }
        days+=i.recognisedDays;usedSpecial.add(i);
        const ir={page:i.page,serial:i.serial},er={page:r.page,serial:r.serial};
        independentPeriods.push({category:f,start:i.start,end:i.end,days:i.recognisedDays,amountDays,insurance:ir,earnings:er});
        const sources=independentSources.get(f)??[];
        sources.push({table:'insurance',...ir},{table:'earnings',...er});independentSources.set(f,sources);
      } else if(f==='long-term-mandate'||!ordered.some(i=>r.start>=i.start&&r.end<=i.end))return;
      if(capped&&f==='ekho'&&(year<=2007?[1,39,110,111]:[1,38,95,111]).some(rate=>roundProduct(r.contributionBase!,rate,1000)===r.paidPensionContribution))return;
      if(capped&&f==='contractor'&&r.start<mandateFrom)return;
      if(year===2020&&f==='contractor') {
        // Record periods are not verified payment dates. A crossing row
        // cannot establish either subtotal; require a distinct timing scope.
        if(r.start<'2020-07-01'&&r.end>='2020-07-01')return;
        timingSources.push({table:'earnings',page:r.page,serial:r.serial});
        if(r.end<'2020-07-01')oldLawBase+=r.contributionBase!;
      }
      keys.add(key);last=r.end;decisions.push(...c);totals[f]+=r.contributionBase!;
    }
    if(f==='long-term-mandate')continue; // exact matched records scoped below
    scopes.push({year,rule:`mixed-regime-${f}`,sources:refs.filter(s=>s.table==='insurance'||wages.some(w=>w.page===s.page&&w.serial===s.serial)||rows.some(r=>r.page===s.page&&r.serial===s.serial))});
  }
  if(usedSpecial.size!==specialInsurance.length||independentPeriods.filter(p=>p.amountDays<p.days).length>1)return;
  if(independentEkhoGross&&!combinedOrdinaryMinimum(year,allOrdered.filter(i=>i.category==='employee'||i.category==='ekho'),salary+independentEkhoGross))return;
  for(const [f,sources] of independentSources)scopes.push({year,rule:f==='long-term-mandate'?'mixed-regime-long-term-reported-base':`mixed-regime-independent-${f}`,sources});
  const capDays=days-independentEfoDays;
  const ledger=accountMonetaryCells(earnings,decisions),mandateBase=totals.contractor+totals['long-term-mandate'],efoBase=totals['casual-employment'],ekhoOriginalBase=totals.ekho;
  if(ledger.status!=='complete'||ledger.totals.regular!==salary+mandateBase+efoBase+ekhoOriginalBase||ledger.totals.exempt||!positiveMoney(ledger.totals.regular+ledger.totals.bonus))return;
  const ekhoGross=roundProduct(ekhoOriginalBase,regime.grossPercent,100);
  if(ekhoOriginalBase&&!positiveMoney(ekhoGross))return;
  // Share the ordinary cap across wage, bonus and mandate; EFO does not
  // consume the pool. Reuse the EKHO envelope and original-base checks.
  const ordinaryGross=salary+ledger.totals.bonus+mandateBase;
  const historicalCeiling=capped?(ekhoOriginalBase?historicalEkhoCeiling(year,capDays,ordinaryGross,ekhoOriginalBase,groups.get('ekho')!):
    (()=>{const cap=ordinaryDailyCeiling(year,capDays,0,ordinaryGross);return cap?.withinCeiling?cap.ceiling:undefined;})()):undefined;
  if(capped&&historicalCeiling===undefined)return;
  if(capped)scopes.push({year,rule:'mixed-regime-historical-ceiling',sources:refs});
  if(timingSources.length)scopes.push({year,rule:'mixed-regime-2020-timing',sources:timingSources});
  if(floorSources.length)scopes.push({year,rule:'mixed-regime-ordinary-floor',sources:floorSources});
  if(scopes.some(s=>!preparationScopeValid(review,s)))return;
  return {row:{year,regular:salary+mandateBase+efoBase+ekhoGross,bonus:ledger.totals.bonus,exempt:0,days,...(capped?{capAlreadyApplied:true,capDays,assumedCappedMixedRegime:true as const,...(independentEfoDays?{assumedMixedIndependentEfoDays:independentEfoDays}:{}),...(efoBase?{assumedEfoOutsideCap:efoBase}:{})}:{}),...(ekhoOriginalBase?{assumedEkhoBase:ekhoOriginalBase}:{})},
    trace:{salary,bonus:ledger.totals.bonus,mandateBase,...(longTerm.length?{longTerm}:{}),...(timingSources.length?{oldLawBase}:{}),efoBase,ekhoOriginalBase,ekhoGross,days,...(independentPeriods.length?{independentPeriods}:{}),...(capped?{historicalCeiling,mandateRateTenths}:{}),assumedOrdinaryFloor:floorSources.length>0,monetaryCells:ledger.cells},scopes};
}
