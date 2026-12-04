import ts from 'typescript';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : [],
    );
const baselinePath = 'scripts/source-size-baseline.json';
const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
const tighten = process.argv[2] === '--tighten';
if (process.argv.length > 3 || (process.argv.length === 3 && !tighten)) throw Error('Use --tighten or no arguments');
const next = {};
let bad = false;
for (const file of files('src').sort()) {
    const source = readFileSync(file, 'utf8'),
        lines = source.split('\n'),
        sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const key = file.replaceAll('\\', '/');
    const prior = baseline[key] ?? {};
    const actual = {};
    const check = (name, value, floor = 0) => {
        if (value > Math.max(floor, prior[name] ?? 0)) {
            console.error(`Source quality debt increased (${name}): ${file}`);
            bad = true;
        }
        if (value > floor) actual[name] = value;
    };
    check('lines', lines.length, 400);
    check('longLines', lines.filter((l) => l.length > 200).length);
    let anyCount = 0;
    const functionLines = [];
    function visit(node) {
        if (node.kind === ts.SyntaxKind.AnyKeyword) anyCount++;
        if (ts.isFunctionLike(node) && node.body) {
            const length =
                sf.getLineAndCharacterOfPosition(node.end).line -
                sf.getLineAndCharacterOfPosition(node.getStart(sf)).line +
                1;
            if (length > 150) functionLines.push(length);
        }
        ts.forEachChild(node, visit);
    }
    visit(sf);
    check('anyCount', anyCount);
    check('ignores', (source.match(/\/\/\s*@ts-ignore\b/g) ?? []).length);
    check('expectErrors', (source.match(/@ts-expect-error\b/g) ?? []).length);
    check('noChecks', (source.match(/@ts-nocheck\b/g) ?? []).length);
    check('lintDisables', (source.match(/oxlint-disable(?:-next-line|-line)?\b/g) ?? []).length);
    // Per-file ranked size profile: count nested callbacks as well as named
    // functions. New functions may use up to 150 lines, but existing large
    // functions cannot increase the number or ranked length of oversized ones.
    functionLines.sort((a, b) => b - a);
    if (functionLines.some((length, i) => length > (prior.functions?.[i] ?? 150))) {
        console.error(`Function size debt increased: ${file}`);
        bad = true;
    }
    if (functionLines.length) actual.functions = functionLines;
    if (Object.keys(actual).length) next[key] = actual;
}
if (bad) process.exitCode = 1;
else if (tighten) writeFileSync(baselinePath, JSON.stringify(next, null, 2) + '\n');
