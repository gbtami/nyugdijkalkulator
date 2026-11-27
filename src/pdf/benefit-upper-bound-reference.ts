import {benefitUpperBounds,type BenefitUpperBoundYear} from '../benefit-upper-bound.js';
import type {calculatePension} from '../pension.js';
import type {BaselineYear} from './simplified-estimate.js';

/** Diagnostic on the existing conditional ordinary comparison only. No new
 * PDF classifications, no inferred amounts, no change to monthly results. */
export function benefitUpperBoundReference(years:readonly BaselineYear[],base:ReturnType<typeof calculatePension>) {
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
  try {return benefitUpperBounds(base,inputs);}
  catch(error) {if(!(error instanceof RangeError))throw error;return null;}
}
