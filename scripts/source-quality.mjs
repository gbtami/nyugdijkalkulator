import ts from 'typescript';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : [],
    );
let bad = false;
const baseline = JSON.parse(readFileSync('scripts/source-size-baseline.json', 'utf8'));
for (const file of files('src')) {
    const source = readFileSync(file, 'utf8'),
        lines = source.split('\n'),
        sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const prior = baseline[file.replaceAll('\\', '/')] ?? {};
    if (
        lines.length > Math.max(400, prior.lines ?? 0) ||
        lines.filter((l) => l.length > 200).length > (prior.longLines ?? 0)
    ) {
        console.error(`Source size debt increased: ${file}`);
        bad = true;
    }
    let anyCount = 0;
    function visit(node) {
        if (node.kind === ts.SyntaxKind.AnyKeyword) anyCount++;
        ts.forEachChild(node, visit);
    }
    visit(sf);
    if (anyCount > (prior.anyCount ?? 0)) {
        console.error(`Explicit any debt increased: ${file}`);
        bad = true;
    }
    if ((source.match(/\/\/\s*@ts-ignore\b/g) ?? []).length > (prior.ignores ?? 0)) {
        console.error(`ts-ignore debt increased: ${file}`);
        bad = true;
    }
}
if (bad) process.exitCode = 1;
