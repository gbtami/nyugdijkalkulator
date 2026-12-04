import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { renderBaseline } from '../dist/pdf/review-ui.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { get, PreviewElement } from './pdf-estimate-fixtures.mjs';
import { discoveryCases } from './pdf-proposal-discovery-audit-fixtures.mjs';

// Freeze the pre-340 rendered text and structure. New qualification subtrees
// are independently tested in pdf-result-qualifications.test.mjs.
// This element double is not a browser or an accessibility/privacy audit.
const project = (node) => [
    node.tag,
    node.className,
    node.textContent,
    node.open,
    node.children.filter((n) => n.className !== 'pdf-result-qualifications').map(project),
];
const hash = (node) =>
    createHash('sha256')
        .update(JSON.stringify(project(node)))
        .digest('hex');
const flatten = (node) => [node, ...node.children.flatMap(flatten)];
const actions = (node) =>
    flatten(node).filter(
        (n) => n.tag === 'button' && (/^\d{4}: /.test(n.textContent) || n.className === 'primary pdf-scenario-primary'),
    );
export function observeConsumerUI(review) {
    const previousDocument = globalThis.document,
        previousWindow = globalThis.window;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    let consent = false,
        prompts = [];
    globalThis.window = {
        confirm: (text) => {
            prompts.push(text);
            return consent;
        },
    };
    try {
        const view = renderBaseline(review);
        const clicks = actions(view).map((button, i) => {
            const attempt = (allow) => {
                consent = allow;
                prompts = [];
                const fresh = renderBaseline(review);
                actions(fresh)[i].click();
                const next = fresh.replacement;
                const reset =
                    next &&
                    flatten(next).find(
                        (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
                    );
                if (reset) reset.click();
                return {
                    prompts: [...prompts],
                    next: next ? hash(next) : null,
                    reset: next?.replacement ? hash(next.replacement) : null,
                };
            };
            return { label: button.textContent, decline: attempt(false), accept: attempt(true) };
        });
        return { initial: hash(view), clicks };
    } finally {
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    }
}

const observations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-333-pre-integration-ui.json', import.meta.url), 'utf8'),
);
for (const [name, make] of discoveryCases)
    test(`phase 333 full UI and diagnostic isolation: ${name}`, () => {
        const r = get(make()),
            before = structuredClone(r);
        assert.deepEqual(observeConsumerUI(r), observations[name]);
        // Diagnostic operations must not persist hypothetical consent or leak raw
        // proposal envelopes into their output. Repeat after explicit UI actions.
        const coverage = coverageAudit(r),
            probe = blockedYearProbe(r);
        for (const output of [coverage, probe]) {
            const json = JSON.stringify(output);
            for (const key of ['scopes', 'sources', 'payload', 'ledger', 'page', 'serial', 'confirmations'])
                assert.ok(!json.includes(`"${key}":`), key);
        }
        assert.deepEqual(observeConsumerUI(r), observations[name]);
        assert.deepEqual(r, before);
    });
