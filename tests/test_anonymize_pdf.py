"""Optional integration tests; all records and identifiers are invented."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import pymupdf as fitz

ROOT = Path(__file__).resolve().parents[1]
SECRET = 'FICTIONALIDENTIFIER'


def load_anonymizer():
    spec = importlib.util.spec_from_file_location('anonymize_pdf', ROOT / 'scripts/anonymize-pdf.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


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

    def test_cancel_and_no_overwrite(self):
        self.generate()
        r = self.run_tool('NEM')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('ELŐNÉZET', r.stdout)
        self.assertFalse(self.output.exists())
        self.output.write_bytes(b'keep')
        self.assertNotEqual(self.run_tool('JÓVÁHAGYOM').returncode, 0)
        self.assertEqual(self.output.read_bytes(), b'keep')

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

    def test_role_run_must_fit_physical_cell(self):
        module = load_anonymizer()
        with fitz.open() as doc:
            page = doc.new_page()
            page.insert_text((40, 80), 'Fictional role', fontsize=8)
            role = {'text': 'Fictional role', 'x': 40, 'y': 80, 'roleCell': [39, 95]}
            _, selected = module.selected_glyphs(page, [role])
            self.assertEqual(len(selected), len('Fictionalrole'))
            with self.assertRaisesRegex(module.GlyphMappingError, 'glyph mapping') as error:
                module.selected_glyphs(page, [{**role, 'roleCell': [39, 70]}], source_page=4)
            self.assertEqual(error.exception.details, 'page=4 x=40.00 y=80.00 reason=no-match')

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
        # Only synthetic input: inspect the plan to prove this actually
        # exercises PDF.js merging rather than the ordinary separate cells.
        plan = json.loads(subprocess.check_output(
            ['node', 'scripts/pdf-deidentify.mjs', 'plan', str(self.source)], cwd=ROOT, timeout=30))
        dates = [r for p in plan['pages'] for r in p['runs'] if 'dateCell' in r]
        self.assertEqual(len(dates), 2)
        self.assertTrue(all(r['x'] + r['width'] > r['dateCell'][1] + 2 for r in dates))
        self.assert_verified(self.run_tool('JÓVÁHAGYOM'))
        with fitz.open(self.source) as before, fitz.open(self.output) as after:
            for r in dates:
                self.assertEqual(before[1].search_for(r['text']), after[1].search_for(r['text']))
            self.assertNotIn('WWWWWW', after[1].get_text())

    def test_merged_date_physical_boundary_is_required(self):
        self.generate('--merged-insurance-dates')
        module = load_anonymizer()
        with fitz.open(self.source) as doc:
            date = {'text': '2006.01.01.', 'x': 91.5, 'y': 164, 'width': 64, 'dateCell': [90, 145]}
            _, selected = module.selected_glyphs(doc[1], [date])
            self.assertEqual(len(selected), len(date['text']))
            # Even a correct date string must not survive if the actual glyphs
            # cross the selected cell edge.
            with self.assertRaisesRegex(ValueError, 'glyph mapping'):
                module.selected_glyphs(doc[1], [{**date, 'dateCell': [90, 140]}])

    def test_header_word_in_numeric_body_is_still_rejected(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc[1].insert_text((410, 173), 'száma', fontsize=3)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('reason=numeric-format', r.stderr)
        self.assertFalse(self.output.exists())

    def test_debug_numeric_format_reports_location_without_text(self):
        self.generate()
        with fitz.open(self.source) as doc:
            # Additional text in a recognised-days cell, on a separate baseline.
            doc[1].insert_text((410, 173), SECRET, fontsize=3)
            doc.saveIncr()
        normal = self.run_tool('JÓVÁHAGYOM')
        self.assertIn('[unexpected numeric text]', normal.stdout)
        self.assertNotIn('[debug]', normal.stderr)
        r = self.run_tool('JÓVÁHAGYOM', debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('page=2 table=insurance column=6 x=410 y=173 reason=numeric-format', r.stderr)
        self.assertIn('pdf-deidentify.mjs:', r.stderr)
        self.assertIn('anonymize-pdf.py:', r.stderr)
        self.assertNotIn(SECRET, r.stdout + r.stderr)
        self.assertNotIn(str(self.source), r.stdout + r.stderr)
        self.assertFalse(self.output.exists())

    def test_raw_debug_prints_full_tracebacks_and_offending_token(self):
        self.generate()
        with fitz.open(self.source) as doc:
            doc[1].insert_text((410, 173), SECRET, fontsize=3)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', raw_debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('Traceback (most recent call last):', r.stderr)
        self.assertIn('subprocess.CalledProcessError', r.stderr)
        self.assertIn('Error: unexpected numeric text', r.stderr)
        self.assertIn('Private PDF debug token "'+SECRET+'"', r.stderr)
        self.assertIn('numeric-format', r.stderr)
        self.assertFalse(self.output.exists())

    def test_debug_identifier_match_is_distinct_and_value_free(self):
        self.generate()
        with fitz.open(self.source) as doc:
            # Synthetic header case number coincides with a synthetic wage.
            doc[3].insert_text((40, 20), 'Ügyszám: 3600000', fontsize=7)
            doc.saveIncr()
        r = self.run_tool('JÓVÁHAGYOM', debug=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('[unexpected numeric text]', r.stdout)
        self.assertIn('table=earnings column=7', r.stderr)
        self.assertIn('reason=identifier-match', r.stderr)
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
