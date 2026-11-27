import type {SourceRow} from './registry-layout.js';

/** Exact, mutually exclusive lexical hints, not a benefit eligibility ruling.
 * Accident sickness uses the uncapped pre-floor preparation window only. */
export function supportedSickness(row:SourceRow):boolean {
  if(row.category!=='unpaid'||row.unpaidLeave||row.benefitKind||row.ekhoEvidence||row.paidSickLeaveEvidence)return false;
  if(row.accidentSicknessBenefit)return !row.sicknessBenefit&&row.start>='2013-01-01'&&row.end<='2019-12-31';
  return row.sicknessBenefit===true;
}
