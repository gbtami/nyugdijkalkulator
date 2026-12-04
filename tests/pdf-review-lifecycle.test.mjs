import test from 'node:test';
import assert from 'node:assert/strict';
import { installPdfReview } from '../dist/pdf/review-install.js';
import { demoFields, emptyRows } from '../dist/form-data.js';
import { PreviewElement, normal, previewFind } from './pdf-estimate-fixtures.mjs';

// Exercise the actual install event handlers, not a reconstruction of them.
// A deferred reader is injected so abort and late completion are deterministic.
function harness(t) {
    class Element extends PreviewElement {
        listeners = new Map();
        prepend(...children) {
            this.children.unshift(...children);
        }
        addEventListener(event, action) {
            this.listeners.set(event, action);
            super.addEventListener(event, action);
        }
        dispatch(event) {
            return this.listeners.get(event)?.();
        }
        close() {
            this.open = false;
            this.dispatch('close');
        }
    }
    const nodes = new Map(
        [
            'pdf-file',
            'start',
            'pdf-status',
            'pdf-estimate',
            'pdf-review',
            'pdf-clear',
            'pdf-source-dialog',
            'pdf-source-title',
            'pdf-source-body',
            'pdf-source-close',
        ].map((id) => [id, new Element(id)]),
    );
    const before = { document: globalThis.document, window: globalThis.window };
    const win = new Element('window');
    win.confirm = () => true;
    globalThis.document = { querySelector: (id) => nodes.get(id.slice(1)), createElement: (tag) => new Element(tag) };
    globalThis.window = win;
    t.after(() => {
        for (const [k, v] of Object.entries(before)) {
            if (v === undefined) delete globalThis[k];
            else globalThis[k] = v;
        }
    });
    const fields = { ...demoFields(), start: '2026-12-01', rows: emptyRows() };
    const file = nodes.get('pdf-file'),
        start = nodes.get('start');
    start.value = fields.start;
    const pending = [];
    let invalidations = 0,
        resets = 0;
    const api = installPdfReview(
        {
            readFields: () => fields,
            writeRows: (rows) => {
                fields.rows = rows;
            },
            invalidate: () => invalidations++,
            resetAll: () => {
                resets++;
                api.reset();
            },
            focusYear() {},
            focusOrdinary() {},
        },
        (selected, date, signal) =>
            new Promise((resolve, reject) => pending.push({ selected, date, signal, resolve, reject })),
    );
    function select(name) {
        file.files = [{ name }];
        return file.dispatch('change');
    }
    return {
        api,
        select,
        nodes,
        win,
        fields,
        pending,
        file,
        start,
        resets: () => resets,
        invalidations: () => invalidations,
    };
}

test('PDF import lifecycle aborts and ignores a replaced or cleared read', async (t) => {
    const h = harness(t);
    const first = h.select('first.pdf');
    assert.throws(() => h.api.assertReady(h.fields), /Várja meg/);
    const second = h.select('second.pdf');
    assert.equal(h.pending[0].signal.aborted, true);
    h.pending[0].resolve(normal());
    await first;
    assert.throws(() => h.api.assertReady(h.fields), /Várja meg/);
    assert.equal(h.nodes.get('pdf-estimate').hidden, true);
    h.nodes.get('pdf-clear').dispatch('click');
    assert.equal(h.pending[1].signal.aborted, true);
    h.pending[1].resolve(normal());
    await second;
    assert.equal(h.nodes.get('pdf-estimate').hidden, true);
    assert.equal(h.file.disabled, false);
    assert.equal(h.start.disabled, false);
    assert.doesNotThrow(() => h.api.assertReady(h.fields));
    assert.equal(h.invalidations(), 2);
});

test('pagehide and confirmed clear discard imported state and source dialog', async (t) => {
    const h = harness(t);
    const read = h.select('synthetic.pdf');
    h.pending[0].resolve(normal());
    await read;
    assert.equal(h.file.disabled, true);
    assert.equal(h.start.disabled, true);
    assert.equal(h.nodes.get('pdf-estimate').hidden, false);
    assert.throws(() => h.api.assertReady(h.fields), /ellenőrizendő/);
    assert.throws(() => h.api.assertReady({ ...h.fields, start: '2026-11-01' }), /kezdőnap eltér/);
    assert.ok(previewFind(h.nodes.get('pdf-estimate'), (n) => n.textContent.includes('274')));
    h.win.confirm = () => false;
    h.nodes.get('pdf-clear').dispatch('click');
    assert.equal(h.resets(), 0);
    assert.equal(h.file.disabled, true);
    const dialog = h.nodes.get('pdf-source-dialog');
    dialog.open = true;
    h.nodes.get('pdf-source-body').append(new PreviewElement('p'));
    h.win.dispatch('pagehide');
    assert.equal(h.resets(), 1);
    assert.equal(dialog.open, false);
    assert.equal(h.nodes.get('pdf-source-body').children.length, 0);
    assert.equal(h.nodes.get('pdf-estimate').children.length, 0);
    assert.equal(h.nodes.get('pdf-review').hidden, true);
    assert.doesNotThrow(() => h.api.assertReady(h.fields));
    const next = h.select('next.pdf');
    h.pending[1].resolve(normal());
    await next;
    h.win.confirm = () => true;
    h.nodes.get('pdf-clear').dispatch('click');
    assert.equal(h.resets(), 2);
    assert.equal(h.nodes.get('pdf-estimate').hidden, true);
});

test('invalid date and failed reader do not leave a partial imported session', async (t) => {
    const h = harness(t);
    h.start.value = '2027-01-01';
    await h.select('invalid.pdf');
    assert.equal(h.pending.length, 0);
    assert.match(h.nodes.get('pdf-status').textContent, /2026/);
    h.start.value = h.fields.start;
    const read = h.select('bad.pdf');
    h.pending[0].reject(new Error('private data must not appear'));
    await read;
    assert.match(h.nodes.get('pdf-status').textContent, /nem olvasható/);
    assert.doesNotMatch(h.nodes.get('pdf-status').textContent, /private data/);
    assert.equal(h.nodes.get('pdf-estimate').hidden, true);
    assert.doesNotThrow(() => h.api.assertReady(h.fields));
});
