import type {RegistryReview} from './annual-review.js';
import type {SourceRow,EarningsRow,InsuranceRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';
import {prepareSimplifiedPdf} from './simplified-estimate.js';

const DAY=86400000;
const flags=['sicknessBenefit','accidentSicknessBenefit','childCareSicknessBenefit','passiveSicknessBenefit','unpaidLeave','ekhoEvidence','kataEvidence','agriculturalProducerEvidence','casualEmploymentEvidence','paidSickLeaveEvidence'] as const;
const fields=['regular','bonus','profitShare','exemptRegular','exemptBonus','contributionBase','paidPensionContribution','unpaidDays'] as const satisfies readonly (keyof EarningsRow)[];
const presence=(value:number|null)=>value===null?'empty':value===0?'zero':value>0?'positive':'other';

function describe(r:SourceRow,year:number) {
  const first=`${year}-01-01`,last=`${year}-12-31`;
  return {category:r.category??'unknown',benefitKind:r.benefitKind??null,
    span:r.start<first||r.end>last?'cross-year':r.start===first&&r.end===last?'full-year':'within-year',
    flags:flags.filter(flag=>r[flag]===true)};
}
function recognition(r:InsuranceRow) {
  const days=(Date.parse(r.end)-Date.parse(r.start))/DAY+1;
  return r.recognisedDays===days?'full':r.recognisedDays===0?'zero':r.recognisedDays>0&&r.recognisedDays<days?'partial':'other';
}
function relation(a:SourceRow,b:SourceRow) {
  if(a.end<b.start||b.end<a.start)return 'disjoint';
  if(a.start===b.start&&a.end===b.end)return 'exact';
  if(a.start<=b.start&&a.end>=b.end)return 'contains';
  if(b.start<=a.start&&b.end>=a.end)return 'contained';
  return 'overlap';
}

/** Opt-in local diagnostic. Never emit raw dates, day counts, financial values,
 * source identifiers or free text. Year/category information is still private. */
export function blockedYearProbe(review:RegistryReview) {
  const preparation=prepareSimplifiedPdf(review);
  return {preparationStatus:preparation.status,
    blockers:preparation.status==='unavailable'?preparation.blockers:[],
    years:preparation.years.filter(y=>y.status==='unavailable').map(y=>{
      const {insurance,earnings}=sourceRecordsForYear(review,y.year);
      return {year:y.year,issues:y.status==='unavailable'?y.issues:[],
        insurance:insurance.map(i=>({...describe(i,y.year),recognition:recognition(i)})),
        earnings:earnings.map(e=>({...describe(e,y.year),fields:Object.fromEntries(fields.map(f=>[f,presence(e[f])])),
          // Array order corresponds to the insurance array, not PDF serials.
          relationToInsurance:insurance.map(i=>relation(e,i))}))};
    })};
}
