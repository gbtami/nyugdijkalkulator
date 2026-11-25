// Experimental geometry adapter. Not a legal earnings classifier or an importer into the form.
export interface TextRun { text: string; x: number; y: number; width: number }
export interface TextPage { page: number; width: number; runs: TextRun[] }
export type CategoryHint = 'employee' | 'unpaid' | 'conditional-benefit' | 'other' | 'ambiguous';
export interface SourceRow { page: number; serial: number; start: string; end: string; category?: CategoryHint }
export interface InsuranceRow extends SourceRow { recognisedDays: number }
export interface EarningsRow extends SourceRow {
  unpaidDays: number | null; regular: number | null; bonus: number | null;
  profitShare: number | null; exemptRegular: number | null; exemptBonus: number | null;
  contributionBase: number | null; paidPensionContribution: number | null;
}
export interface ServiceStatement { start: string; end: string; years: number; days: number }
export interface LayoutResult {
  insurance: InsuranceRow[]; earnings: EarningsRow[]; issues: { page: number; code: string }[];
  // A single known layout is never evidence of legal completeness.
  requiresReview: true;
  serviceStatements?: ServiceStatement[];
}
type Token = TextRun & { center: number };
type Header = { kind: 'insurance' | 'earnings'; top: number; bottom: number; columns: number[] };
const datePattern = /^\d{4}\.\d{2}\.\d{2}\.?$/;
function tokens(runs: TextRun[]): Token[] {
  return runs.flatMap(r => Array.from(r.text.normalize('NFC').matchAll(/\S+/gu), m => {
    const x = r.x + r.width * m.index / Math.max(1, r.text.length);
    const width = r.width * m[0].length / Math.max(1, r.text.length);
    return { text: m[0], x, y: r.y, width, center: x + width / 2 };
  }));
}
function headerAt(words: Token[], serial: Token, unit: number): Header | undefined {
  const nearby = words.filter(w => Math.abs(w.y - serial.y) <= 43 * unit);
  const one = (text: string) => { const found = nearby.filter(w => w.text === text); return found.length === 1 ? found[0] : undefined; };
  const start = one('kezdete'), end = one('vége');
  if (!start || !end || !(serial.center < start.center && start.center < end.center)) return;
  const bottom = Math.max(start.y, end.y);
  const band = nearby.filter(w => Math.abs(w.y - bottom) <= 2 * unit).sort((a,b) => a.center - b.center);
  const income = band.filter(w => ['jövedelem','jutalom','részesedés'].includes(w.text));
  const base = one('Járulékalapot'), paid = one('Befizetett'), unpaid = one('Napok');
  const employers = nearby.filter(w => w.text === 'Foglalkoztató');
  if (income.map(w => w.text).join(' ') === 'jövedelem jutalom részesedés jövedelem jutalom' && base && paid && unpaid && employers.length === 1) {
    const employer = employers[0]!;
    const role = nearby.filter(w => w.text === 'Jogviszony' && w.center > employer.center && w.center < income[0]!.center);
    if (role.length !== 1) return;
    const columns = [serial,start,end,unpaid,employer,role[0]!,...income,base,paid].map(w=>w.center);
    if (columns.some((c,i)=> i>0 && c<=columns[i-1]!)) return;
    return {kind:'earnings',top:serial.y-43*unit,bottom,columns};
  }
  const recognised = one('Figyelembe');
  if (recognised && employers.length === 1 && !base) {
    const employer = employers[0]!;
    const role = nearby.filter(w => w.text === 'Jogviszony' && w.center > employer.center && w.center < recognised.center);
    if (role.length !== 1) return;
    const columns = [serial,start,end,employer,role[0]!,recognised].map(w=>w.center);
    if (columns.some((c,i)=> i>0 && c<=columns[i-1]!)) return;
    return {kind:'insurance',top:serial.y-43*unit,bottom,columns};
  }
}
function day(s: string): string | undefined {
  if (!datePattern.test(s)) return;
  const iso = s.slice(0,10).replaceAll('.','-');
  const d = new Date(iso+'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0,10) === iso ? iso : undefined;
}
function integer(words: Token[]): number | null {
  if (!words.length) return null;
  const value = words.sort((a,b)=>a.x-b.x).map(w=>w.text).join(' ');
  if (!/^(?:\d+|\d{1,3}(?:[ .]\d{3})+)$/.test(value)) throw Error('invalid-cell');
  const n = Number(value.replace(/[ .]/g,''));
  if (!Number.isSafeInteger(n)) throw Error('invalid-cell');
  return n;
}
function bucket(w: Token, columns: number[], unit: number): number {
  if (w.center < columns[0]! - 25*unit || w.center > columns.at(-1)! + 27*unit) return -1;
  let i=0; while(i+1<columns.length && w.center>(columns[i]!+columns[i+1]!)/2) i++;
  return i;
}
// Only classify simple single-line labels. Wrapped/continued text is not a
// reliable legal category; retain a coarse hint rather than copying private text.
function categoryHint(words: Token[], extra: boolean): CategoryHint {
  const label = words.sort((a,b)=>a.x-b.x).map(w=>w.text).join(' ').toLocaleLowerCase('hu-HU');
  if (extra || !label) return 'ambiguous';
  if (label === 'munkaviszony') return 'employee';
  if (['táppénz','baleseti táppénz','fizetés nélküli szabadság'].includes(label)) return 'unpaid';
  if (/gyes|gyed|gyet|gyermekgondoz|munkanélküli|álláskeres|ápolási díj|gyod|gyermekek otthongondozási díja|rehabilitációs (?:ellátás|járadék)|keresetpótló juttatás|prémiumévek/u.test(label)) return 'conditional-benefit';
  return 'other';
}

// The decision may repeat a full-history statement as well as earlier/subperiod
// statements. Extract candidates, not an entitlement or amount-service decision.
function serviceStatements(page: TextPage): ServiceStatement[] {
  const text = page.runs.map(r=>r.text).join(' ').normalize('NFC').replace(/\s+/gu,' ');
  const result: ServiceStatement[] = [];
  const pattern = /(?:A|a) (\d{4}\.\d{2}\.\d{2}\.?) és (\d{4}\.\d{2}\.\d{2}\.?) (?:dátum közötti )?időszakra vonatkozóan (?:Ön )?összesen (\d+) év (\d+) nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel/gu;
  for (const match of text.matchAll(pattern)) {
    const start=day(match[1]!), end=day(match[2]!);
    const years=Number(match[3]), days=Number(match[4]);
    if(start && end && start<=end && Number.isSafeInteger(years) && years>=0 && years<=82 && days>=0 && days<365 && years*365+days<=30000 && years*365+days<=(Date.parse(end)-Date.parse(start))/86400000+1) result.push({start,end,years,days});
  }
  return result;
}

export function extractRegistryLayout(pages: TextPage[]): LayoutResult {
  const result: LayoutResult = {insurance:[],earnings:[],issues:[],requiresReview:true,serviceStatements:[]};
  const issue = (page:number,code:string) => result.issues.push({page,code});
  for(const page of pages) {
    const unit=page.width/842;
    if (!Number.isFinite(unit) || unit<=0) {issue(page.page,'invalid-page');continue;}
    const words=tokens(page.runs);
    if (!result.insurance.length && !result.earnings.length && !words.some(w=>w.text==='Sorszám')) {
      for (const statement of serviceStatements(page)) if (!result.serviceStatements!.some(s=>JSON.stringify(s)===JSON.stringify(statement))) result.serviceStatements!.push(statement);
    }
    const headings=words.filter(w=>w.text==='Sorszám').sort((a,b)=>a.y-b.y);
    const headers: Header[]=[];
    for(const heading of headings) {
      const h=headerAt(words,heading,unit);
      if(h) headers.push(h); else issue(page.page,'unrecognised-header');
    }
    if(!headers.length) {
      if(words.some(w=>w.text==='KIMUTATÁS') || words.length===0 || (result.insurance.length>0 || result.earnings.length>0)) issue(page.page,'unrecognised-page');
      continue;
    }
    for(const [i,h] of headers.entries()) {
      const body=words.filter(w=>w.y>h.bottom+2*unit && w.y<(headers[i+1]?.top??Infinity));
      const col=(w:Token)=>bucket(w,h.columns,unit);
      const starts=body.filter(w=>col(w)===1 && datePattern.test(w.text)).sort((a,b)=>a.y-b.y);
      if(!starts.length) issue(page.page,'no-rows');
      // Off-baseline role text is conservatively assigned as an ambiguity hint,
      // never reconstructed by guessing at the boundary of a wrapped row.
      const roleCol=h.kind==='insurance'?4:5;
      const extraRoles=new Set<Token>();
      const previousRows=h.kind==='insurance'?result.insurance:result.earnings;
      // A leading continuation can belong to the preceding page's last row.
      // Mark both sides ambiguous rather than attributing it as a new record.
      if (starts.length && body.some(w=>col(w)===roleCol && w.y<starts[0]!.y-2.5*unit)) {
        const previous=previousRows.at(-1);
        if(previous) previous.category='ambiguous';
        extraRoles.add(starts[0]!);
      }
      for (const w of body.filter(w=>col(w)===roleCol)) {
        if (!starts.length) break;
        const nearest=starts.reduce((a,b)=>Math.abs(a.y-w.y)<=Math.abs(b.y-w.y)?a:b);
        if (Math.abs(nearest.y-w.y)>2.5*unit && w.y<=starts.at(-1)!.y+30*unit) extraRoles.add(nearest);
      }
      for(const start of starts) {
        const line=body.filter(w=>Math.abs(w.y-start.y)<=2.5*unit);
        const cell=(n:number)=>line.filter(w=>col(w)===n);
        try {
          const serial=integer(cell(0)), end=cell(2);
          const a=day(start.text), b=end.length===1?day(end[0]!.text):undefined;
          if(serial===null||serial<1||!a||!b||a>b||cell(1).length!==1) throw Error('invalid-row');
          const row={page:page.page,serial,start:a,end:b,category:categoryHint(cell(roleCol),extraRoles.has(start))};
          const span=Math.round((Date.parse(b)-Date.parse(a))/86400000)+1;
          if(h.kind==='insurance') {
            const recognisedDays=integer(cell(5));
            if(recognisedDays===null||recognisedDays>span) throw Error('invalid-days');
            result.insurance.push({...row,recognisedDays});
          } else {
            const unpaidDays=integer(cell(3));
            if(unpaidDays!==null&&unpaidDays>span) throw Error('invalid-days');
            result.earnings.push({...row,unpaidDays,regular:integer(cell(6)),bonus:integer(cell(7)),profitShare:integer(cell(8)),exemptRegular:integer(cell(9)),exemptBonus:integer(cell(10)),contributionBase:integer(cell(11)),paidPensionContribution:integer(cell(12))});
          }
        } catch {issue(page.page,'invalid-row');}
      }
      // A numbered row without a date anchor must not vanish silently. Ignore footer page numbers
      // outside the serial column; any ambiguous numbers within the column require review.
      for(const w of body.filter(w=>col(w)===0 && /^\d+$/.test(w.text))) {
        if(!starts.some(s=>Math.abs(s.y-w.y)<=2.5*unit)) issue(page.page,'unanchored-serial');
      }
    }
  }
  for(const rows of [result.insurance,result.earnings]) {
    if(!rows.length) issue(0,'missing-table');
    rows.forEach((r,i)=>{if(r.serial!==i+1) issue(r.page,'serial-sequence');});
  }
  return result;
}
