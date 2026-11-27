// Optional local developer experiment. Never prints input names, paths, raw text or values.
import { readFile, stat } from 'node:fs/promises';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { ordinaryBaseDraft, jenyiSalaryDraft } from '../dist/pdf/ordinary-draft.js';
import { divisorDraft } from '../dist/pdf/divisor-draft.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';

let loadingTask;
let timeout;
try {
  const detailed=process.argv.length===4&&process.argv[2]==='--blocked-years';
  if (process.argv.length !== 3&&!detailed) throw Error('usage');
  const path=process.argv[detailed?3:2];
  const info=await stat(path);
  if(!info.isFile() || info.size>20*1024*1024) throw Error('size');
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data=new Uint8Array(await readFile(path));
  loadingTask=pdfjs.getDocument({data,verbosity:0,disableFontFace:true,useSystemFonts:false,isEvalSupported:false,useWorkerFetch:false,enableXfa:false,stopAtErrors:true});
  // Reject password-protected files instead of prompting or logging secrets.
  loadingTask.onPassword=()=>{void loadingTask.destroy();};
  timeout=setTimeout(()=>{void loadingTask.destroy();},30_000);
  const pdf=await loadingTask.promise;
  if(pdf.numPages>100) throw Error('pages');
  const pages=[];
  for(let i=1;i<=pdf.numPages;i++) {
    const page=await pdf.getPage(i);
    const content=await page.getTextContent();
    if(content.items.length>20_000) throw Error('items');
    pages.push(await positionRegistryPage(page,i,pdfjs,content.items));
    page.cleanup();
  }
  const result=extractRegistryLayout(pages);
  const review=reviewRegistry(result,'2026-12-01');
  const reviewIssueCounts={};
  for(const year of review.years) for(const issue of year.issues) reviewIssueCounts[issue]=(reviewIssueCounts[issue]??0)+1;
  // Only structural aggregates. No years, dates, service lengths or financial values.
  const annualReview={serviceStatementFound:review.coverage!==null,serviceIssues:review.serviceIssues,candidateYears:review.years.filter(y=>y.candidate).length,divisorDraftYears:review.years.filter(y=>divisorDraft(review,y.year)).length,ordinaryBaseDraftYears:review.years.filter(y=>ordinaryBaseDraft(review,y.year)).length,jenyiSalaryDraftYears:review.years.filter(y=>jenyiSalaryDraft(review,y.year)).length,partialCandidateYears:review.years.filter(y=>y.partialCandidate).length,reviewYears:review.years.filter(y=>!y.candidate).length,issueCounts:reviewIssueCounts};
  console.log(JSON.stringify({annualReview,...(detailed?{blockedYears:blockedYearProbe(review)}:{}),pdfjsVersion:pdfjs.version,pages:pdf.numPages,insuranceRows:result.insurance.length,earningsRows:result.earnings.length,borderedRows:result.borderedRows,columnRuledRows:result.columnRuledRows,continuedRows:result.continuedRows,headerlessPages:result.headerlessPages,issues:result.issues,requiresReview:true},null,2));
  if(result.issues.length) process.exitCode=1;
} catch (e) {
  if(e?.code==='ERR_MODULE_NOT_FOUND') console.error('PDF.js is not installed; see docs/PDF-IMPORT.md.');
  else console.error('PDF probe could not complete. No records were printed. Check document type, limits and PDF.js compatibility.');
  process.exitCode=1;
} finally {
  clearTimeout(timeout);
  if(loadingTask) {try {await loadingTask.destroy();} catch {process.exitCode=1;}}
}
