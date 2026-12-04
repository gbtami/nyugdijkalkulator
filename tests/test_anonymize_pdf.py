"""Optional integration tests; all records and identifiers are invented."""
from contextlib import redirect_stderr, redirect_stdout
import hashlib
import importlib.util
from io import StringIO
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import pymupdf as fitz

ROOT = Path(__file__).resolve().parents[1]
SECRET = 'FICTIONALIDENTIFIER'


def load_anonymizer():
    spec = importlib.util.spec_from_file_location('anonymize_pdf', ROOT / 'scripts/anonymize-pdf.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def add_employer_notice(page, explanation=''):
    for x in (40, 775):
        page.draw_line((x, 275), (x, 345))
    for y in (275, 345):
        page.draw_line((40, y), (775, y))
    page.insert_text((60, 300), 'Foglalkoztató', fontname='hebo', fontsize=9)
    if explanation:
        page.insert_text((140, 300), explanation, fontsize=9)


class AnonymizeTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.directory = Path(self.tmp.name)
        self.source = self.directory / 'source.pdf'
        self.output = self.directory / 'output.pdf'

    def generate(self, variant=None, sensitive=False):
        cmd = [sys.executable, 'scripts/make-synthetic-pdf.py', '--career']
        if variant:
            cmd.append(variant)
        cmd.append(str(self.source))
        subprocess.run(cmd, cwd=ROOT, check=True, capture_output=True, timeout=30)
        if sensitive:
            with fitz.open(self.source) as doc:
                for page in doc:
                    page.insert_text((40, 20), f'Név: {SECRET} TAJ: 987654321 Ügyszám: TEST/12345', fontsize=7)
                    page.insert_text((40, 575), SECRET, fontsize=8, render_mode=3)
                    page.add_text_annot((40, 30), SECRET)
                doc.set_metadata({'author': SECRET, 'title': SECRET})
                doc.embfile_add('fictional.txt', SECRET.encode())
                doc.saveIncr()

    def run_tool(self, answer, debug=False, raw_debug=False):
        return subprocess.run([sys.executable, 'scripts/anonymize-pdf.py', *(['--debug-raw'] if raw_debug else ['--debug'] if debug else []), str(self.source), str(self.output)],
                              cwd=ROOT, input=answer+'\n', text=True, capture_output=True, timeout=120)

    def assert_verified(self, r):
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('egyeznek', r.stdout)
        self.assertNotIn(SECRET, r.stdout + r.stderr)
        self.assertTrue(self.output.is_file())
        if os.name == 'posix':
            self.assertEqual(self.output.stat().st_mode & 0o777, 0o600)

    def test_redacted_pdf_omits_identifiers_and_attachments(self):
        self.generate(sensitive=True)
        before = hashlib.sha256(self.source.read_bytes()).digest()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
        self.assertEqual(before, hashlib.sha256(self.source.read_bytes()).digest())
        with fitz.open(self.output) as doc:
            text = '\n'.join(p.get_text() for p in doc)
            for private in (SECRET, '987654321', 'TEST/12345', 'Minta A', 'Minta Z', 'Név:', 'Ügyszám:'):
                self.assertNotIn(private, text)
            self.assertFalse(doc.embfile_names())
            self.assertFalse(doc.get_toc())
            self.assertFalse(any(p.get_images() or list(p.annots() or []) or p.get_links() for p in doc))
            self.assertNotIn(SECRET, str(doc.metadata))
            self.assertIn('figyelembe vehető szolgálati idővel', text)
            self.assertIn('Munkaviszony', text)
        self.assertNotIn(SECRET.encode(), self.output.read_bytes())

    def test_clipped_text_is_removed_from_content_stream(self):
        self.generate()
        with fitz.open(self.source) as doc:
            page = doc[1]
            # Simulate a continuation page carrying text from a preceding
            # employer cell outside the producer's clipping rectangle.
            page.insert_text((250, 50), SECRET, fontsize=9)
            xref = page.get_contents()[-1]
            stream = doc.xref_stream(xref)
            doc.update_stream(xref, b'q 0 0 10 10 re W n\n' + stream + b'\nQ')
            doc.saveIncr()
        with fitz.open(self.source) as doc:
            page = doc[1]
            self.assertNotIn(SECRET, page.get_text(clip=fitz.INFINITE_RECT()))
            trace = ''.join(chr(c[0]) for span in page.get_texttrace() for c in span['chars'])
            self.assertIn(SECRET, trace)
            module = load_anonymizer()
            self.assertEqual(len(module.unmatched_trace_glyphs(page, module.glyphs(page))), len(SECRET))
        # Independently exercise the browser's extraction engine: the source
        # must contain the clipped text, the rewritten copy must not.
        def pdfjs_has_secret(path):
            result = subprocess.run(['node', '--input-type=module', '-e', """
                import {readFile} from 'node:fs/promises';
                import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
                const task = pdfjs.getDocument({data: new Uint8Array(await readFile(process.argv[1])),
                    verbosity: 0, disableFontFace: true, useSystemFonts: false, isEvalSupported: false});
                try {
                    const doc = await task.promise;
                    let found = false;
                    for (let i=1; i<=doc.numPages; i++) {
                        const content = await (await doc.getPage(i)).getTextContent();
                        found ||= content.items.some(item => item.str?.includes(process.argv[2]));
                    }
                    console.log(found ? 'present' : 'absent');
                } finally { await task.destroy(); }
                """, str(path), SECRET], cwd=ROOT, capture_output=True, text=True, check=True, timeout=30)
            return result.stdout.strip()
        self.assertEqual(pdfjs_has_secret(self.source), 'present')
        self.assert_verified(self.run_tool('JÓVÁHAGYOM', debug=True))
        self.assertEqual(pdfjs_has_secret(self.output), 'absent')
        with fitz.open(self.output) as doc:
            for page in doc:
                trace = ''.join(chr(c[0]) for span in page.get_texttrace() for c in span['chars'])
                self.assertNotIn(SECRET, trace)
                self.assertFalse(module.unmatched_trace_glyphs(page, module.glyphs(page)))

    def test_alternative_service_statement_introduction(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc.delete_page(0)
            page = doc.new_page(pno=0, width=842, height=595)
            page.insert_font(fontname='Fixture', fontbuffer=fitz.Font('cjk').buffer)
            for i, line in enumerate([
                    'A kimutatáson szereplő adatok alapján a(z) 2006.01.01 és 2025.12.31',
                    'közötti időszakra vonatkozóan Ön összesen',
                    '20 év 5 nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel',
                    'rendelkezik.']):
                page.insert_text((40, 100 + i * 18), line, fontname='Fixture', fontsize=9)
            doc.saveIncr()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
        with fitz.open(self.output) as doc:
            self.assertIn('20 év 5 nap', doc[0].get_text())

    def test_original_table_layout_is_retained(self):
        self.generate()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            self.assertEqual(len(before), len(after))
            for a, b in zip(list(before)[1:], list(after)[1:]):
                self.assertEqual(a.rect, b.rect)
                self.assertEqual([d['rect'] for d in a.get_drawings()], [d['rect'] for d in b.get_drawings()])
                for word in ('Sorszám', 'Munkaviszony'):
                    for rect in b.search_for(word):
                        self.assertTrue(any(max(abs(x-y) for x,y in zip(rect, orig)) < .02
                                            for orig in a.search_for(word)))

    def test_margin_logos_and_rules_are_removed(self):
        self.generate(sensitive=True)
        with fitz.open(self.source) as doc:
            original_grids = [[d['rect'] for d in page.get_drawings()
                               if d['type'] == 's' and all(item[0] == 'l' for item in d['items'])]
                              for page in list(doc)[1:]]
            # Invented logo, reused on multiple pages, plus decorative border
            # and separator. All are well above the retained grid.
            logo = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 12, 16), False)
            logo.clear_with(83)
            for page in list(doc)[1:]:
                page.draw_rect(fitz.Rect(28, 38, 56, 74), color=(0, 0, 0), fill=(.8, .8, .8))
                page.insert_image(fitz.Rect(30, 40, 54, 72), pixmap=logo)
                page.draw_line((28, 80), (810, 80))
                page.draw_circle((25, 545), 5)
            doc.saveIncr()
        before_hash = hashlib.sha256(self.source.read_bytes()).digest()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM', raw_debug=True))
        self.assertEqual(before_hash, hashlib.sha256(self.source.read_bytes()).digest())
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            for a, b, grid in zip(list(before)[1:], list(after)[1:], original_grids, strict=True):
                self.assertTrue(a.get_images())
                self.assertFalse(b.get_images())
                self.assertFalse(b.get_image_info())
                self.assertEqual(grid, [d['rect'] for d in b.get_drawings()])
                self.assertEqual(a.search_for('Munkaviszony'), b.search_for('Munkaviszony'))

    def test_filled_grid_rules_are_preserved(self):
        self.generate('--filled-grid')
        self.assert_verified(self.run_tool('JÓVÁHAGYOM', raw_debug=True))
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            for a, b in zip(list(before)[1:], list(after)[1:], strict=True):
                original = [{k: v for k, v in d.items() if k != 'seqno'} for d in a.get_drawings()]
                self.assertTrue(original)
                self.assertTrue(all(d['type'] == 'f' for d in original))
                self.assertEqual(original, [{k: v for k, v in d.items() if k != 'seqno'} for d in b.get_drawings()])

    def test_four_edge_filled_grid_rules_are_preserved(self):
        self.generate()
        with fitz.open(self.source) as doc:
            page = doc[1]
            page.insert_text((40, 20), f'Név: {SECRET} TAJ: 987654321', fontsize=7)
            # Synthetic horizontal and vertical segments along the existing grid.
            for box in (fitz.Rect(40, 100, 90, 100.75), fitz.Rect(40, 146, 40.75, 174)):
                shape = page.new_shape()
                shape.draw_polyline([box.tl, box.bl, box.br, box.tr, box.tl])
                shape.finish(color=None, fill=(0, 0, 0), closePath=False)
                shape.commit()
            doc.saveIncr()
            original = [{k: v for k, v in d.items() if k != 'seqno'} for d in page.get_drawings()]
            for drawing in original[-2:]:
                self.assertEqual(drawing['type'], 'f')
                self.assertEqual([item[0] for item in drawing['items']], ['l'] * 4)

        self.assert_verified(self.run_tool('JÓVÁHAGYOM', debug=True))
        with fitz.open(self.output) as doc:
            page = doc[1]
            self.assertEqual(original, [{k: v for k, v in d.items() if k != 'seqno'} for d in page.get_drawings()])
            self.assertNotIn(SECRET, page.get_text())
            self.assertNotIn('Minta A', page.get_text())

    def test_mitered_filled_grid_rules_are_preserved(self):
        self.generate()
        with fitz.open(self.source) as doc:
            page = doc[1]
            # One horizontal rule at the top of the table and a vertical
            # segment with the first edge being an end cap.
            for points in (
                [(40, 100), (90, 100), (89.25, 100.75), (40.75, 100.75)],
                [(40, 146.75), (40.75, 146), (40.75, 174), (40, 173.25)],
            ):
                shape = page.new_shape()
                shape.draw_polyline([*points, points[0]])
                shape.finish(color=None, fill=(0, 0, 0), closePath=False)
                shape.commit()
            doc.saveIncr()
            original = [{k: v for k, v in d.items() if k != 'seqno'} for d in page.get_drawings()]
            for drawing in original[-2:]:
                self.assertEqual(drawing['type'], 'f')
                self.assertEqual([item[0] for item in drawing['items']], ['l'] * 4)

        self.assert_verified(self.run_tool('JÓVÁHAGYOM', debug=True))
        with fitz.open(self.output) as doc:
            self.assertEqual(original, [{k: v for k, v in d.items() if k != 'seqno'}
                                        for d in doc[1].get_drawings()])

    def test_unsupported_thin_filled_paths_are_rejected(self):
        rectangle = [(210, 170), (210, 171), (240, 171), (240, 170), (210, 170)]
        for points, fill, opacity in (
            ([(210, 170), (215, 171), *rectangle[2:]], (0, 0, 0), 1),
            ([(210, 170), (240, 171), (210, 171), (240, 170), (210, 170)], (0, 0, 0), 1),
            ([(210, 170), (210.5, 171), (240, 170.9), *rectangle[3:]], (0, 0, 0), 1),
            (rectangle, (0.2, 0.2, 0.2), 1),
            (rectangle, (0, 0, 0), 0.5),
        ):
            with self.subTest(points=points, fill=fill, opacity=opacity):
                self.generate()
                with fitz.open(self.source) as doc:
                    shape = doc[1].new_shape()
                    shape.draw_polyline(points)
                    shape.finish(color=None, fill=fill, fill_opacity=opacity, closePath=False)
                    shape.commit()
                    doc.saveIncr()
                r = self.run_tool('JÓVÁHAGYOM', debug=True)
                self.assertNotEqual(r.returncode, 0)
                self.assertIn('[non-table vector content]', r.stdout)
                self.assertFalse(self.output.exists())

    def test_crossing_filled_grid_rules_require_rectangular_clips(self):
        for rectangular, inner_clip in (
            (True, b'37 169 m 37 490 l 800 490 l 800 169 l 37 169 l W n\n'),
            (False, b'37 169 m 37 490 l 800 169 l 37 169 l W n\n'),
        ):
            with self.subTest(rectangular=rectangular):
                self.generate()
                with fitz.open(self.source) as doc:
                    page = doc[1]
                    # The table ends at y=426, while the source path extends below it.
                    shape = page.new_shape()
                    shape.draw_rect(fitz.Rect(40, 400, 40.6, 455))
                    shape.finish(color=None, fill=(0, 0, 0))
                    shape.commit()
                    xref = page.get_contents()[-1]
                    # Clip operators below use PDF bottom-left coordinates.
                    doc.update_stream(xref, b'q\n35 150 780 355 re W n\n'
                                      + inner_clip + doc.xref_stream(xref) + b'\nQ\n')
                    doc.saveIncr()
                    original = [{k: v for k, v in d.items() if k != 'seqno'}
                                for d in page.get_drawings(extended=True)]
                    self.assertEqual([d['type'] for d in original[-3:]], ['clip', 'clip', 'f'])
                    self.assertEqual(original[-1]['rect'].y1, 455)

                r = self.run_tool('JÓVÁHAGYOM', debug=True)
                if rectangular:
                    self.assert_verified(r)
                    with fitz.open(self.output) as doc:
                        self.assertEqual(original, [{k: v for k, v in d.items() if k != 'seqno'}
                                                    for d in doc[1].get_drawings(extended=True)])
                    self.output.unlink()
                else:
                    self.assertNotEqual(r.returncode, 0)
                    self.assertIn('[complex graphics]', r.stdout)
                    self.assertFalse(self.output.exists())

    def test_stroked_text_requires_matching_opaque_fill(self):
        for render_mode in (2, 1):
            with self.subTest(render_mode=render_mode):
                self.generate()
                with fitz.open(self.source) as doc:
                    page = doc[1]
                    xref, = page.get_contents()
                    stream = doc.xref_stream(xref)
                    role = b'(Munkaviszonyban) Tj'
                    self.assertIn(role, stream)
                    painted_role = f'{render_mode} Tr '.encode() + role + b' 0 Tr'
                    doc.update_stream(xref, stream.replace(role, painted_role, 1))
                    doc.saveIncr()
                    original_strokes = [{k: v for k, v in s.items() if k != 'seqno'}
                                        for s in page.get_texttrace() if s['type'] == 1]
                    self.assertEqual(len(original_strokes), 1)
                r = self.run_tool('JÓVÁHAGYOM', debug=True)
                if render_mode == 2:
                    self.assert_verified(r)
                    with fitz.open(self.output) as doc:
                        self.assertEqual(original_strokes, [
                            {k: v for k, v in s.items() if k != 'seqno'}
                            for s in doc[1].get_texttrace() if s['type'] == 1])
                    self.output.unlink()
                else:
                    self.assertNotEqual(r.returncode, 0)
                    self.assertIn('[nonstandard text]', r.stdout)
                    self.assertFalse(self.output.exists())

    def test_white_table_backgrounds_are_preserved(self):
        self.generate()
        with fitz.open(self.source) as doc:
            # Invented geometry: the background spans the area above the grid
            # and the grid itself. Exercise both PDF representations.
            for i, page in enumerate(list(doc)[1:]):
                box = fitz.Rect(30, 85, 810, 535)
                if i % 2:
                    page.draw_rect(box, color=None, fill=(1, 1, 1), overlay=False)
                else:
                    shape = page.new_shape()
                    shape.draw_polyline([box.tl, box.bl, box.br, box.tr, box.tl])
                    shape.finish(color=None, fill=(1, 1, 1), closePath=False)
                    shape.commit(overlay=False)
                # This margin decoration overlaps the retained background.
                page.draw_rect(fitz.Rect(60, 86, 74, 94), color=None, fill=(0, 0, 0))
            doc.saveIncr()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM', raw_debug=True))
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            for a, b in zip(list(before)[1:], list(after)[1:], strict=True):
                original = [{k: v for k, v in d.items() if k != 'seqno'}
                            for d in a.get_drawings()[:-1]]
                self.assertEqual(original, [{k: v for k, v in d.items() if k != 'seqno'}
                                            for d in b.get_drawings()])
                self.assertNotIn('Minta A', b.get_text())
                self.assertEqual(a.search_for('Munkaviszony'), b.search_for('Munkaviszony'))

    def test_white_nonrectangular_path_is_rejected(self):
        self.generate()
        with fitz.open(self.source) as doc:
            shape = doc[1].new_shape()
            shape.draw_polyline([(30, 85), (30, 535), (810, 500), (810, 85), (30, 85)])
            shape.finish(color=None, fill=(1, 1, 1), closePath=False)
            shape.commit(overlay=False)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[non-table vector content]', r.stdout)
        self.assertFalse(self.output.exists())

    def test_filled_block_inside_table_is_rejected(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc[1].draw_rect(fitz.Rect(210, 170, 230, 190), color=None, fill=(0, 0, 0))
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[non-table vector content]', r.stdout)
        self.assertIn("[debug] vector page=2 type=f items={'re': 1}", r.stderr)
        self.assertIn('bbox=(210.0, 170.0, 230.0, 190.0)', r.stderr)
        self.assertFalse(self.output.exists())

    def test_complex_vector_content_is_rejected_inside_table(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc[1].draw_circle((25, 180), 10)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM')
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[non-table vector content]', r.stdout)
        self.assertFalse(self.output.exists())

    def test_image_crossing_table_boundary_is_rejected(self):
        self.generate()
        with fitz.open(self.source) as doc:
            logo = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 12, 16), False)
            logo.clear_with(83)
            doc[1].insert_image(fitz.Rect(30, 80, 54, 115), pixmap=logo)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM')
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[graphics intersects table]', r.stdout)
        self.assertFalse(self.output.exists())

    def test_split_and_headerless_pages(self):
        for variant in ('--split', '--headerless'):
            with self.subTest(variant=variant):
                self.generate(variant)
                self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
                self.output.unlink()

    def test_leading_employer_prose_is_omitted(self):
        self.generate()
        with fitz.open(self.source) as doc:
            page = doc.new_page(pno=1, width=842, height=595)
            add_employer_notice(page, f'adatainak megjelenítése a kérelem alapján történik. {SECRET}')
            doc.saveIncr()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
        with fitz.open(self.source) as original, fitz.open(self.output) as redacted:
            self.assertEqual(len(original) - 1, len(redacted))
            self.assertFalse(any(SECRET in page.get_text() for page in redacted))
            self.assertIn('figyelembe vehető szolgálati idővel', redacted[0].get_text())

    def test_ambiguous_employer_mentions_are_rejected(self):
        for evidence in ('date', 'report heading', 'column rule', 'isolated heading', 'following page'):
            with self.subTest(evidence=evidence):
                self.generate()
                with fitz.open(self.source) as doc:
                    page_number = -1 if evidence == 'following page' else 1
                    page = doc.new_page(pno=page_number, width=842, height=595)
                    explanation = '' if evidence == 'isolated heading' else 'adatait a kérelem alapján jelenítjük meg.'
                    add_employer_notice(page, explanation)
                    if evidence == 'date':
                        page.insert_text((60, 325), '2001.02.03.', fontsize=9)
                    elif evidence == 'report heading':
                        page.insert_text((60, 260), 'KIMUTATÁS', fontsize=9)
                    elif evidence == 'column rule':
                        page.draw_line((400, 275), (400, 345))
                    doc.saveIncr()
                result = self.run_tool('JÓVÁHAGYOM')
                self.assertNotEqual(result.returncode, 0, result.stdout + result.stderr)
                self.assertIn('[uncertain employer column]', result.stdout)
                self.assertFalse(self.output.exists())

    def test_cancel_and_no_overwrite(self):
        self.generate()
        r = self.run_tool('NEM')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('ELŐNÉZET', r.stdout)
        self.assertEqual(r.stderr, '')
        self.assertFalse(self.output.exists())
        self.output.write_bytes(b'keep')
        self.assertNotEqual(self.run_tool('JÓVÁHAGYOM').returncode, 0)
        self.assertEqual(self.output.read_bytes(), b'keep')

    def test_preview_launched_before_approval_and_exact_bytes_saved(self):
        self.generate(sensitive=True)
        anonymizer = load_anonymizer()
        original = self.source.read_bytes()
        opened = []

        def launch(path, viewer):
            self.assertIsNone(viewer)
            self.assertNotEqual(path, self.source)
            self.assertFalse(self.output.exists())
            data = path.read_bytes()
            with fitz.open(path) as doc:
                self.assertNotIn(SECRET, '\n'.join(page.get_text() for page in doc))
            opened.append((path, data))
            return True

        def approve(prompt):
            self.assertIn('JÓVÁHAGYOM', prompt)
            self.assertEqual(len(opened), 1)
            self.assertTrue(opened[0][0].is_file())
            self.assertFalse(self.output.exists())
            return 'JÓVÁHAGYOM'

        with (
            patch.object(sys, 'argv', ['anonymize-pdf.py', str(self.source), str(self.output)]),
            patch.object(sys.stdin, 'isatty', return_value=True),
            patch.object(anonymizer, 'open_preview', side_effect=launch),
            patch('builtins.input', side_effect=approve),
            redirect_stdout(StringIO()),
        ):
            self.assertEqual(anonymizer.main(), 0)
        self.assertEqual(self.output.read_bytes(), opened[0][1])
        self.assertFalse(opened[0][0].exists())
        self.assertEqual(self.source.read_bytes(), original)

    def test_preview_failure_and_manual_mode_allow_safe_cancellation(self):
        self.generate()
        anonymizer = load_anonymizer()
        for options in ([], ['--manual-preview']):
            with self.subTest(options=options):
                output = StringIO()
                with (
                    patch.object(sys, 'argv', ['anonymize-pdf.py', *options, str(self.source), str(self.output)]),
                    patch.object(sys.stdin, 'isatty', return_value=True),
                    patch.object(anonymizer, 'open_preview', return_value=False) as launch,
                    patch('builtins.input', return_value='NEM'),
                    redirect_stdout(output),
                ):
                    self.assertEqual(anonymizer.main(), 0)
                self.assertIn('helyi, offline PDF-olvasóban', output.getvalue())
                if options:
                    launch.assert_not_called()
                else:
                    launch.assert_called_once()
                    self.assertIn('automatikus megnyitása nem sikerült', output.getvalue())
                    self.assertFalse(launch.call_args.args[0].exists())
                self.assertFalse(self.output.exists())

    def test_changed_preview_cannot_be_approved(self):
        self.generate()
        anonymizer = load_anonymizer()
        opened = []

        def launch(path, viewer):
            opened.append(path)
            path.write_bytes(b'changed')
            return True

        output = StringIO()
        with (
            patch.object(sys, 'argv', ['anonymize-pdf.py', str(self.source), str(self.output)]),
            patch.object(sys.stdin, 'isatty', return_value=True),
            patch.object(anonymizer, 'open_preview', side_effect=launch),
            patch('builtins.input', return_value='JÓVÁHAGYOM'),
            redirect_stdout(output),
        ):
            self.assertEqual(anonymizer.main(), 1)
        self.assertIn('preview changed', output.getvalue())
        self.assertFalse(self.output.exists())
        self.assertFalse(opened[0].exists())

    def test_preview_launch_uses_local_executable_and_handles_failures(self):
        anonymizer = load_anonymizer()
        preview = self.directory / 'preview with spaces.pdf'
        with (
            patch.object(sys, 'platform', 'linux'),
            patch.dict(os.environ, {'DISPLAY': ':0'}, clear=True),
            patch.object(anonymizer.shutil, 'which', side_effect=lambda name: '/usr/bin/evince' if name == 'evince' else None),
            patch.object(subprocess, 'Popen') as popen,
        ):
            popen.return_value.wait.side_effect = subprocess.TimeoutExpired('evince', .5)
            self.assertTrue(anonymizer.open_preview(preview))
            popen.assert_called_once_with(['/usr/bin/evince', str(preview)], stdin=subprocess.DEVNULL,
                                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            popen.return_value.wait.side_effect = None
            popen.return_value.wait.return_value = 1
            self.assertFalse(anonymizer.open_preview(preview))
            popen.side_effect = OSError('private path')
            self.assertFalse(anonymizer.open_preview(preview))
            self.assertFalse(anonymizer.open_preview(preview, 'missing-reader'))
        with (
            patch.object(sys, 'platform', 'linux'),
            patch.dict(os.environ, {}, clear=True),
            patch.object(anonymizer.shutil, 'which') as which,
        ):
            self.assertIsNone(anonymizer.preview_command(preview))
            which.assert_not_called()
            which.return_value = '/local/trusted-reader'
            self.assertEqual(anonymizer.preview_command(preview, 'trusted-reader'), ['/local/trusted-reader', str(preview)])

    def test_windows_viewer_priority_and_standard_installations(self):
        anonymizer = load_anonymizer()
        preview = self.directory / 'preview with spaces.pdf'
        local = self.directory / 'Local AppData'
        programs = self.directory / 'Program Files (x86)'
        sumatra = local / 'SumatraPDF' / 'SumatraPDF.exe'
        edge = programs / 'Microsoft' / 'Edge' / 'Application' / 'msedge.exe'
        for executable in (sumatra, edge):
            executable.parent.mkdir(parents=True)
            executable.touch()
        with (
            patch.object(sys, 'platform', 'win32'),
            patch.dict(os.environ, {'LOCALAPPDATA': str(local), 'ProgramFiles(x86)': str(programs)}, clear=True),
            patch.object(anonymizer.shutil, 'which', side_effect=lambda name: '/local/custom.exe' if name == 'custom.exe' else None),
        ):
            self.assertEqual(anonymizer.preview_command(preview, 'custom.exe'), ['/local/custom.exe', str(preview)])
            self.assertIsNone(anonymizer.preview_command(preview, 'missing.exe'))
            self.assertEqual(anonymizer.preview_command(preview), [str(sumatra), str(preview)])
            sumatra.unlink()
            self.assertEqual(anonymizer.preview_command(preview), [str(edge), '--inprivate', '--no-first-run', str(preview)])
            edge.unlink()
            self.assertIsNone(anonymizer.preview_command(preview))

    def test_windows_edge_path_fallback_and_local_launch(self):
        anonymizer = load_anonymizer()
        preview = self.directory / 'preview with spaces.pdf'
        edge = str(self.directory / 'msedge.exe')
        output = StringIO()
        with (
            patch.object(sys, 'platform', 'win32'),
            patch.dict(os.environ, {}, clear=True),
            patch.object(anonymizer.shutil, 'which', side_effect=lambda name: edge if name == 'msedge.exe' else None),
            patch.object(subprocess, 'Popen') as popen,
            redirect_stdout(output),
        ):
            popen.return_value.wait.side_effect = subprocess.TimeoutExpired('msedge', .5)
            self.assertTrue(anonymizer.open_preview(preview))
            popen.assert_called_once_with([edge, '--inprivate', '--no-first-run', str(preview)], stdin=subprocess.DEVNULL,
                                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            self.assertIn('nem garantáltan offline', output.getvalue())
            popen.side_effect = OSError('private path')
            self.assertFalse(anonymizer.open_preview(preview))

    def test_preview_cleanup_retries_transient_file_lock(self):
        anonymizer = load_anonymizer()
        remove = anonymizer.shutil.rmtree
        attempts = []

        def cleanup(path):
            attempts.append(path)
            if len(attempts) == 1:
                raise PermissionError('locked')
            remove(path)

        with (
            patch.object(anonymizer.shutil, 'rmtree', side_effect=cleanup),
            patch.object(anonymizer.time, 'sleep') as sleep,
        ):
            with anonymizer.preview_directory() as directory:
                self.addCleanup(remove, directory, ignore_errors=True)
                (directory / 'preview.pdf').write_bytes(b'invented')
            self.assertFalse(directory.exists())
            self.assertEqual(len(attempts), 2)
            sleep.assert_called_once_with(.25)

    def test_persistent_preview_lock_prevents_publishing_and_reports_cleanup(self):
        self.generate()
        anonymizer = load_anonymizer()
        original = self.source.read_bytes()
        opened = []
        remove = anonymizer.shutil.rmtree
        output = StringIO()

        def launch(path, viewer):
            opened.append(path)
            self.addCleanup(remove, path.parent)
            return True

        with (
            patch.object(sys, 'argv', ['anonymize-pdf.py', str(self.source), str(self.output)]),
            patch.object(sys.stdin, 'isatty', return_value=True),
            patch.object(anonymizer, 'open_preview', side_effect=launch),
            patch.object(anonymizer.shutil, 'rmtree', side_effect=PermissionError('locked')) as cleanup,
            patch.object(anonymizer.time, 'sleep'),
            patch('builtins.input', return_value='JÓVÁHAGYOM'),
            redirect_stdout(output),
        ):
            self.assertEqual(anonymizer.main(), 1)
        self.assertEqual(cleanup.call_count, 5)
        self.assertFalse(self.output.exists())
        self.assertEqual(self.source.read_bytes(), original)
        self.assertTrue(opened[0].is_file())
        self.assertIn('törölje kézzel ezt a mappát', output.getvalue())
        self.assertIn(str(opened[0].parent), output.getvalue())

    def test_terminal_progress_precedes_review(self):
        self.generate(sensitive=True)
        anonymizer = load_anonymizer()
        terminal = StringIO()
        output = StringIO()
        with (
            patch.object(sys, 'argv', ['anonymize-pdf.py', str(self.source), str(self.output)]),
            patch.object(terminal, 'isatty', return_value=True),
            patch('builtins.input', return_value='NEM'),
            redirect_stderr(terminal),
            redirect_stdout(output),
        ):
            self.assertEqual(anonymizer.main(), 0, output.getvalue() + terminal.getvalue())
        progress = terminal.getvalue()
        stages = [
            'Táblázatok ellenőrzése',
            'Táblázatoldalak kitakarása',
            'Előnézet összeállítása',
            'Előnézet ellenőrzése',
            'Számítási adatok összehasonlítása',
        ]
        positions = [progress.index(stage) for stage in stages]
        self.assertEqual(positions, sorted(positions))
        self.assertRegex(progress, r'Táblázatoldalak kitakarása:\s+100%')
        self.assertRegex(progress, r'Előnézet ellenőrzése:\s+100%')
        self.assertNotIn(SECRET, progress)
        self.assertNotIn(self.source.name, progress)
        self.assertIn('ELŐNÉZET', output.getvalue())
        self.assertFalse(self.output.exists())

    def test_wrapped_header_below_date_heading_is_not_a_body_cell(self):
        self.generate()
        with fitz.open(self.source) as doc:
            # Header ends at y=146, but the date headings have baseline y=135.
            # A late line of the recognised-days heading is still a label.
            doc[1].insert_text((410, 142), 'száma', fontsize=5)
            doc.saveIncr()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            self.assertEqual(before[1].search_for('száma'), after[1].search_for('száma'))

    def test_proportional_role_run_preserves_original_glyphs(self):
        self.generate()
        label = 'WWWW ( iiiiiiiiii)'
        with fitz.open(self.source) as doc:
            # Uneven letter widths put the middle token far from the
            # position estimated by splitting the run by character count.
            doc[1].insert_text((305, 172), label, fontsize=7)
            doc.saveIncr()
        self.assert_verified(self.run_tool('JÓVÁHAGYOM', debug=True))
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            original = before[1].search_for(label)
            self.assertTrue(original)
            self.assertEqual(original, after[1].search_for(label))
            self.assertNotIn('Minta A', after[1].get_text())

    def test_glyph_layout_tolerates_only_sub_millipoint_drift(self):
        module = load_anonymizer()
        glyph = {'c': 'W', 'font': 'Synthetic', 'size': 8,
                 'origin': (100.00499, 80), 'bbox': (100.00499, 72, 108, 82)}
        expected = module.fingerprint([glyph])
        rewritten = {**glyph, 'origin': (100.00502, 80), 'bbox': (100.00502, 72, 108, 82)}
        self.assertTrue(module.glyph_layout_matches(expected, [rewritten]))
        self.assertFalse(module.glyph_layout_matches(expected, [{**rewritten, 'origin': (100.007, 80)}]))
        self.assertFalse(module.glyph_layout_matches(expected, [{**rewritten, 'font': 'Different'}]))
        self.assertFalse(module.glyph_layout_matches(expected, [rewritten, rewritten]))

    def test_merged_insurance_dates_preserve_original_glyphs(self):
        self.generate('--merged-insurance-dates')
        self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            for date in ('2006.01.01.', '2006.12.31.'):
                self.assertEqual(before[1].search_for(date), after[1].search_for(date))
            self.assertNotIn('WWWWWW', after[1].get_text())

    def test_unknown_headers_and_noncalculation_columns_are_preserved(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc[1].insert_text((470, 140), 'Ismeretlen', fontsize=5)
            doc[1].insert_text((565, 170), 'Peldaszoveg', fontsize=5)
            doc.saveIncr()
        result = self.run_tool('JÓVÁHAGYOM')
        self.assert_verified(result)
        self.assertIn('ismeretlen', result.stdout)
        self.assertNotIn('peldaszoveg', result.stdout.casefold())
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            for word in ('Ismeretlen', 'Peldaszoveg', 'Keszonos'):
                self.assertTrue(before[1].search_for(word))
                self.assertEqual(before[1].search_for(word), after[1].search_for(word))
            self.assertEqual([w[:5] for w in before[1].get_text('words') if w[4] in ('N', '0')],
                             [w[:5] for w in after[1].get_text('words') if w[4] in ('N', '0')])
            self.assertNotIn('Minta A', after[1].get_text())

    def test_unrecognised_semantic_header_does_not_prevent_redaction(self):
        self.generate()
        with fitz.open(self.source) as doc:
            page = doc[1]
            for rect in page.search_for('Figyelembe'):
                page.add_redact_annot(rect, fill=False)
            page.apply_redactions(images=0, graphics=0)
            page.insert_text((397, 120), 'Másik', fontsize=7)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('számítási egyezés nem igazolt', r.stdout)
        self.assertIn('másik', r.stdout)
        with fitz.open(self.output) as doc:
            self.assertIn('Másik', doc[1].get_text())
            self.assertNotIn('Minta A', doc[1].get_text())

    def test_employer_boundary_crossing_is_rejected(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc[1].insert_text((290, 173), SECRET, fontsize=7)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', raw_debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[uncertain employer boundary]', r.stdout)
        self.assertIn('Traceback (most recent call last):', r.stderr)
        self.assertFalse(self.output.exists())

    def test_missing_header_separator_is_rejected(self):
        self.generate()
        with fitz.open(self.source) as doc:
            page = doc[1]
            xref, = page.get_contents()
            stream = doc.xref_stream(xref)
            rule = b'n 40 449 m 815 449 l S'
            self.assertIn(rule, stream)
            doc.update_stream(xref, stream.replace(rule, b'', 1))
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[uncertain table geometry]', r.stdout)
        self.assertFalse(self.output.exists())

    def test_known_header_identifier_in_retained_cell_is_rejected(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc[3].insert_text((40, 20), 'Ügyszám: 3600000', fontsize=7)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[identifier remains]', r.stdout)
        self.assertNotIn('3600000', r.stdout + r.stderr)
        self.assertFalse(self.output.exists())

    def test_invalid_input_fails_without_final_copy(self):
        self.source.write_bytes(SECRET.encode())
        r = self.run_tool('JÓVÁHAGYOM')
        self.assertNotEqual(r.returncode, 0)
        self.assertFalse(self.output.exists())
        self.assertNotIn(SECRET, r.stdout + r.stderr)


if __name__ == '__main__':
    unittest.main()
