import {benefitUpperBounds,type BenefitUpperBoundYear} from '../benefit-upper-bound.js';
import type {calculatePension} from '../pension.js';
import type {historicalGyesReferences} from './historical-gyes-reference.js';
import type {BaselineYear} from './simplified-estimate.js';

/** Diagnostic on the existing conditional ordinary comparison only. No new
 * PDF classifications, no inferred amounts, no change to monthly results. */
export function benefitUpperBoundReference(years:readonly BaselineYear[],base:ReturnType<typeof calculatePension>,gyes:ReturnType<typeof historicalGyesReferences>=[]) {
  const inputs:BenefitUpperBoundYear[]=years.flatMap(entry=>{
    const {year}=entry;
    if(entry.status==='mixed-1998-scenario') {
      const t=entry.trace;
      return [{year,additionalDays:t.benefitDays,grossUpper:t.excludedByCeiling?null:t.salary+t.mandateBase+t.benefitBase}];
    }
    if(entry.status!=='benefit-baseline'&&entry.status!=='mixed-benefit-baseline')return [];
    const t=entry.trace;
    return [{year,additionalDays:t.days,grossUpper:t.reportedBaseIncomplete||!t.gross?null:t.gross+(t.wage?.regular??0)}];
  });
  if(!inputs.length)return null;
  let grossOnly:ReturnType<typeof benefitUpperBounds>;
  try {grossOnly=benefitUpperBounds(base,inputs);}
  catch(error) {if(!(error instanceof RangeError))throw error;return null;}
  // Reuse only the contribution stage of the existing narrow GYES reference.
  // Do not assume its provisional tax-credit treatment is correct. The wage
  // component must match the excluded calculation and all days/gross reconcile.
  const tightened=inputs.map(row=>{
    const ref=gyes.find(r=>r.year===row.year);
    const excluded=base.annual.find(a=>a.year===row.year);
    if(!ref||row.grossUpper===null||ref.included.eligibleGross!==row.grossUpper||
      ref.included.days!==row.additionalDays+(excluded?.days??0)||
      (ref.excluded?.days??0)!==(excluded?.days??0)||
      (ref.excluded?.net??0)!==(excluded?.net??0)||
      (ref.excluded?.valorised??0)!==(excluded?.valorised??0)||
      ref.included.afterContributions>=row.grossUpper)return row;
    return {...row,afterContributionsUpper:ref.included.afterContributions};
  });
  let contributionOnly:ReturnType<typeof benefitUpperBounds>|null=null;
  if(tightened.some(row=>row.afterContributionsUpper!==undefined)) {
    try {contributionOnly=benefitUpperBounds(base,tightened);}
    catch(error) {if(!(error instanceof RangeError))throw error;}
  }
  return {...grossOnly,contributionOnly};
}
