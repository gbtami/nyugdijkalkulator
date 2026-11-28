import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';
import {roundProduct} from '../rounding.js';

const DAY=86400000;
const allowed:readonly ReviewCode[]=['ekho-unresolved','unrecognised-category','contribution-base','missing-regular'];
const zero=(v:number|null)=>v===null||v===0;
const positive=(v:number|null):v is number=>v!==null&&Number.isSafeInteger(v)&&v>0&&v<=1e12;
const special=(r:SourceRow)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||r.unpaidLeave||r.kataEvidence||r.agriculturalProducerEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence;
const span=(r:SourceRow)=>(Date.parse(r.end)-Date.parse(r.start))/DAY+1;
const valid=(r:SourceRow,year:number)=>[r.start,r.end].every(d=>d.startsWith(`${year}-`)&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d)&&span(r)>0;

/** Corroboration, not an eligibility test. The strict probe remains unchanged.
 * Allow up to 3 Ft from the exact aggregate and 0.001 percentage points,
 * for separately rounded payments. Reject ambiguous small amounts. */
function plausibleFullRate(base:number,paid:number):boolean {
  const b=BigInt(base),p=BigInt(paid);
  return [39n,150n].filter(rate=>{
    const delta=p*1000n-b*rate,abs=delta<0n?-delta:delta;
    return abs<=3000n&&abs*100n<=b;
  }).length===1;
}
export interface EkhoScenarioTrace {salary:number;bonus:number;originalBase:number;gross:number;afterContributions:number;records:number;days:number}

/** Explicit research assumption, not automatic statutory support. Only distinct
 * positive EKHO base records fully concurrent with paid, fully recognised
 * ordinary employee periods; no additional service or divisor days. */
export function ekhoScenario(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:EkhoScenarioTrace}|undefined {
  const {year}=entry;
  if(year<2015||year>2021||!entry.issues.includes('ekho-unresolved')||entry.issues.some(i=>!allowed.includes(i))||
    !review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(!insurance.length||insurance.length!==entry.insuranceSources.length||!earnings.length||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>!valid(r,year)||special(r)||r.start<review.coverage!.start||r.end>review.coverage!.end||r.end>=review.start))return;
  const insured=new Set<number>(),paid=new Set<number>();
  for(const i of insurance) {
    if(i.category!=='employee'||i.ekhoEvidence||i.recognisedDays!==span(i))return;
    for(let d=Date.parse(i.start);d<=Date.parse(i.end);d+=DAY) {if(insured.has(d))return;insured.add(d);}
  }
  let salary=0,bonus=0,originalBase=0,records=0;
  const ekhoKeys=new Set<string>();
  for(const r of earnings) {
    if(![r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero)||!positive(r.paidPensionContribution))return;
    if(r.category==='employee'&&!r.ekhoEvidence) {
      if(!positive(r.regular)||!zero(r.contributionBase)||!(zero(r.bonus)||positive(r.bonus))||
        insurance.filter(i=>i.start===r.start&&i.end===r.end).length!==1)return;
      salary+=r.regular;bonus+=r.bonus??0;
      for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY) {if(!insured.has(d)||paid.has(d))return;paid.add(d);}
    } else if(r.category==='ekho') {
      if(!zero(r.regular)||!zero(r.bonus)||!positive(r.contributionBase)||!plausibleFullRate(r.contributionBase,r.paidPensionContribution))return;
      const key=[r.start,r.end,r.contributionBase,r.paidPensionContribution].join('/');
      if(ekhoKeys.has(key))return;ekhoKeys.add(key);
      for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY)if(!insured.has(d))return;
      originalBase+=r.contributionBase;records++;
    } else return;
  }
  if(!records||!salary||!paid.size||paid.size!==insured.size||!positive(originalBase))return;
  const gross=roundProduct(originalBase,61,100),regular=salary+gross;
  if(!positive(gross)||!positive(regular+bonus))return;
  return {row:{year,regular,bonus,exempt:0,days:paid.size,assumedEkhoBase:originalBase},
    trace:{salary,bonus,originalBase,gross,afterContributions:roundProduct(gross,945,1000),records,days:paid.size}};
}
