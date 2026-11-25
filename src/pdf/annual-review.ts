import type { EarningsRow, InsuranceRow, LayoutResult, ServiceStatement } from './registry-layout.js';
import { AWARD_YEAR, FIRST_YEAR, availableDays, validStart, type RowFields } from '../form-data.js';
import { dailyCeiling } from '../historical.js';
import { snapshotSourceRecords, type SourceRecords } from './source-records.js';

const DAY=86_400_000;
const day=(s:string)=>Date.parse(s)/DAY;
const yearOf=(s:string)=>Number(s.slice(0,4));
const span=(r:{start:string;end:string})=>day(r.end)-day(r.start)+1;
const positive=(n:number|null)=>n!==null && n>0;
const overlaps=(a:{start:string;end:string},b:{start:string;end:string})=>a.start<=b.end&&b.start<=a.end;
const moneyFields=(r:EarningsRow)=>[r.regular,r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.contributionBase];
const hasMoney=(r:EarningsRow)=>moneyFields(r).some(positive);

export type ReviewCode = 'layout-issues'|'coverage-unconfirmed'|'outside-document'|'partial-document-year'|'no-earnings-record'|
  'unrecognised-category'|'conditional-benefit'|'conditional-overlap'|'contribution-base'|'profit-share'|'exempt-bonus'|'exempt-after-1990'|
  'missing-regular'|'missing-earnings'|'unpaid-ambiguous'|'unpaid-unmatched'|'overlapping-earnings'|'insurance-coverage'|
  'cross-year-record'|'after-start'|'early-ceiling'|'mixed-ceiling'|'invalid-aggregate'|'unconfirmed-service'|'service-mismatch'|'overlapping-insurance'|'service-after-start';
export interface AnnualCandidate { regular:number; bonus:number; exempt:number; days:number }
export interface AnnualReview {
  year:number;
  /** A proposal only; null means do not prefill this year. */
  candidate:AnnualCandidate|null;
  issues:ReviewCode[];
  /** Page and serial only; do not copy employer names or free text. */
  sources:{page:number;serial:number}[];
  /** Coarse hints only, including insurance-only evidence of benefit periods. */
  conditionalSources:{page:number;serial:number;table:'insurance'|'earnings'}[];
  insuranceSources:{page:number;serial:number}[];
}
export interface RegistryReview {
  start:string;
  coverage:ServiceStatement|null;
  serviceIssues:ReviewCode[];
  layoutIssues:LayoutResult['issues'];
  /** Never substitutes for authority's amount-specific service time. */
  recognisedDays:number|null;
  insuranceDaySum:number;
  years:AnnualReview[];
  /** Minimal extracted fields for local source inspection, not additional legal inputs. */
  sourceRecords:SourceRecords;
  requiresReview:true;
}

function statement(layout:LayoutResult):ServiceStatement|null {
  const rows=[...layout.insurance,...layout.earnings];
  if (!rows.length) return null;
  const choices=(layout.serviceStatements??[]).filter(s=>rows.every(r=>r.start>=s.start&&r.end<=s.end));
  const unique=choices.filter((s,i)=>choices.findIndex(t=>t.start===s.start&&t.end===s.end&&t.years===s.years&&t.days===s.days)===i);
  return unique.length===1?unique[0]!:null;
}
function addDays(set:Set<number>,r:{start:string;end:string}) {
  for(let d=day(r.start);d<=day(r.end);d++) set.add(d);
}
function coveredByInsurance(wages:readonly EarningsRow[], insurance:readonly InsuranceRow[], range:{start:string;end:string}):boolean {
  // Only fully recognised, ordinary insurance intervals may establish the
  // tentative coverage of an ordinary wage record. Not a legal service-time calculation.
  const days=new Set<number>();
  for(const r of insurance) if(r.category==='employee'&&r.recognisedDays===span(r)) addDays(days,{start:r.start>range.start?r.start:range.start,end:r.end<range.end?r.end:range.end});
  return wages.every(r=>{for(let d=day(r.start);d<=day(r.end);d++) if(!days.has(d)) return false;return true;});
}

/** Conservative review model for a single supported registry layout. Never calculates a pension. */
export function reviewRegistry(layout:LayoutResult,start:string):RegistryReview {
  if(!validStart(start)) throw new RangeError('Only 2026 commencement dates are supported');
  if(layout.insurance.length+layout.earnings.length>5000) throw new RangeError('Registry row limit');
  const coverage=statement(layout);
  const serviceIssues:ReviewCode[]=[];
  if(layout.issues.length) serviceIssues.push('layout-issues');
  if(!coverage) serviceIssues.push('unconfirmed-service');
  const insuranceDaySum=layout.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  const recognisedDays=coverage?coverage.years*365+coverage.days:null;
  if(recognisedDays!==null&&insuranceDaySum!==recognisedDays) serviceIssues.push('service-mismatch');
  if(coverage && coverage.end>=start) serviceIssues.push('service-after-start');
  const ordered=[...layout.insurance].filter(r=>r.recognisedDays>0).sort((a,b)=>a.start.localeCompare(b.start));
  let latest='';
  for(const r of ordered) {if(r.start<=latest) {serviceIssues.push('overlapping-insurance');break;} if(r.end>latest) latest=r.end;}

  const years:AnnualReview[]=[];
  for(let year=FIRST_YEAR;year<=AWARD_YEAR;year++) {
    if(!availableDays(year,start)) continue;
    const from=`${year}-01-01`,to=`${year}-12-31`;
    const last=new Date(Math.min(Date.parse(start)-DAY,Date.parse(to))).toISOString().slice(0,10);
    const range={start:from,end:last};
    const records=layout.earnings.filter(r=>overlaps(r,range));
    const insurance=layout.insurance.filter(r=>overlaps(r,range));
    const issues=new Set<ReviewCode>();
    if(layout.issues.length) issues.add('layout-issues');
    if(!coverage) issues.add('coverage-unconfirmed');
    else if(last<coverage.start||from>coverage.end) issues.add('outside-document');
    else if(from<coverage.start||last>coverage.end) issues.add('partial-document-year');
    if(!records.length) issues.add('no-earnings-record');
    if(insurance.some(r=>r.category!=='employee'&&r.category!=='conditional-benefit')) issues.add('unrecognised-category');
    const benefitInsurance=insurance.filter(r=>r.category==='conditional-benefit');
    const benefitEarnings=records.filter(r=>r.category==='conditional-benefit');
    const benefitPeriods=[...benefitInsurance,...benefitEarnings];
    if(benefitPeriods.length) issues.add('conditional-benefit');
    // Tny 22(2)(h): concurrent insured earnings may be conditional too.
    // Dates alone cannot establish payment periods or their legal grouping.
    if(records.some(r=>r.category==='employee'&&benefitPeriods.some(b=>overlaps(r,b)))) issues.add('conditional-overlap');
    const conditionalSources=[...benefitInsurance.map(({page,serial})=>({page,serial,table:'insurance' as const})),...benefitEarnings.map(({page,serial})=>({page,serial,table:'earnings' as const}))];
    const wages:EarningsRow[]=[], absences:EarningsRow[]=[];
    for(const r of records) {
      if(yearOf(r.start)!==year||yearOf(r.end)!==year) {issues.add('cross-year-record');continue;}
      if(r.end>=start) {issues.add('after-start');continue;}
      if(r.category==='conditional-benefit') issues.add('conditional-benefit');
      else if(r.category==='unpaid') {
        if(hasMoney(r)||positive(r.paidPensionContribution)||r.unpaidDays!==span(r)) issues.add('unpaid-ambiguous');
        else absences.push(r);
        continue;
      } else if(r.category!=='employee') issues.add('unrecognised-category');
      if(positive(r.contributionBase)) issues.add('contribution-base');
      if(positive(r.profitShare)) issues.add('profit-share');
      if(positive(r.exemptBonus)) issues.add('exempt-bonus');
      if(year>1990&&positive(r.exemptRegular)) issues.add('exempt-after-1990');
      if(r.regular===null) issues.add('missing-regular');
      if(!hasMoney(r)) issues.add('missing-earnings');
      if(positive(r.unpaidDays)) issues.add('unpaid-ambiguous');
      if(r.category==='employee'&&hasMoney(r)) wages.push(r);
    }
    // An income record overlapping another is not necessarily a duplicate, but
    // without employment association and cap-day verification we cannot decide.
    const sortedWages=[...wages].sort((a,b)=>a.start.localeCompare(b.start));
    let latestWageEnd='';
    for(const r of sortedWages) {if(r.start<=latestWageEnd) {issues.add('overlapping-earnings');break;} if(r.end>latestWageEnd) latestWageEnd=r.end;}
    if(wages.length&&!coveredByInsurance(wages,insurance,range)) issues.add('insurance-coverage');
    const earningDays=new Set<number>(),unpaidDays=new Set<number>();
    for(const r of wages) addDays(earningDays,r);
    for(const r of absences) {
      const owners=wages.filter(w=>overlaps(w,r));
      if(owners.length!==1||owners[0]!.start>r.start||owners[0]!.end<r.end) {issues.add('unpaid-unmatched');continue;}
      addDays(unpaidDays,r);
    }
    for(const d of unpaidDays) earningDays.delete(d);
    // Insurance periods with no matching earnings may be legitimately excluded
    // or absent from the registry; do not silently treat them as zero.
    for(const r of insurance) {
      if(r.recognisedDays===0) continue;
      const a=Math.max(day(r.start),day(from)),b=Math.min(day(r.end),day(last));
      for(let d=a;d<=b;d++) if(!earningDays.has(d)&&!unpaidDays.has(d)) {issues.add('missing-earnings');break;}
    }
    if((year===1992||year===1993)&&records.length) issues.add('early-ceiling');
    const regular=wages.reduce((n,r)=>n+(r.regular??0),0),bonus=wages.reduce((n,r)=>n+(r.bonus??0),0),exempt=wages.reduce((n,r)=>n+(r.exemptRegular??0),0),days=earningDays.size;
    const ceiling=dailyCeiling(year);
    // Even regular-only over-cap rows need a separate review of cap days.
    if(ceiling!==null&&year>1993&&regular+bonus+exempt>ceiling*days) issues.add('mixed-ceiling');
    if(wages.length&&(!days||days>availableDays(year,start)||!(regular||bonus||exempt)||[regular,bonus,exempt].some(n=>!Number.isSafeInteger(n)||n<0||n>1e12))) issues.add('invalid-aggregate');
    if(!wages.length&&!issues.size) issues.add('no-earnings-record');
    years.push({year,candidate:issues.size?null:{regular,bonus,exempt,days},issues:[...issues],sources:records.map(({page,serial})=>({page,serial})),conditionalSources,insuranceSources:insurance.map(({page,serial})=>({page,serial}))});
  }
  return {start,coverage,serviceIssues,layoutIssues:layout.issues.map(i=>({...i})),recognisedDays,insuranceDaySum,years,sourceRecords:snapshotSourceRecords(layout,years),requiresReview:true};
}

/** Explicitly accept selected clean proposals only. Never creates zero rows,
 * confirms the full history, changes service time, or overwrites manual fields. */
export function acceptedRows(review:RegistryReview,selected:readonly number[]):RowFields[] {
  if(new Set(selected).size!==selected.length) throw Error('Duplicate reviewed year');
  return selected.map(year=>{
    const r=review.years.find(r=>r.year===year);
    if(!r?.candidate||r.issues.length) throw Error('Year requires manual review');
    const {regular,bonus,exempt,days}=r.candidate;
    return {year,regular:String(regular),bonus:String(bonus),exempt:String(exempt),days:String(days),capConfirmed:false};
  });
}
