import type {PensionRow} from '../pension.js';
import type {IsolatedBenefitKind} from '../benefit-netting.js';
import {dailyCeiling,yearDays} from '../historical.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import {sourceRecordsForYear} from './source-records.js';

export interface BenefitBaselineTrace {
  kind:IsolatedBenefitKind;
  year:number;
  gross:number;
  days:number;
  /** Historical exclusion-only scenario; no supported included netting. */
  exclusionOnly?:true;
  /** Present only for a complete, nonoverlapping ordinary wage part. */
  wage?:PensionRow;
}
const allowed:readonly ReviewCode[]=['conditional-benefit','contribution-base','missing-regular','missing-earnings'];

/** MÁK guide: omit income and divisor days in an isolated supported benefit year.
 * Require exact category evidence in both tables and the reported base for a
 * subsequent hypothetical comparison. Mixed years permit only exact, disjoint
 * ordinary wage pairs. No inferred payment dates or partial recognition. */
export function benefitBaseline(review:RegistryReview,entry:AnnualReview):BenefitBaselineTrace|undefined {
  const {year,issues}=entry;
  const historical=year>=1998&&year<=2000;
  if((!historical&&(year<2021||year>2025))||!issues.includes('conditional-benefit')||issues.some(i=>!allowed.includes(i))||
    !review.coverage||review.layoutIssues.length)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(insurance.length!==entry.insuranceSources.length||earnings.length!==entry.sources.length||insurance.length!==earnings.length)return;
  const bi=insurance.filter(r=>r.category==='conditional-benefit'),be=earnings.filter(r=>r.category==='conditional-benefit');
  if(bi.length!==1||be.length!==1)return;
  const [i]=bi,[e]=be;
  if(!i||!e||!i.benefitKind||i.benefitKind!==e.benefitKind||[i,e].some(r=>r.category!=='conditional-benefit')||i.start!==e.start||i.end!==e.end||!i.start.startsWith(`${year}-`)||!i.end.startsWith(`${year}-`))return;
  const kind=i.benefitKind;
  if(historical&&(kind!=='gyes'||insurance.length<2))return;
  if(kind==='gyed'&&year>=2025)return;
  const days=(Date.parse(i.end)-Date.parse(i.start))/86400000+1;
  if(!Number.isSafeInteger(days)||days<1||(kind==='jobseekerAllowance'?days>90:insurance.length===1&&days!==yearDays(year)))return;
  if(i.recognisedDays!==days||e.end>=review.start||e.contributionBase===null||!Number.isSafeInteger(e.contributionBase)||e.contributionBase<=0||e.contributionBase>1e12||
    [e.regular,e.bonus,e.profitShare,e.exemptRegular,e.exemptBonus,e.unpaidDays].some(v=>v!==null&&v!==0))return;
  const trace={kind,year,gross:e.contributionBase,days};
  if(insurance.length===1)return trace;
  const wages=earnings.filter(r=>r!==e),insured=insurance.filter(r=>r!==i);
  const used=new Set( [i] );
  let regular=0,wageDays=0;
  for(const w of wages) {
    if(w.category!=='employee'||w.benefitKind||!w.start.startsWith(`${year}-`)||!w.end.startsWith(`${year}-`)||w.end>=review.start||
      w.regular===null||!Number.isSafeInteger(w.regular)||w.regular<=0||
      [w.bonus,w.profitShare,w.exemptRegular,w.exemptBonus,w.contributionBase,w.unpaidDays].some(v=>v!==null&&v!==0))return;
    const n=(Date.parse(w.end)-Date.parse(w.start))/86400000+1;
    if(!Number.isSafeInteger(n)||n<1)return;
    const matches=insured.filter(r=>r.category==='employee'&&!r.benefitKind&&r.start===w.start&&r.end===w.end&&r.recognisedDays===n);
    if(matches.length!==1||used.has(matches[0]!))return;
    const match=matches[0]!;
    if([...used].some(r=>r.start<=match.end&&match.start<=r.end))return;
    used.add(match);regular+=w.regular;wageDays+=n;
  }
  if(used.size!==insurance.length||regular>1e12||wageDays+days>yearDays(year))return;
  // Historical baseline only: retain disjoint wages if below the aggregate
  // daily ceiling, without allocating a cap between wages and benefit.
  if(historical) {
    const cap=dailyCeiling(year);
    if(cap===null||regular>cap*wageDays)return;
    return {...trace,exclusionOnly:true,wage:{year,regular,bonus:0,exempt:0,days:wageDays,capAlreadyApplied:true}};
  }
  return {...trace,wage:{year,regular,bonus:0,exempt:0,days:wageDays}};
}
