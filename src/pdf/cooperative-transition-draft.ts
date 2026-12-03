import type {RegistryReview} from './annual-review.js';
import {accountMonetaryCells,annualSourceRefs,monetaryFields,preparationScopeValid,type MonetaryDecision} from './preparation-contracts.js';
import {calendarCoverage,completeYearSources,emptyOrZero,inclusiveSpan,positiveMoney} from './preparation-evidence.js';
import {conflictingHistoricalCooperativeEvidence} from './historical-cooperative-probe.js';
import {cooperative1992TaxReferences} from '../historical-cooperative-netting.js';
import {roundProduct} from '../rounding.js';

/** Research only: exact disjoint, separately reported pre/post-March sources.
 * Relationship dates are not payment dates. Matching contributions and the
 * aggregate ceiling screen do not establish monthly liability or subtype.
 * Do not split money or workday units in a cross-boundary source record. */
export function cooperative1992TransitionDraft(review:RegistryReview,assumedExcludedDays:number) {
  const year=1992;
  if(!Number.isSafeInteger(assumedExcludedDays)||assumedExcludedDays<0)return;
  const entry=review.years.find(e=>e.year===year);
  if(!entry?.issues.includes('agricultural-cooperative-unresolved')||entry.issues.some(i=>
    !['agricultural-cooperative-unresolved','unrecognised-category','missing-earnings','partially-recognised-insurance','contribution-base','missing-regular','early-ceiling'].includes(i)))return;
  const sources=completeYearSources(review,entry);
  if(!sources)return;
  const {insurance,earnings}=sources,all=[...insurance,...earnings];
  const scope={year,rule:`historical-cooperative-1992-transition-references-excluded-${assumedExcludedDays}`,sources:annualSourceRefs(review,year)};
  if(!preparationScopeValid(review,scope)||all.some(r=>r.category!=='agricultural-cooperative'||conflictingHistoricalCooperativeEvidence(r))||
    all.some(r=>r.start<'1992-03-01'&&r.end>='1992-03-01'))return;
  const geometry=calendarCoverage(year,insurance,earnings);
  if(!geometry||geometry.overlappingInsuranceDays||geometry.overlappingEarningsDays||geometry.uncoveredInsuranceDays||geometry.uncoveredEarningsDays||insurance.length!==earnings.length)return;
  const decisions:MonetaryDecision[]=[];
  let preGross=0,postGross=0,preDays=0,postDays=0,membershipDays=0,postCeiling=0;
  for(const i of insurance) {
    const matches=earnings.filter(e=>e.start===i.start&&e.end===i.end);
    if(matches.length!==1)return;
    const e=matches[0]!,span=inclusiveSpan(i),S=i.recognisedDays,pre=i.end<'1992-03-01';
    if(!Number.isSafeInteger(S)||S<1||S>span||!emptyOrZero(e.unpaidDays)||
      ![e.bonus,e.profitShare,e.exemptRegular,e.exemptBonus].every(emptyOrZero)||!positiveMoney(e.paidPensionContribution))return;
    let gross:number,owned:'regular'|'contributionBase';
    if(pre) {
      if(!positiveMoney(e.regular)||(!emptyOrZero(e.contributionBase)&&e.contributionBase!==e.regular)||
        typeof i.tenHourWorkdays!=='number'||!Number.isSafeInteger(i.tenHourWorkdays)||i.tenHourWorkdays<1)return;
      gross=e.regular;owned='regular';
      if(e.paidPensionContribution!==roundProduct(gross,10,100))return;
      preGross+=gross;preDays+=S;
    } else {
      // Full calendar months only: 75,000 per month is an aggregate
      // plausibility screen, not proof of actual monthly cap allocation.
      const first=Number(i.start.slice(5,7)),last=Number(i.end.slice(5,7));
      if(i.start.slice(8)!=='01'||Number(i.end.slice(8))!==new Date(Date.UTC(year,last,0)).getUTCDate()||S!==span||
        !positiveMoney(e.contributionBase)||(!emptyOrZero(e.regular)&&e.regular!==e.contributionBase))return;
      gross=e.contributionBase;owned='contributionBase';
      const ceiling=(last-first+1)*75000;
      if(gross>ceiling||e.paidPensionContribution!==roundProduct(gross,6,100))return;
      postGross+=gross;postDays+=S;postCeiling+=ceiling;
    }
    membershipDays+=span;
    decisions.push(...monetaryFields.map((field):MonetaryDecision=>({source:{table:'earnings',page:e.page,serial:e.serial,field},
      role:e[field]===null?'absent':e[field]===0?'zero':field===owned?'regular':'corroborating',
      reason:field===owned?(pre?'Hypothesis: pre-March reported regular is eligible taxable gross':'Hypothesis: post-March reported base is eligible, already capped taxable gross'):'Absent/zero or corroboration; not additional earnings'})));
  }
  if(!postDays||preDays+postDays<=assumedExcludedDays||preGross+postGross>1e12)return;
  const ledger=accountMonetaryCells(earnings,decisions);
  if(ledger.status!=='complete'||ledger.totals.regular!==preGross+postGross)return;
  const references=cooperative1992TaxReferences({preGross,postGross,membershipDays,preDays,postDays,assumedExcludedDays});
  return {status:'research-only' as const,scope,ledger,references,postCeiling,
    incomeEvidence:'assumed-taxable-eligible' as const,divisorEvidence:'assumed-not-established' as const,
    ceilingEvidence:'reported-base-and-aggregate-screen-only' as const};
}
