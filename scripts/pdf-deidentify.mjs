// Private subprocess for anonymize-pdf.py. Never run directly on a real PDF:
// the plan contains financial data. Python captures stdout in memory.
import {readFile,stat} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {extractRegistryLayout} from '../dist/pdf/registry-layout.js';
import {positionRegistryPage} from '../dist/pdf/text-layer.js';
import {reviewRegistry} from '../dist/pdf/annual-review.js';
import {estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';
import {prepareSimplifiedPdf} from '../dist/pdf/simplified-estimate.js';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const rawDebug=process.argv.at(-1)==='--debug-raw';
const debug=rawDebug||process.argv.at(-1)==='--debug';
let debugCell;
function rejectCell(code,table,column,run,reason) {
  // Diagnostic metadata only: no text, dates, amounts, row serials or paths.
  if(debug)debugCell={page:table.page,table:table.kind,column,x:Math.round(run.x),y:Math.round(run.y),reason};
  if(rawDebug)console.error('Private PDF debug token '+JSON.stringify(run.text));
  throw Error(code);
}

async function read(path,plan=false) {
  const info=await stat(path);
  if(!info.isFile()||info.size>20*1024*1024)throw Error('limits');
  const task=pdfjs.getDocument({data:new Uint8Array(await readFile(path)),verbosity:0,disableFontFace:true,useSystemFonts:false,isEvalSupported:false,useWorkerFetch:false,enableXfa:false,stopAtErrors:true});
  task.onPassword=()=>{void task.destroy();};
  try {
    const pdf=await task.promise;
    if(pdf.numPages>100)throw Error('limits');
    const pages=[], sizes=new Map(), tables=[];
    for(let i=1;i<=pdf.numPages;i++) {
      const p=await pdf.getPage(i),v=p.getViewport({scale:1});
      if(p.rotate!==0||![v.width,v.height].every(n=>Number.isFinite(n)&&n>=100&&n<=2000))throw Error('rotation or page dimensions');
      sizes.set(i,{width:v.width,height:v.height});
      const content=await p.getTextContent();
      if(content.items.length>20_000)throw Error('limits');
      pages.push(await positionRegistryPage(p,i,pdfjs,content.items));
      p.cleanup();
    }
    const layout=extractRegistryLayout(pages,plan?t=>tables.push(t):undefined);
    if(layout.issues.length||!layout.serviceStatements?.length)throw Error('unsupported layout');
    if(!plan)return {layout};
    const result=new Map();
    const employerWords=new Set(),roleWords=new Set(),identityWords=new Set(),identityNumbers=new Set();
    const lexical=text=>text.normalize('NFC').toLocaleLowerCase('hu-HU').match(/\p{L}{4,}/gu)??[];
    // Known header identifiers are checked independently of geometric omission.
    // These patterns are intentionally not a promise to detect every identity.
    for(const page of pages) {
      const text=page.runs.map(r=>r.text).join(' ').normalize('NFC');
      for(const m of text.matchAll(/(?:^|\s)Név\s*:\s*([^:]{1,160}?)(?=\s+(?:TAJ|Ügyszám)\s*:)/giu))
        for(const word of lexical(m[1]))identityWords.add(word);
      for(const m of text.matchAll(/(?:^|\s)TAJ\s*:\s*(\d{3}[ -]?\d{3}[ -]?\d{3})(?!\d)/giu))
        identityNumbers.add(m[1].replace(/\D/g,''));
      for(const m of text.matchAll(/(?:^|\s)Ügyszám\s*:\s*([\p{L}\d/.-]+)/giu)) {
        for(const word of lexical(m[1]))identityWords.add(word);
        if(/^\d{5,}$/u.test(m[1]))identityNumbers.add(m[1]);
      }
    }
    for(const t of tables) {
      const p=result.get(t.page)??{page:t.page,...sizes.get(t.page),runs:[],horizontal:[],vertical:[]};
      const employer=t.kind==='insurance'?3:4,role=employer+1;
      const roleRuns=new Map();
      p.runs.push(...t.labels);
      for(const {run,column,edges,source,mergedInsuranceDate} of t.body) {
        if(column===employer) {for(const word of lexical(run.text))employerWords.add(word);continue;}
        // Never transfer text from outside its selected cell, especially a
        // token straddling an employer boundary. Do not copy free-form prose.
        const tolerance=column===role?0:2*t.width/842;
        // The parser has already established ownership of this exact date pair
        // in a closed insurance row. Its proportional token coordinates can
        // be inaccurate; require independent physical glyph mapping in Python.
        if(!mergedInsuranceDate&&(run.x<edges[column]-tolerance||run.x+run.width>edges[column+1]+tolerance))rejectCell('cell boundary',t,column,run,'boundary');
        if(column===role) {
          for(const word of lexical(run.text))roleWords.add(word);
          if(source.x<edges[role]||source.x+source.width>edges[role+1])rejectCell('role source crosses cell',t,column,run,'source-boundary');
          if(!/^[\p{L}\p{M}(),.:;/'’–—-]+$/u.test(run.text))rejectCell('unexpected role text',t,column,run,'role-format');
          const entry=roleRuns.get(source)??{tokens:[],cell:[edges[role],edges[role+1]]};
          entry.tokens.push(run.text);
          roleRuns.set(source,entry);
        } else {
          if(!/^\d+(?:\.\d+)*\.?$/u.test(run.text))
            rejectCell('unexpected numeric text',t,column,run,'numeric-format');
          if(identityNumbers.has(run.text.replace(/\D/g,'')))
            rejectCell('unexpected numeric text',t,column,run,'identifier-match');
          p.runs.push(mergedInsuranceDate?{...run,dateCell:[edges[column],edges[column+1]]}:run);
        }
      }
      for(const [source,{tokens,cell}] of roleRuns) {
        // Map a complete role-only item at its original origin. PDF.js does
        // not give reliable individual word offsets in a proportional font.
        if(!isDeepStrictEqual(source.text.normalize('NFC').match(/\S+/gu),tokens)) {
          rejectCell('role source crosses cell',t,role,source,'source-boundary');
        }
        p.runs.push({...source,roleCell:cell});
      }
      p.horizontal.push(...t.horizontalRules);p.vertical.push(...t.verticalRules);
      result.set(t.page,p);
    }
    // Shared words can be legitimate, but an employer name spilling into a
    // role cell must not be approved automatically. Conservative refusal.
    if([...roleWords].some(word=>employerWords.has(word)||identityWords.has(word)))throw Error('employer text overlaps role');
    return {layout,pages:[...result.values()]};
  } finally {await task.destroy();}
}
// Renumbering after administrative pages are removed is expected. All row
// fields, service statements and structural counters must otherwise match.
function normalized(layout) {
  const pages=[...new Set([...layout.insurance,...layout.earnings].map(r=>r.page))].sort((a,b)=>a-b);
  const rows=rs=>rs.map(r=>({...r,page:pages.indexOf(r.page)+1}));
  return {...layout,insurance:rows(layout.insurance),earnings:rows(layout.earnings)};
}
try {
  const [mode,source,target]=process.argv.slice(2,debug?-1:undefined);
  if(mode==='plan'&&!target&&!process.stdout.isTTY) {
    const {layout,pages}=await read(source,true);
    console.log(JSON.stringify({statements:layout.serviceStatements,pages}));
  } else if(mode==='verify'&&target) {
    const a=normalized((await read(source)).layout),b=normalized((await read(target)).layout);
    if(!isDeepStrictEqual(a,b))throw Error('records differ');
    const x=reviewRegistry(a,'2026-12-01'),y=reviewRegistry(b,'2026-12-01');
    if(!isDeepStrictEqual(x,y))throw Error('review differs');
    const years=x.years.map(r=>r.year);
    for(const confirmed of [[],years]) {
      if(!isDeepStrictEqual(prepareSimplifiedPdf(x,confirmed),prepareSimplifiedPdf(y,confirmed))||
        !isDeepStrictEqual(estimatePdfComparison(x,confirmed),estimatePdfComparison(y,confirmed)))throw Error('estimate differs');
    }
    console.log('OK');
  } else throw Error('arguments');
} catch(e) {
  const known=new Set(['limits','rotation or page dimensions','unsupported layout','reconstruction requires ruled columns','reconstruction table bounds','cell boundary','role source crosses cell','unexpected role text','unexpected numeric text','employer text overlaps role','records differ','review differs','estimate differs','arguments']);
  const code=known.has(e?.message)?e.message:'PDF or dependency error';
  console.error(`Private PDF redaction check failed (${code}). No records printed.`);
  if(debug) {
    if(debugCell)console.error('Private PDF debug cell '+JSON.stringify(debugCell));
    if(rawDebug)console.error(e?.stack??e);
    // Safe debug frames are also available in raw mode.
    for(const line of String(e?.stack??'').split('\n').slice(1)) {
      const frame=line.match(/^\s*at (?:[^()]+ \()?file:\/\/[^\n]*\/scripts\/pdf-deidentify\.mjs:(\d+):(\d+)\)?$/u);
      if(frame)console.error(`Private PDF debug frame ${frame[1]}:${frame[2]}`);
    }
  }
  process.exitCode=1;
}
