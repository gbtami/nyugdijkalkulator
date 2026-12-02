// Phase 324: freeze the legacy mixed 1998 adapter before migrating it.
// Invented software observations only; no applicant records or award evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mixed1998Scenario} from '../dist/pdf/mixed-1998.js';
import {prepareSimplifiedPdf,estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';
import {preparationScopeValid} from '../dist/pdf/preparation-contracts.js';
import {composedMixedRegimePreparation} from '../dist/pdf/mixed-regime-composition.js';
import {composedMandatePreparation} from '../dist/pdf/mandate-composition.js';
import {composedOverlappingWagePreparation} from '../dist/pdf/overlapping-wage-composition.js';
import {privateMakFill} from '../scripts/pdf-mak-fill.mjs';
import {privateModeComparison} from '../scripts/pdf-mode-comparison.mjs';
import {coverageAudit} from '../scripts/pdf-coverage-audit.mjs';
import {accepted,concurrentCareer,days,get,mixed1998History,scope,year} from './pdf-estimate-fixtures.mjs';

const first=l=>l.earnings.at(-4),wage=l=>l.earnings.at(-3),mandate=l=>l.earnings.at(-2),last=l=>l.earnings.at(-1),insured=l=>l.insurance.at(-1);
const roles=[['first-gyes',first],['wage',wage],['mandate',mandate],['last-gyes',last]];
function reconcile(l) {
  const n=l.insurance.reduce((s,i)=>s+i.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{start:l.insurance.map(i=>i.start).sort()[0],years:Math.floor(n/365),days:n%365});
}
function geometry(l,dates) {
  const [a,b,c,d,e,f]=dates.map(d=>`1998-${d}`);
  Object.assign(first(l),{end:a});Object.assign(wage(l),{start:b,end:c});
  Object.assign(last(l),{start:d});Object.assign(mandate(l),{start:e,end:f});
}
export function mixed1998AuditCases() {
  const cases=[];
  const add=(label,mutate=()=>{},y=1998)=>{const l=mixed1998History();mutate(l);cases.push({label,l,y});};
  const geometries=[['04-30','05-01','09-30','10-01','07-01','07-05'],
    ['01-01','01-02','12-30','12-31','01-02','12-30'],
    ['06-14','06-15','06-15','06-16','06-15','06-15'],
    ['02-28','03-01','04-30','05-01','03-01','03-01']];
  for(const [g,dates] of geometries.entries())for(const s of ['zero','one','half','exact','above'])for(const m of ['zero','one','below','exact','above'])add(`geometry/${g}/${s}/${m}`,l=>{
    geometry(l,dates);const cap=4290*days(wage(l).start,wage(l).end);
    const salary={zero:0,one:1,half:Math.floor(cap/2),exact:cap,above:cap+1}[s];
    wage(l).regular=salary;const remainder=Math.max(1,cap-salary);
    mandate(l).contributionBase={zero:0,one:1,below:Math.max(1,remainder-1),exact:remainder,above:remainder+1}[m];
  });
  add('original');
  for(const base of [356369,356370,356371,500000,1e12,1e12+1])add(`mandate-cap/${base}`,l=>mandate(l).contributionBase=base);
  for(const [name,select] of roles) {
    const grossField=name==='wage'?'regular':'contributionBase';
    for(const v of [null,0,1,-1,1.5,1e12,1e12+1])add(`${name}/gross/${v}`,l=>select(l)[grossField]=v);
    for(const v of [null,0,1,999999,-1,1.5,1e12,1e12+1])add(`${name}/paid/${v}`,l=>select(l).paidPensionContribution=v);
    for(const field of ['bonus','profitShare','exemptRegular','exemptBonus','unpaidDays',name==='wage'?'contributionBase':'regular'])for(const v of [0,1,-1])add(`${name}/${field}/${v}`,l=>select(l)[field]=v);
    for(const flag of ['sicknessBenefit','accidentSicknessBenefit','childCareSicknessBenefit','passiveSicknessBenefit','unpaidLeave','ekhoEvidence','kataEvidence','agriculturalProducerEvidence','agriculturalCooperativeEvidence','cooperativeEvidence','casualEmploymentEvidence','paidSickLeaveEvidence'])add(`${name}/${flag}`,l=>select(l)[flag]=true);
    add(`${name}/cooperative-subtype`,l=>select(l).cooperativeSubtype='employment');
  }
  for(const [label,mutate] of [
    ['gap-first',l=>first(l).end='1998-04-29'],['gap-last',l=>last(l).start='1998-10-02'],
    ['overlap-first',l=>first(l).end='1998-05-01'],['overlap-last',l=>last(l).start='1998-09-30'],
    ['mandate-left-outside',l=>mandate(l).start='1998-04-30'],['mandate-right-outside',l=>mandate(l).end='1998-10-01'],
    ['mandate-full-wage',l=>Object.assign(mandate(l),{start:wage(l).start,end:wage(l).end})],
    ['mandate-one-day',l=>mandate(l).end=mandate(l).start],
    ['wage-at-start',l=>{Object.assign(wage(l),{start:'1998-01-01',end:'1998-04-30'});Object.assign(first(l),{start:'1998-05-01',end:'1998-09-30'});Object.assign(mandate(l),{start:'1998-02-01',end:'1998-02-05'});}],
    ['wage-at-end',l=>{Object.assign(wage(l),{start:'1998-10-01',end:'1998-12-31'});Object.assign(last(l),{start:'1998-05-01',end:'1998-09-30'});Object.assign(mandate(l),{start:'1998-10-01',end:'1998-10-05'});}],
    ['invalid-date',l=>mandate(l).start='1998-02-30'],['reversed-dates',l=>mandate(l).end='1998-06-30'],
    ['unknown-gyes',l=>delete first(l).benefitKind],['other-benefit',l=>last(l).benefitKind='gyed'],
    ['wage-benefit',l=>wage(l).benefitKind='gyes'],['mandate-benefit',l=>mandate(l).benefitKind='gyes'],
    ['mandate-other-work',l=>mandate(l).category='other-work'],['wage-jenyi',l=>wage(l).category='jenyi'],
    ['recognition-deficit',l=>{insured(l).recognisedDays--;reconcile(l);}],
    ['insurance-short',l=>{insured(l).start='1998-01-02';insured(l).recognisedDays--;reconcile(l);}],
    ['insurance-benefit',l=>insured(l).benefitKind='gyes'],['insurance-special',l=>insured(l).ekhoEvidence=true],
    ['insurance-cooperative-subtype',l=>insured(l).cooperativeSubtype='enterprise-like'],
    ['insurance-workdays',l=>insured(l).tenHourWorkdays=42],['insurance-workdays-zero',l=>insured(l).tenHourWorkdays=0],
    ['insurance-category',l=>insured(l).category='contractor'],
    ['duplicate-earnings',l=>l.earnings.push({...mandate(l)})],['extra-earnings',l=>l.earnings.push({...mandate(l),serial:99})],
    ['duplicate-insurance',l=>{l.insurance.push({...insured(l)});reconcile(l);}],
    ['extra-insurance',l=>{l.insurance.push({...insured(l),serial:99});}],
    ['structural-error',l=>l.issues.push({page:1,code:'invalid-row'})],['statement-mismatch',l=>l.serviceStatements[0].days--],
    ['other-year-unresolved',l=>l.earnings[0].regular=null],['reverse-source-order',l=>{l.earnings.reverse();l.insurance.reverse();}],
  ])add(label,mutate);
  for(const [name,select] of [...roles,['insurance',insured]])for(const [field,value] of [['page',0],['page',-1],['page',1.5],['serial',0],['serial',-1],['serial',1.5]])add(`reference/${name}/${field}/${value}`,l=>select(l)[field]=value);
  for(const y of [1997,1999,2000])add(`year/${y}`,l=>{
    for(const r of [first(l),wage(l),mandate(l),last(l),insured(l)]){r.start=r.start.replace('1998',String(y));r.end=r.end.replace('1998',String(y));}
    insured(l).recognisedDays=days(insured(l).start,insured(l).end);reconcile(l);
  },y);
  return cases;
}
function annualAmounts(result,y) {
  const a=year({years:result.annual},y);
  return {final:result.final,careerDays:result.days,annual:a??null};
}
export function observeMixed1998(c) {
  const {l,y}=c,r=get(l),entry=year(r,y),s=scope(r,y,'mixed-1998');
  const proposal=mixed1998Scenario(r,entry)??null,validScope=preparationScopeValid(r,s);
  const automatic=prepareSimplifiedPdf(r),legacy=prepareSimplifiedPdf(r,[y]);
  const alternatives=[composedMixedRegimePreparation,composedMandatePreparation,composedOverlappingWagePreparation].filter(p=>p(r,entry)).map(p=>p.name);
  const obs={proposal,validScope,automatic:year(automatic,y).status,legacy:year(legacy,y).status,career:legacy.status,alternatives};
  if(proposal&&legacy.status==='prepared') {
    const result=estimatePdfComparison(r,[y]);obs.calculation=result.status;
    if(result.status==='calculated') {
      const {simplified,detailed}=result.result;const plan=year(detailed,y);
      obs.simplified=annualAmounts(simplified,y);obs.detailed={status:detailed.status,decision:plan.status,row:plan.row??null};
      if(detailed.status==='conditional-calculated')Object.assign(obs.detailed,{...annualAmounts(detailed.calculation,y),deferred:detailed.deferredBenefitYears,gyes:detailed.historicalGyesReferences,upper:detailed.benefitUpperBound?.annual??null,subset:detailed.benefitUpperBound?.wholeYearSubsetStatus??null});
    }
  }
  return obs;
}

const cases=mixed1998AuditCases();
const frozen=JSON.parse(readFileSync(new URL('./fixtures/phase-324-mixed-1998-observations.json',import.meta.url),'utf8'));
const rejected=(c,obs)=>!!obs.proposal&&(!obs.validScope||c.label.endsWith('cooperative-subtype'));
for(const c of cases)test(`Phase 324 mixed 1998 observation ${c.label}`,()=>{
  const {l,y}=c,r=get(l),before=structuredClone(r),entry=year(r,y),s=scope(r,y,'mixed-1998');
  const old=frozen[c.label];assert.ok(old);
  assert.deepEqual(JSON.parse(JSON.stringify(observeMixed1998(c))),old);
  const proposal=mixed1998Scenario(r,entry);
  assert.deepEqual(proposal??null,old.proposal);
  const legacy=prepareSimplifiedPdf(r,[y]);
  assert.equal(year(prepareSimplifiedPdf(r,{confirmations:[],legacyYears:[y]}),y).status,old.legacy);
  if(old.validScope)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,s)),y).status,old.legacy);
  if(proposal) {
    const {row,trace:t}=proposal;
    assert.equal(row.regular+t.excludedByCeiling,t.salary+t.mandateBase);
    assert.equal(row.regular,Math.min(t.salary+t.mandateBase,t.combinedLimit));
    assert.equal(t.combinedLimit,row.days*t.dailyLimit);assert.equal(t.dailyLimit,4290);
    assert.equal(row.days+t.benefitDays,t.recognisedDays);assert.equal(t.recognisedDays,365);
    assert.ok(t.mandateDays>0&&t.mandateDays<=row.days);
    assert.equal(row.capAlreadyApplied,true);assert.equal(row.bonus,0);assert.equal(row.exempt,0);
    assert.equal(old.automatic,'unavailable');assert.equal(year(legacy,y).status,'mixed-1998-scenario');
    if(legacy.status==='prepared') {
      assert.equal(legacy.input.serviceDays,r.recognisedDays);assert.equal(legacy.input.amountServiceDays,r.recognisedDays);
      assert.equal(old.detailed.decision,t.excludedByCeiling?'simplified':'estimated');
      assert.equal(old.detailed.row?.assumedMandateBase,t.excludedByCeiling?undefined:t.mandateBase);
      assert.deepEqual(old.detailed.deferred,[1998]);
      if(t.excludedByCeiling){assert.deepEqual(old.detailed.gyes,[]);assert.equal(old.detailed.upper[0].grossUpper,null);}
    }
  }
  assert.deepEqual(r,before);
});
test('Phase 324 frozen observation labels and proposed migration classes',()=>{
  assert.equal(new Set(cases.map(c=>c.label)).size,cases.length);
  assert.deepEqual(cases.map(c=>c.label).sort(),Object.keys(frozen).sort());
  assert.equal(cases.filter(c=>frozen[c.label].proposal&&!rejected(c,frozen[c.label])).length,102);
  assert.equal(cases.filter(c=>frozen[c.label].proposal&&!frozen[c.label].validScope).length,30);
  assert.equal(cases.filter(c=>frozen[c.label].proposal&&c.label.endsWith('cooperative-subtype')).length,5);
  assert.equal(cases.filter(c=>rejected(c,frozen[c.label])).length,35);
  assert.equal(cases.filter(c=>!frozen[c.label].proposal).length,221);
  assert.equal(cases.filter(c=>frozen[c.label].proposal&&!rejected(c,frozen[c.label])&&frozen[c.label].career==='prepared').length,101);
});

test('Phase 324 frozen original, exact ceiling and one-forint clipping checkpoints',()=>{
  const checkpoints=[
    // mandate, eligible gross, clipping, simplified [reduced, tax, net, valorised, pension], detailed same, research included net
    [80000,380000,0,[336300,70611,265689,2902652,285105],[337500,71058,266442,2910879,285120],390268],
    [356370,656370,0,[580887,165313,415574,4540146,288045],[586233,167465,418768,4575040,288110],558892],
    [356371,656370,1,[580887,165313,415574,4540146,288045],[580887,165313,415574,4540146,288045],null],
    [500000,656370,143630,[580887,165313,415574,4540146,288045],[580887,165313,415574,4540146,288045],null],
  ];
  for(const [base,gross,clip,sExpected,dExpected,includedNet] of checkpoints) {
    const l=mixed1998History();mandate(l).contributionBase=base;const r=get(l),p=prepareSimplifiedPdf(r,[1998]);
    assert.equal(p.status,'prepared');assert.deepEqual([p.input.serviceDays,p.input.amountServiceDays],[7670,7670]);
    const {trace}=year(p,1998);assert.equal(trace.benefitBase,105000);assert.equal(trace.excludedByCeiling,clip);
    const e=estimatePdfComparison(r,[1998]);assert.equal(e.status,'calculated');const {simplified,detailed}=e.result;
    assert.equal(detailed.status,'conditional-calculated');assert.deepEqual(detailed.deferredBenefitYears,[1998]);
    for(const [i,result] of [simplified,detailed.calculation].entries()) {
      const a=year({years:result.annual},1998);
      assert.deepEqual([a.days,a.ceiling,a.eligibleGross,result.days],[153,656370,gross,7458]);
      assert.deepEqual([a.regularAfterContributions,a.tax,a.net,a.valorised,result.final],i?dExpected:sExpected);
    }
    assert.equal(detailed.historicalGyesReferences[0]?.included.net??null,includedNet);
    const upper=detailed.benefitUpperBound;assert.equal(upper.annual[0].grossUpper,clip?null:gross+105000);
    assert.equal(upper.wholeYearSubsetStatus,clip?'inconclusive':'cannot-improve');
    if(clip)assert.deepEqual(upper.unresolved.years,[1998]);
    else assert.equal(detailed.historicalGyesReferences[0].included.days,365);
    assert.equal(privateMakFill(r,[1998]).final,sExpected[4]);
    assert.equal(privateModeComparison(r,[1998]).makForm.status,'existing-private-helper-available');
  }
});

test('Phase 324 private comparison and explicit legacy confirmation boundary',()=>{
  const r=get(mixed1998History()),s=scope(r,1998,'mixed-1998'),a=accepted(r,s);
  assert.equal(s.sources.length,5);assert.equal(prepareSimplifiedPdf(r,a).status,'prepared');
  assert.equal(estimatePdfComparison(r,a).status,'calculated');
  for(const bad of [[],accepted(r,{...s,sources:s.sources.slice(1)}),accepted(get(mixed1998History()),s),{confirmations:[{...a.confirmations[0]}]}])assert.equal(prepareSimplifiedPdf(r,bad).status,'unavailable');
  // The legacy private helper requires an exact year list, not legacy scoped consent.
  assert.throws(()=>privateMakFill(r,a),/Unmatched confirmation/);
  assert.throws(()=>privateModeComparison(r,a),/Unmatched confirmation/);
  assert.equal(privateMakFill(r,[1998]).days,7458);
  const audit=coverageAudit(r);assert.equal(audit.automatic.status,'unavailable');assert.equal(audit.allExistingScenarios.status,'calculated');
});

test('Phase 324 mixed 1998 coexists with unrelated reconciled concurrent service',()=>{
  const l=mixed1998History(),overlap=concurrentCareer(2019);
  l.earnings.push(overlap.earnings.at(-1));l.insurance.push(overlap.insurance.at(-1));
  const r=get(l),isolated=get(mixed1998History()),p=prepareSimplifiedPdf(r,[1998]);
  assert.deepEqual(r.concurrentService,{uniqueDays:7670,overlapYears:[2019]});
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7670);assert.equal(p.input.amountServiceDays,7670);
  assert.deepEqual(year(p,1998),year(prepareSimplifiedPdf(isolated,[1998]),1998));
  assert.equal(estimatePdfComparison(r,[1998]).status,'calculated');
});
