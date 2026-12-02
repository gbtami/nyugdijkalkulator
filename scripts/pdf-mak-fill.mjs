import {composedMixed1998Preparation} from '../dist/pdf/mixed-1998.js';
import {composedSequential1996Preparation} from '../dist/pdf/sequential-1996.js';
import {missingPreparationAssumptions} from '../dist/pdf/preparation-contracts.js';
// Local developer-only private export. Never contacts MÁK, saves observations,
// or includes identifiers, source rows, PDF paths or original text.
import { prepareSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { calculatePension } from '../dist/pension.js';
import { fillOfficialForm } from './official-form.mjs';

export function privateMakFill(review, acceptance=[]) {
  const p=prepareSimplifiedPdf(review,acceptance);
  if(p.status!=='prepared')throw Error('Preparation unavailable');
  if(p.years.some(y=>y.monthlyContributionFloor))throw Error('Monthly contribution floor scenario not independently verified for official form');
  if(p.input.earnings.some(r=>r.assumedEkhoBase!==undefined))throw Error('EKHO scenario not representable on official form');
  if(p.years.some(y=>y.status==='mixed-regime-scenario'))throw Error('Mixed regime scenario not independently verified for official form');
  if(p.years.some(y=>y.status==='cooperative-scenario'))throw Error('Cooperative scenario not independently verified for official form');
  if(p.years.some(y=>y.status==='composed-mandate-scenario'))throw Error('Concurrent mandate scenario not independently verified for official form');
  if(p.years.some(y=>y.status==='concurrent-efo-scenario'))throw Error('EFO scenario not independently verified for official form');
  if(p.years.some(y=>y.status==='overlapping-wage-scenario'))throw Error('Overlapping wage scenario not independently verified for official form');
  if(p.years.some(y=>y.status==='partial-insurance-baseline'&&(y.trace.historicalCeiling!==undefined||y.trace.transitionCeiling)))throw Error('Historical unpaid leave scenario not independently verified for official form');
  if(p.years.some(y=>y.status==='jenyi-baseline'&&y.trace.assumedSicknessDays!==undefined))throw Error('Conditional 1993 JENYI sickness scenario not independently verified for official form');
  const accepted=p.years.filter(y=>y.status==='missing-earnings-scenario').map(y=>y.year);
  const scopedYears=p.years.filter(y=>['sequential-1996-scenario','mixed-1998-scenario'].includes(y.status));
  const scoped=!Array.isArray(acceptance),legacyYears=scoped?(acceptance.legacyYears??[]):acceptance;
  if(new Set(legacyYears).size!==legacyYears.length||accepted.length!==legacyYears.length||legacyYears.some(y=>!accepted.includes(y)))throw Error('Unmatched confirmation');
  const scopes=scopedYears.flatMap(y=>(y.status==='sequential-1996-scenario'?composedSequential1996Preparation:composedMixed1998Preparation)(review,review.years.find(e=>e.year===y.year)).scopes);
  if(scoped?(acceptance.confirmations.length!==scopes.length||missingPreparationAssumptions(review,scopes,acceptance).length):scopes.length)throw Error('Unmatched confirmation');
  const result=calculatePension(p.input);
  const endDate=new Date(Date.parse(p.input.start)-86400000).toISOString().slice(0,10);
  const officialMinimum=Math.ceil((Date.parse(p.input.start)-Date.UTC(1988,0,1))/86400000/2);
  if(result.days!==result.actualDays||result.days<officialMinimum||result.serviceYears<15||p.input.delayDays!==0)throw Error('Not representable on official form');
  // MÁK has separate Jan–Feb and Mar–Dec rows. Do not invent a split.
  if(p.input.earnings.some(r=>r.year===1992||r.year>1990&&r.exempt!==0))throw Error('Annual input not representable on official form');
  const rows=p.input.earnings.map(({year,regular,bonus,exempt,days})=>({period:`${year}-01-01`,regular,bonus,exempt,days}));
  const years=Math.min(50,result.serviceYears);
  return {snippet:`(${fillOfficialForm.toString()})(${JSON.stringify(rows)}, ${JSON.stringify(endDate)}, ${years}, true)`,endDate,years,days:result.days,final:result.final};
}
