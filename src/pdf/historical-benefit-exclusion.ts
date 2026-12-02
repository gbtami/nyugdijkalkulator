import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import type {PensionRow} from '../pension.js';
import type {BenefitBaselineTrace} from './benefit-baseline.js';
import {historicalBenefitEvidence,explicitHistoricalUnemployment} from './historical-benefit-probe.js';
import {accountMonetaryCells,annualSourceRefs,monetaryFields,preparationScopeValid,type AssumptionScope,type MonetaryDecision} from './preparation-contracts.js';
import {ordinaryDailyCeiling,ordinaryGrossAccounting} from './ordinary-money.js';
import {inclusiveSpan} from './preparation-evidence.js';

const allowed:readonly ReviewCode[]=['conditional-benefit','contribution-base','missing-regular','missing-earnings'];

/** Research-only candidate for the exclusion branch of Tny 22(2)(a),(h).
 * No selection or confirmation issuance. Not registered with the proposal
 * inventory until the classification and integration audit is complete.
 * Require an explicit eligible allowance or combined allowance/replacement label on every benefit earnings row; the
 * broad historical service label alone cannot classify an unknown payment.
 * The research window and complete-year constraint are implementation limits. */
export function historicalBenefitExclusionDraft(review:RegistryReview,entry:AnnualReview) {
  const {year,issues}=entry;
  if(!review.years.includes(entry)||!issues.includes('conditional-benefit')||issues.some(i=>!allowed.includes(i)))return;
  const evidence=historicalBenefitEvidence(review,year);
  if(!evidence||!('sources' in evidence)||!evidence.sources||!evidence.allRowsOwned||
    !evidence.wageChecks.length||evidence.wageChecks.some(c=>c.status!=='compared'||c.withinDailyAggregate!==true)||
    !evidence.benefitChecks.length||evidence.benefitChecks.some(c=>!['explicit-allowance','explicit-allowance-or-replacement'].includes(c.earningsLabel)||c.financialCoverage!=='complete'||!c.baseOnlyFields||!c.positiveBase))return;
  const {earnings,wages,benefits,clipped}=evidence.sources;
  // The diagnostic's aggregate label is not sufficient if future label
  // handling changes: preserve explicit eligible benefit evidence on each payment.
  if(benefits.some(r=>!explicitHistoricalUnemployment(r)))return;
  const decisions:MonetaryDecision[]=[];
  const wageCeilings=[];
  let wageDays=0;
  for(const wage of wages) {
    const ledger=ordinaryGrossAccounting(year,wage,[]);
    if(!ledger)return;
    const days=inclusiveSpan(wage);
    const ceiling=ordinaryDailyCeiling(year,days,0,ledger.totals.regular+ledger.totals.bonus+ledger.totals.exempt);
    if(!ceiling?.withinCeiling)return;
    wageCeilings.push(ceiling);
    wageDays+=days;
    decisions.push(...ledger.cells);
  }
  let benefitGross=0;
  for(const benefit of benefits) {
    benefitGross+=benefit.contributionBase!;
    for(const field of monetaryFields) {
      const value=benefit[field];
      decisions.push({source:{table:'earnings',page:benefit.page,serial:benefit.serial,field},
        role:value===null?'absent':value===0?'zero':field==='contributionBase'?'excluded':'corroborating',
        reason:field==='contributionBase'?'Explicit unemployment benefit excluded in this alternative; included netting unresolved':
          field==='paidPensionContribution'?'Reported contribution, not an additional earning or statutory deduction':'Blank or zero benefit field'});
    }
  }
  const monetary=accountMonetaryCells(earnings,decisions);
  if(monetary.status!=='complete'||!Number.isSafeInteger(benefitGross)||benefitGross>1e12||
    monetary.totals.regular+monetary.totals.bonus+monetary.totals.exempt>1e12)return;
  const recognisedDays=clipped.reduce((n,r)=>n+inclusiveSpan(r),0);
  const benefitDays=benefits.reduce((n,r)=>n+inclusiveSpan(r),0);
  if(wageDays+benefitDays!==recognisedDays||evidence.geometry.uncoveredInsuranceDays!==0)return;
  const scope:AssumptionScope={year,rule:'historical-disjoint-unemployment-exclusion',sources:annualSourceRefs(review,year)};
  if(!preparationScopeValid(review,scope))return;
  const row:PensionRow={year,regular:monetary.totals.regular,bonus:monetary.totals.bonus,exempt:monetary.totals.exempt,days:wageDays,capAlreadyApplied:true};
  const combined=benefits.some(r=>r.benefitKind==='unemploymentAllowanceOrEarningsReplacement');
  const trace:BenefitBaselineTrace={kind:combined?'unemploymentAllowanceOrEarningsReplacement':'unemploymentAllowance',year,gross:benefitGross,days:benefitDays,exclusionOnly:true,wage:row,
    ...(combined?{kinds:[...new Set(benefits.map(r=>r.benefitKind!))]}:{})};
  return {row,trace,monetary,wageCeilings,recognisedDays,scopes:[scope],favourableComparison:'deferred' as const};
}
