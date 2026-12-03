// Local developer-only consumer policy. Discovery is shared with the engine,
// but neither discovery nor a calculated result establishes export eligibility.
import {annualProposalInventory} from '../dist/pdf/preparation-proposals.js';
import {missingPreparationAssumptions} from '../dist/pdf/preparation-contracts.js';

// Identify the selected preparation, not every discoverable alternative.
// A composed component may carry a monthly-floor trace of its own; its
// status takes precedence over that auxiliary marker for scope matching.
export function selectedProposalKind(y) {
  switch(y.status) {
    case 'mixed-regime-scenario':return 'mixed';
    case 'ekho-scenario':return 'ekho';
    case 'cooperative-scenario':return 'cooperative';
    case 'missing-earnings-scenario':return 'missing';
    case 'sequential-1996-scenario':return 'sequential';
    case 'historical-unemployment-scenario':return 'historicalUnemployment';
    case 'mixed-1998-scenario':return 'mixed1998';
    case 'composed-mandate-scenario':return 'mandate';
    case 'taxable-unemployment-efo-scenario':return 'taxableUnemploymentEfo';
    case 'concurrent-efo-scenario':return 'efo';
    case 'overlapping-wage-scenario':return 'wage';
    case 'jenyi-baseline':if(y.trace.assumedSicknessDays!==undefined)return 'jenyi';break;
    case 'partial-insurance-baseline':
      if(y.trace.historicalCeiling!==undefined||y.trace.transitionCeiling!==undefined||y.trace.modernFloor)return 'absence';
      break;
  }
  if(y.monthlyContributionFloor)return 'monthly';
}

// Keep both eligibility policies explicit and fail closed for an unknown
// consumer or a selected family not admitted by that consumer.
const allowed={
  comparison:new Set(['mixed','ekho','cooperative','missing','sequential','mixed1998','jenyi']),
  mak:new Set(['missing','sequential','mixed1998']),
};

/** Validate exact issued confirmations for the actually selected components.
 * Call only after successful preparation and any earlier consumer-specific
 * rejection guards. This neither issues consent nor checks representability. */
export function requirePrivateProposalConfirmations(review,years,acceptance,consumer) {
  const policy=allowed[consumer];
  const selected=years.flatMap(y=>{
    const kind=selectedProposalKind(y);
    return kind?[{year:y.year,kind}]:[];
  });
  if(!policy||selected.some(p=>!policy.has(p.kind)))throw Error('Unmatched confirmation');
  const scopes=[];
  for(const {year,kind} of selected) {
    const entry=review.years.find(e=>e.year===year);
    const proposal=entry&&annualProposalInventory(review,entry).get(kind);
    if(!proposal)throw Error('Unmatched confirmation');
    scopes.push(...proposal.scopes);
  }
  if(!Array.isArray(acceptance.confirmations)||Object.keys(acceptance).some(k=>k!=='confirmations')||
    acceptance.confirmations.length!==scopes.length||missingPreparationAssumptions(review,scopes,acceptance).length)throw Error('Unmatched confirmation');
  return selected;
}
