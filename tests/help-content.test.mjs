import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { helpTopics } from '../dist/help-content.js';

test('every static help slot maps to complete locally bundled help', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    for (const [, key] of html.matchAll(/data-help-slot="([^"]+)"/g)) assert.ok(Object.hasOwn(helpTopics, key), key);
    for (const key of ['ceiling', 'valorisation', 'degression', 'minimum', 'days', 'documents'])
        assert.ok(Object.hasOwn(helpTopics, key));
    for (const topic of Object.values(helpTopics)) {
        assert.ok(topic.title && topic.short && topic.source && topic.paragraphs.length >= 2);
        assert.ok(topic.paragraphs.every((p) => typeof p === 'string' && p.length > 0));
    }
});
test('help dialog has a labelled title and a non-submit close button', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    assert.match(html, /<dialog id="help-dialog" aria-labelledby="help-title">/);
    assert.match(html, /<button id="help-close" type="button"/);
});
