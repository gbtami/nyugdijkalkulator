import {ekhoRegime} from '../ekho-regime.js';
import {ordinaryRegimeForYear} from '../ordinary-insured-contributions.js';
import {ordinaryDailyCeiling} from './ordinary-money.js';
import {roundProduct} from '../rounding.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {SourceRow,EarningsRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';
import {emptyOrZero,positiveMoney,inclusiveSpan,withinCalendarYear} from './preparation-evidence.js';
import {combinedOrdinaryMinimum,prepareOrdinaryRelationship} from './ordinary-absence.js';
import {mandateMonetaryComponent} from './mandate-composition.js';
import {efoMonetaryComponent} from './efo-composition.js';
import {ekhoMonetaryComponent,historicalEkhoCeiling} from './ekho-composition.js';
import {accountMonetaryCells,annualSourceRefs,preparationScopeValid,type AssumptionScope,type MonetaryDecision,type AccountedMonetaryCell} from './preparation-contracts.js';

const families=['contractor','casual-employment','ekho'] as const;
type Family=typeof families[number];
const components={contractor:mandateMonetaryComponent,'casual-employment':efoMonetaryComponent,ekho:ekhoMonetaryComponent};
const special=(r:SourceRow)=>r.benefitKind||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.paidSickLeaveEvidence||r.passiveSicknessBenefit;
const absence=(r:SourceRow)=>r.unpaidLeave||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit;
export interface MixedRegimeTrace {salary:number;bonus:number;mandateBase:number;oldLawBase?:number;efoBase:number;ekhoOriginalBase:number;ekhoGross:number;days:number;historicalCeiling?:number;mandateRateTenths?:number;assumedOrdinaryFloor:boolean;monetaryCells:readonly AccountedMonetaryCell[]}

/** Capped and uncapped cross-family composition. Only payment-only special records
 * wholly contained in fully recognised paid ordinary employment. No new day,
 * eligibility or deduction rules: reuse existing family components.
 * Do not infer identity or additional service from the payment envelopes. */
export function composedMixedRegimePreparation(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:MixedRegimeTrace;scopes:AssumptionScope[]}|undefined {
  const {year,issues}=entry,regime=ekhoRegime(year),capped=year<=2012;
  if(year<2006||year>2026||!regime||!review.start.startsWith('2026-')||!review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    issues.some(i=>!['contractual-coverage-unconfirmed','insured-income-regime','casual-employment-unresolved','ekho-unresolved','unrecognised-category','contribution-base','missing-regular','overlapping-earnings','insurance-coverage','partial-document-year','missing-earnings',...(capped?['mixed-ceiling']:[])].includes(i)))return;
  const {insurance,earnings}=sourceRecordsForYear(review,year),wages=earnings.filter(r=>r.category==='employee');
  const groups=new Map(families.map(f=>[f,earnings.filter(r=>r.category===f)]));
  const active=families.filter(f=>groups.get(f)!.length>0);
  if(active.length<2||!wages.length||insurance.length!==wages.length||wages.length+active.reduce((n,f)=>n+groups.get(f)!.length,0)!==earnings.length||
    insurance.length!==entry.insuranceSources.length||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>special(r)||absence(r)||!withinCalendarYear(r,year)||r.start<review.coverage!.start||r.end>review.coverage!.end||r.end>=review.start)||
    insurance.some(i=>i.category!=='employee'||i.ekhoEvidence||i.casualEmploymentEvidence||!emptyOrZero(i.tenHourWorkdays??null)||i.recognisedDays!==inclusiveSpan(i))||
    wages.some(w=>w.ekhoEvidence||w.casualEmploymentEvidence||!emptyOrZero(w.unpaidDays)||!positiveMoney(w.paidPensionContribution)))return;
  let mandateRateTenths:number|undefined;
  const mandateFrom=year===2020?'2020-07-01':year===2010?'2010-01-11':`${year}-01-01`;
  if(active.includes('contractor')) {
    if(!issues.includes('contractual-coverage-unconfirmed'))return;
    const m=ordinaryRegimeForYear(year,year<2020?'standard-insured-mandate':'standard-unified-insured');
    if(m?.from!==mandateFrom||m.to!==`${year}-12-31`||(!capped&&m.rateTenths!==(year<2020?170:185)))return;
    mandateRateTenths=m.rateTenths;
  }
  if(active.includes('ekho')&&!issues.includes('ekho-unresolved')||active.includes('casual-employment')&&!issues.includes('casual-employment-unresolved'))return;
  const ordered=[...insurance].sort((a,b)=>a.start.localeCompare(b.start));
  if(ordered.some((i,k)=>k>0&&i.start<=ordered[k-1]!.end))return;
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
  const totals:Record<Family,number>={contractor:0,'casual-employment':0,ekho:0};
  const keys=new Set<string>();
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
      if(!c||keys.has(key)||(f!=='ekho'&&r.start<=last)||!ordered.some(i=>r.start>=i.start&&r.end<=i.end))return;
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
    scopes.push({year,rule:`mixed-regime-${f}`,sources:refs.filter(s=>s.table==='insurance'||wages.some(w=>w.page===s.page&&w.serial===s.serial)||rows.some(r=>r.page===s.page&&r.serial===s.serial))});
  }
  const ledger=accountMonetaryCells(earnings,decisions),mandateBase=totals.contractor,efoBase=totals['casual-employment'],ekhoOriginalBase=totals.ekho;
  if(ledger.status!=='complete'||ledger.totals.regular!==salary+mandateBase+efoBase+ekhoOriginalBase||ledger.totals.exempt||!positiveMoney(ledger.totals.regular+ledger.totals.bonus))return;
  const ekhoGross=roundProduct(ekhoOriginalBase,regime.grossPercent,100);
  if(ekhoOriginalBase&&!positiveMoney(ekhoGross))return;
  // Share the ordinary cap across wage, bonus and mandate; EFO does not
  // consume the pool. Reuse the EKHO envelope and original-base checks.
  const ordinaryGross=salary+ledger.totals.bonus+mandateBase;
  const historicalCeiling=capped?(ekhoOriginalBase?historicalEkhoCeiling(year,days,ordinaryGross,ekhoOriginalBase,groups.get('ekho')!):
    (()=>{const cap=ordinaryDailyCeiling(year,days,0,ordinaryGross);return cap?.withinCeiling?cap.ceiling:undefined;})()):undefined;
  if(capped&&historicalCeiling===undefined)return;
  if(capped)scopes.push({year,rule:'mixed-regime-historical-ceiling',sources:refs});
  if(timingSources.length)scopes.push({year,rule:'mixed-regime-2020-timing',sources:timingSources});
  if(floorSources.length)scopes.push({year,rule:'mixed-regime-ordinary-floor',sources:floorSources});
  if(scopes.some(s=>!preparationScopeValid(review,s)))return;
  return {row:{year,regular:salary+mandateBase+efoBase+ekhoGross,bonus:ledger.totals.bonus,exempt:0,days,...(capped?{capAlreadyApplied:true,capDays:days,assumedCappedMixedRegime:true as const,...(efoBase?{assumedEfoOutsideCap:efoBase}:{})}:{}),...(ekhoOriginalBase?{assumedEkhoBase:ekhoOriginalBase}:{})},
    trace:{salary,bonus:ledger.totals.bonus,mandateBase,...(timingSources.length?{oldLawBase}:{}),efoBase,ekhoOriginalBase,ekhoGross,days,...(capped?{historicalCeiling,mandateRateTenths}:{}),assumedOrdinaryFloor:floorSources.length>0,monetaryCells:ledger.cells},scopes};
}
