import {calculatePension, pensionAmount, type PensionInput} from './pension.js';
import {factorThousandths} from './valorisation-2026.js';
import {roundProduct} from './rounding.js';
import {yearDays} from './historical.js';
import {netIsolatedBenefit, netAssumedBenefit, type IsolatedBenefitInput} from './benefit-netting.js';

/** Whole-year net pension earnings AFTER statutory contributions and notional tax,
 * BEFORE valorisation. These are not take-home pay or PDF gross/base cells. */
export interface ReviewedNetYear { net: number; days: number }
export interface BenefitYear {
  year: number;
  /** Null means independently confirmed no eligible income or divisor days. */
  included: ReviewedNetYear;
  excluded: ReviewedNetYear | null;
}
export interface ReviewedBenefitGroup {
  /** Caller has independently verified legal classification, grouping, annual
   * netting, dates, caps, concurrent earnings and the complete alternatives. */
  alternativesConfirmed: true;
  years: readonly BenefitYear[];
}
type CommonInput = Omit<PensionInput,'pre1988'|'pre1988Exhausted'>;
const DAY=86400000;

function validNet(row: ReviewedNetYear, maxDays: number) {
  if(!Number.isSafeInteger(row.net)||row.net<0||row.net>1e12||!Number.isSafeInteger(row.days)||row.days<1||row.days>maxDays) throw new RangeError('Invalid reviewed annual net earnings');
}

/** Experimental comparison of exactly two complete alternatives for ONE reviewed
 * group under Tny 22(2). Does not determine permissible groups or classify PDFs.
 * Only sufficient common earnings coverage is supported in this prototype; no
 * supplementation or alternative-specific service time. No arbitrary subsets. */
export function compareFavourable(common: CommonInput, group: ReviewedBenefitGroup) {
  if(group.alternativesConfirmed!==true)throw new RangeError('Complete reviewed benefit alternatives required');
  return compareAlternatives(common,group.years);
}

/** One hypothetical isolated benefit alternative. The PDF preparation
 * layer checks the source evidence; this API does not claim independent review. */
export function compareAssumedBenefit(common:CommonInput,input:Parameters<typeof netAssumedBenefit>[0]) {
  const netting=netAssumedBenefit(input);
  return {...compareAlternatives(common,[{year:netting.year,included:{net:netting.net,days:netting.days},excluded:null}]),netting};
}

function compareAlternatives(common:CommonInput,alternatives:readonly BenefitYear[]) {
  if(!alternatives.length||alternatives.length>39)throw new RangeError('Complete benefit alternatives required');
  if('pre1988' in common||'pre1988Exhausted' in common) throw new RangeError('Supplementation not supported in favourable comparison');
  const commonYears=new Set(common.earnings.map(r=>r.year));
  const years=new Set<number>();
  for(const row of alternatives) {
    const maxDays=Math.min(yearDays(row.year), (Date.parse(common.start)-Date.UTC(row.year,0,1))/DAY);
    if(years.has(row.year)||commonYears.has(row.year)||!Number.isFinite(maxDays)) throw new RangeError('Duplicate or overlapping annual alternatives');
    years.add(row.year);
    validNet(row.included,maxDays);
    if(row.excluded!==null) validNet(row.excluded,maxDays);
  }
  // The existing engine performs all ordinary validation and historical netting.
  // With no supplementation input it fails closed on insufficient common coverage.
  const base=calculatePension(common);
  if(base.actualDays<base.requiredDays||base.pre1988.length||base.days!==base.actualDays) throw new RangeError('Supplementation not supported in favourable comparison');
  function alternative(key:'included'|'excluded') {
    const annual=alternatives.flatMap(row=>{
      const value=row[key]; if(value===null)return [];
      const factor=factorThousandths(row.year);
      return [{year:row.year,...value,factorThousandths:factor,valorised:roundProduct(value.net,factor,1000)}];
    }).sort((a,b)=>a.year-b.year);
    const total=annual.reduce((sum,r)=>sum+r.valorised,base.total),days=annual.reduce((sum,r)=>sum+r.days,base.days);
    // Same recognised service duration in both branches. Pension minima, delay,
    // degression and final rounding are evaluated independently.
    return {annual,total,days,...pensionAmount(total,days,common.amountServiceDays,common.pensionType,common.delayDays,common.serviceDays)};
  }
  const included=alternative('included'),excluded=alternative('excluded');
  const preferred=included.final>excluded.final?'included':included.final<excluded.final?'excluded':'tie';
  return {included,excluded,preferred,difference:Math.abs(included.final-excluded.final),commonAnnual:base.annual,requiredDays:base.requiredDays};
}

/** Convert an independently reviewed isolated benefit year into a complete
 * annual alternative. Legal grouping is still confirmed by the caller. */
export function isolatedBenefitYear(input:IsolatedBenefitInput):BenefitYear {
  const {year,net,days}=netIsolatedBenefit(input);
  return {year,included:{net,days},excluded:null};
}

/** Compatibility adapter for the existing GYES demonstration. */
export function isolatedGyesYear(input:Omit<IsolatedBenefitInput,'kind'>):BenefitYear {
  return isolatedBenefitYear({...input,kind:'gyes'});
}

/** Invented demonstration only; never uses a PDF or manual form values. */
export function favourableDemo() {
  const common:CommonInput={start:'2026-12-01',historyConfirmed:true,serviceDays:20*365,amountServiceDays:20*365,pensionType:'full',delayDays:0,
    earnings:Array.from({length:11},(_,i)=>({year:2013+i,days:yearDays(2013+i),regular:3600000,bonus:0,exempt:0}))};
  return compareFavourable(common,{alternativesConfirmed:true,years:[isolatedGyesYear({year:2024,gross:342000,days:366,isolatedConfirmed:true})]});
}
