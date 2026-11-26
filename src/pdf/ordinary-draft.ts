import {ordinaryKind, ordinaryFieldsPresent, type RowFields} from '../form-data.js';
import type {RegistryReview} from './annual-review.js';
import {sourceRecordsForYear} from './source-records.js';

/** Copy one unambiguous source BASE as a draft, not as legally eligible gross.
 * Never infer payment dates, occupation, cap days, or divisor days from the PDF.
 * Other ordinary rows in the same year still require independent review. */
export function ordinaryBaseDraft(review:RegistryReview,year:number) {
  const kind=ordinaryKind(year),entry=review.years.find(y=>y.year===year);
  if(!kind||!entry||entry.issues.some(i=>['layout-issues','coverage-unconfirmed','conditional-benefit','conditional-overlap','outside-document','partial-document-year'].includes(i)))return;
  const {earnings,insurance}=sourceRecordsForYear(review,year);
  const category=year===1995?'self-employed':'primary-company-member';
  const matches=earnings.filter(r=>r.category===category);
  if(matches.length!==1)return;
  const r=matches[0]!;
  if(r.start<(year===1995?'1995-04-01':'1996-01-01')||r.end>`${year}-12-31`||r.contributionBase===null||!Number.isSafeInteger(r.contributionBase)||r.contributionBase<=0||r.contributionBase>1e12||
    [r.regular,r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].some(n=>n!==null&&n!==0))return;
  const overlaps=(o:{start:string;end:string})=>o.start<=r.end&&o.end>=r.start;
  if(earnings.some(o=>o!==r&&overlaps(o))||insurance.some(o=>overlaps(o)&&o.category!==category&&!(year===1996&&o.category==='company-member')))return;
  // Generic company-member insurance is compatible with a more specific JEL
  // earnings label, but does not prove its regime. This is a draft only.
  return {gross:r.contributionBase,page:r.page,serial:r.serial};
}
export function planOrdinaryDraft(review:RegistryReview,start:string,row:RowFields):RowFields {
  const draft=ordinaryBaseDraft(review,row.year);
  if(start!==review.start||!draft||ordinaryFieldsPresent(row.ordinaryIncome))throw Error('Cannot stage ordinary income draft');
  return {...row,ordinaryIncome:{gross:String(draft.gross),paymentFrom:'',paymentTo:'',capDays:'',confirmed:false}};
}
