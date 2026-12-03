import type {RegistryReview,AnnualReview} from './annual-review.js';
import {followingYearOtherWorkCompositionDraft} from './mandate-composition.js';
import {ordinaryRegimeForYear} from '../ordinary-insured-contributions.js';
import {annualNotionalTax,netEarnings} from '../net-earnings.js';
import {roundProduct} from '../rounding.js';

/** Research only, 2010 reporting interval and possible 2011 liability, 2026
 * award. Keep the original calendar allocation as a sensitivity reference,
 * NOT a finding that its tax/valorisation year or ceiling is correct. The
 * alternative payment-year allocation needs both years' evidence and
 * explicit treatment of the historical ceiling exceptions. Never transfer income or add service here. */
export function followingYearOtherWorkNettingReferences(review:RegistryReview,entry:AnnualReview) {
  if(entry.year!==2010||!review.start.startsWith('2026-'))return;
  const draft=followingYearOtherWorkCompositionDraft(review,entry);
  if(!draft||draft.row.exempt!==0||draft.trace.mandateBase<=0||
    draft.trace.mandateBase>=draft.row.regular||draft.row.capAlreadyApplied!==true||
    !draft.scopes.some(s=>s.rule==='other-work-following-year-payment-research'))return;
  const current=ordinaryRegimeForYear(2010,'standard-insured-mandate');
  const following=ordinaryRegimeForYear(2011,'standard-insured-mandate');
  if(current?.rateTenths!==155||following?.rateTenths!==160||draft.trace.rateTenths!==current.rateTenths)return;
  try {
    const {row,trace}=draft;
    // Existing reported-year arithmetic as a counterfactual, not an
    // authorization to disregard the contribution discrepancy.
    const reportedYearReference=netEarnings({...row,assumedMandateBase:trace.mandateBase,assumedMandatePeriod:'1997-2012-composed-standard'});
    const old=reportedYearReference.assumedMandateContribution;
    if(!old||old.rate!==15.5)return;
    const afterContributions=roundProduct(trace.mandateBase,1000-following.rateTenths,1000);
    const regularAfterContributions=reportedYearReference.regularAfterContributions-old.afterContributions+afterContributions;
    const bonusAfterContributions=reportedYearReference.bonusAfterContributions;
    const tax=annualNotionalTax(row.year,row.days,regularAfterContributions,bonusAfterContributions);
    const net=regularAfterContributions+bonusAfterContributions-tax.tax;
    if(net<0)return;
    const followingYearDeductionReference={year:row.year,days:row.days,eligibleGross:reportedYearReference.eligibleGross,
      mandateContribution:{gross:trace.mandateBase,rate:following.rateTenths/10,afterContributions,contributions:trace.mandateBase-afterContributions},
      regularAfterContributions,bonusAfterContributions,...tax,net,
      valorised:roundProduct(net,reportedYearReference.factorThousandths,1000)};
    return {status:'research-only' as const,draft,reportedYearReference,followingYearDeductionReference,
      paymentDate:'not-established' as const,incomeYear:'not-established' as const,
      ceilingAttribution:'not-established' as const};
  } catch(error) {if(!(error instanceof RangeError))throw error;return;}
}
