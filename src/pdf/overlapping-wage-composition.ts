import {dailyCeiling} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {EarningsRow,InsuranceRow,SourceRow} from './registry-layout.js';
import {calendarCoverage,emptyOrZero,inclusiveSpan,positiveMoney,withinCalendarYear} from './preparation-evidence.js';
import {ordinaryGrossAccounting,ordinaryDailyCeiling} from './ordinary-money.js';
import {combinedOrdinaryMinimum,prepareOrdinaryRelationship} from './ordinary-absence.js';
import {accountMonetaryCells,annualSourceRefs,preparationScopeValid,type AssumptionScope,type AccountedMonetaryCell} from './preparation-contracts.js';
import {sourceRecordsForYear} from './source-records.js';
import type {OverlappingWageTrace} from './overlapping-wage-scenario.js';

const special=(r:SourceRow)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||r.unpaidLeave||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence;
export const distinctWageRule='distinct-overlapping-wage-payments';

/** A unique exact anchor for each disjoint, fully recognised relationship
 * establishes day evidence. Extra reports may span adjacent anchors but never
 * create days. The caller must confirm the distinct-payment hypothesis and
 * check the combined annual ceiling, including any other income families. */
export function distinctOverlappingWages(year:number,insurance:readonly InsuranceRow[],wages:readonly EarningsRow[]) {
  if(year<1997||year>2026||!insurance.length||wages.length<=insurance.length||
    [...insurance,...wages].some(r=>r.category!=='employee'||special(r)||!withinCalendarYear(r,year))||
    insurance.some(i=>i.recognisedDays!==inclusiveSpan(i)||!emptyOrZero(i.tenHourWorkdays??null)))return;
  const coverage=calendarCoverage(year,insurance,wages);
  if(!coverage||coverage.overlappingInsuranceDays||coverage.uncoveredInsuranceDays||coverage.uncoveredEarningsDays||!coverage.overlappingEarningsDays)return;
  const dailyLimit=dailyCeiling(year),keys=new Set<string>();
  for(const w of wages) {
    const key=[w.start,w.end,w.regular].join('/');
    if(keys.has(key)||!positiveMoney(w.regular)||!positiveMoney(w.paidPensionContribution)||
      ![w.bonus,w.profitShare,w.exemptRegular,w.exemptBonus,w.contributionBase,w.unpaidDays].every(emptyOrZero)||
      (dailyLimit!==null&&w.regular>dailyLimit*inclusiveSpan(w)))return;
    keys.add(key);
  }
  const anchors:EarningsRow[]=[],ordered=[...insurance].sort((a,b)=>a.start.localeCompare(b.start));
  for(const i of ordered) {
    const matched=wages.filter(w=>w.start===i.start&&w.end===i.end);
    if(matched.length!==1)return;
    const w=matched[0]!,component=prepareOrdinaryRelationship(year,i,w,[],true);
    // Compare MONEY, not rounded proportional days. Extra payments cannot
    // establish the anchor's service minimum or its monthly contribution floor.
    if(component.status!=='prepared'||component.proportionalService||component.trace.paidPeriodMinimum===undefined||w.regular!<component.trace.paidPeriodMinimum)return;
    anchors.push(w);
  }
  if(!combinedOrdinaryMinimum(year,ordered,anchors.reduce((n,w)=>n+w.regular!,0)))return;
  const extras=wages.filter(w=>!anchors.includes(w)),decisions:AccountedMonetaryCell[]=[];
  for(const w of extras) {
    const ledger=ordinaryGrossAccounting(year,w,[]);
    if(!ledger)return;
    decisions.push(...ledger.cells);
  }
  const scope:AssumptionScope={year,rule:distinctWageRule,sources:[...insurance.map(({page,serial})=>({table:'insurance' as const,page,serial})),...wages.map(({page,serial})=>({table:'earnings' as const,page,serial}))]};
  return {anchors,extras,decisions,extraRegular:extras.reduce((n,w)=>n+w.regular!,0),overlapDays:coverage.overlappingEarningsDays,scope};
}

export function composedOverlappingWagePreparation(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:OverlappingWageTrace;scopes:AssumptionScope[]}|undefined {
  const {year,issues}=entry;
  if(!review.start.startsWith('2026-')||!review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    !issues.includes('overlapping-earnings')||issues.some(i=>!['overlapping-earnings','partial-document-year','missing-earnings','insurance-coverage'].includes(i)))return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(insurance.length!==entry.insuranceSources.length||earnings.length!==entry.sources.length||[...insurance,...earnings].some(r=>r.start<review.coverage!.start||r.end>review.coverage!.end||r.end>=review.start))return;
  const group=distinctOverlappingWages(year,insurance,earnings);
  if(!group)return;
  const decisions=[...group.decisions],floorSources:AssumptionScope['sources'][number][]=[];
  let days=0;
  for(const i of insurance) {
    const w=group.anchors.find(w=>w.start===i.start&&w.end===i.end)!;
    const component=prepareOrdinaryRelationship(year,i,w,[],true);
    if(component.status!=='prepared')return;
    days+=component.row.days;decisions.push(...component.trace.monetaryCells);
    if(component.trace.modernFloor?.mode==='assumed-no-monthly-uplift')floorSources.push({table:'insurance',page:i.page,serial:i.serial},{table:'earnings',page:w.page,serial:w.serial});
  }
  const ledger=accountMonetaryCells(earnings,decisions);
  if(ledger.status!=='complete'||!positiveMoney(ledger.totals.regular))return;
  const regular=ledger.totals.regular,cap=year<=2012?ordinaryDailyCeiling(year,days,0,regular):undefined;
  if(year<=2012&&!cap?.withinCeiling)return;
  const scopes=[group.scope];
  if(cap)scopes.push({year,rule:'distinct-wage-historical-ceiling',sources:annualSourceRefs(review,year)});
  if(floorSources.length)scopes.push({year,rule:'distinct-wage-ordinary-floor',sources:floorSources});
  if(scopes.some(s=>!preparationScopeValid(review,s)))return;
  return {row:{year,regular,bonus:0,exempt:0,days},trace:{regular,records:earnings.length,days,overlapDays:group.overlapDays,dailyLimit:cap?.dailyLimit??null,annualLimit:cap?.ceiling??null,monetaryCells:ledger.cells,assumedOrdinaryFloor:floorSources.length>0},scopes};
}
