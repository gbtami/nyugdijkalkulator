import {proportionalPeriodService,type ProportionalServiceTrace} from './proportional-service.js';

/** Research only, not PDF preparation. A confirmed complete pension contribution
 * base and fully recognised, contributory calendar interval are prerequisites.
 * Tny 39(2) applies after 2007; no inference from agricultural revenue, tax,
 * subsidies, contributions paid or insurance dates alone. Avoid 2020 transition
 * and later regime changes until separately audited. */
export function agriculturalProducerServiceReference(start:string,end:string,base:number,recognisedDays:number):ProportionalServiceTrace|undefined {
  if(start<'2008-01-01'||end>'2019-12-31')return;
  const trace=proportionalPeriodService(start,end,base);
  if(!trace||trace.insuredDays!==recognisedDays)return;
  return trace;
}
