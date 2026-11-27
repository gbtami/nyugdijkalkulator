import type {SourceRow} from './registry-layout.js';

/** Exact, mutually exclusive lexical hints, not a benefit eligibility ruling.
 * Accident and child-care sickness use the uncapped pre-floor preparation window only. */
export function supportedSickness(row:SourceRow):boolean {
  if(row.category!=='unpaid'||row.unpaidLeave||row.benefitKind||row.ekhoEvidence||row.paidSickLeaveEvidence||row.passiveSicknessBenefit)return false;
  const hints=[row.sicknessBenefit,row.accidentSicknessBenefit,row.childCareSicknessBenefit];
  if(hints.filter(Boolean).length!==1)return false;
  return row.sicknessBenefit===true||(row.start>='2013-01-01'&&row.end<='2019-12-31');
}
