import ts from 'typescript';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Deliberately limited, dependency-free formatting for the new architecture.
const roots = ['src/award-rules.ts', ...readdirSync('src/pdf').filter(f => /^(review-|estimate-|detailed-plan|scenario-descriptors).*\.ts$/.test(f)).map(f => `src/pdf/${f}`)];
const settings = { indentSize: 2, tabSize: 2, convertTabsToSpaces: true, newLineCharacter: '\n', insertSpaceAfterCommaDelimiter: true, insertSpaceAfterSemicolonInForStatements: true, insertSpaceAroundBinaryOperators: true, insertSpaceAfterKeywordsInControlFlowStatements: true, insertSpaceAfterOpeningAndBeforeClosingNonemptyBraces: true };
const files = dir => readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? files(join(dir,e.name)) : e.name.endsWith('.ts') ? [join(dir,e.name)] : []);
const command = process.argv[2];
let bad = false;
if (command === 'format' || command === 'check') {
  for (const file of roots) {
    const source = readFileSync(file, 'utf8');
    const service = ts.createLanguageService({ getScriptFileNames: () => [file], getScriptVersion: () => '0', getScriptSnapshot: f => f === file ? ts.ScriptSnapshot.fromString(source) : undefined, getCurrentDirectory: () => process.cwd(), getCompilationSettings: () => ({}), getDefaultLibFileName: () => '', fileExists: ts.sys.fileExists, readFile: ts.sys.readFile });
    let next = source;
    for (const edit of service.getFormattingEditsForDocument(file, settings).sort((a,b) => b.span.start-a.span.start)) next = next.slice(0, edit.span.start) + edit.newText + next.slice(edit.span.start+edit.span.length);
    service.dispose();
    if (source !== next) {
      if (command === 'format') writeFileSync(file, next);
      else { console.error(`Formatting required: ${file}`); bad = true; }
    }
  }
} else if (command === 'lint') {
  const baseline = JSON.parse(readFileSync('scripts/source-size-baseline.json','utf8'));
  for (const file of files('src')) {
    const source = readFileSync(file,'utf8'), lines = source.split('\n'), sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const prior = baseline[file.replaceAll('\\', '/')] ?? {};
    if (lines.length > Math.max(400, prior.lines ?? 0) || lines.filter(l => l.length > 200).length > (prior.longLines ?? 0)) { console.error(`Source size debt increased: ${file}`); bad = true; }
    let anyCount=0;
    function visit(node) { if (node.kind === ts.SyntaxKind.AnyKeyword) anyCount++; ts.forEachChild(node, visit); }
    visit(sf);
    if (anyCount > (prior.anyCount ?? 0)) { console.error(`Explicit any debt increased: ${file}`); bad = true; }
    if ((source.match(/\/\/\s*@ts-ignore\b/g) ?? []).length > (prior.ignores ?? 0)) { console.error(`ts-ignore debt increased: ${file}`); bad = true; }
  }
} else throw new Error('Expected format, check or lint');
if (bad) process.exitCode = 1;
