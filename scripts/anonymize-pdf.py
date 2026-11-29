#!/usr/bin/env python3
"""Experimental local de-identification preview; not an anonymity guarantee."""
import argparse
from collections import Counter
import unicodedata
import hashlib
import json
import os
import re
from pathlib import Path
import subprocess
import tempfile
import sys
import traceback

try:
    import pymupdf as fitz
except ImportError:
    fitz = None

ROOT = Path(__file__).resolve().parent.parent


def helper(mode, *paths, debug=False, raw_debug=False):
    result = subprocess.run(['node', str(ROOT / 'scripts/pdf-deidentify.mjs'), mode,
                             *(str(p) for p in paths), *(['--debug-raw'] if raw_debug else ['--debug'] if debug else [])], cwd=ROOT, capture_output=True,
                            timeout=120, check=True)
    return result.stdout


def glyphs(page):
    # Use original glyph positions, not replacement text boxes. The two PDF
    # engines must agree on every selected token before anything can be saved.
    return [{**c, 'font': span['font'], 'size': span['size']} for block in page.get_text('rawdict', clip=fitz.INFINITE_RECT(), flags=fitz.TEXTFLAGS_RAWDICT & ~fitz.TEXT_PRESERVE_IMAGES)['blocks']
            if block['type'] == 0 for line in block['lines'] for span in line['spans']
            for c in span['chars'] if not c['c'].isspace()]


class GlyphMappingError(ValueError):
    def __init__(self, source_page, run, reason):
        super().__init__('glyph mapping')
        self.details = (f'page={source_page} x={run["x"]:.2f} y={run["y"]:.2f} '
                        f'reason={reason}')


def selected_glyphs(page, runs, source_page=None):
    chars = glyphs(page)
    selected = set()
    for r in runs:
        cell = r.get('dateCell', r.get('roleCell'))
        line = sorted((i for i, c in enumerate(chars) if abs(c['origin'][1] - r['y']) < .8),
                      key=lambda i: chars[i]['origin'][0])
        expected = unicodedata.normalize('NFC', ''.join(r['text'].split()))
        matches = []
        for start, i in enumerate(line):
            if 'dateCell' not in r and abs(chars[i]['origin'][0] - r['x']) > 5:
                continue
            indices = line[start:start+len(expected)]
            actual = unicodedata.normalize('NFC', ''.join(chars[j]['c'] for j in indices))
            if actual != expected:
                continue
            if cell is not None:
                # PDF.js may merge the two dates and employer into one run.
                # Check physical cell ownership for those dates and for the
                # complete role-only runs matched at their original origin.
                left, right = cell
                if not all(left <= chars[j]['bbox'][0] and chars[j]['bbox'][2] <= right
                           for j in indices):
                    continue
            matches.append(indices)
        if len(matches) != 1:
            reason = 'ambiguous-match' if matches else 'no-match'
            raise GlyphMappingError(source_page or page.number + 1, r, reason)
        indices = matches[0]
        if selected.intersection(indices):
            raise GlyphMappingError(source_page or page.number + 1, r, 'overlapping-match')
        selected.update(indices)
    return chars, selected


def fingerprint(chars):
    return Counter((c['c'], c['font'], c['size'], *c['origin'], *c['bbox']) for c in chars)


def glyph_layout_matches(expected, chars):
    actual = fingerprint(chars)
    unmatched = actual - expected
    for glyph in (expected - actual).elements():
        # Rewriting a content stream can introduce sub-millipoint differences
        # in text positions. Compare distances so crossing a rounding boundary
        # cannot turn insignificant drift into a layout change.
        matches = [other for other in unmatched if other[:2] == glyph[:2]
                   and all(abs(a - b) <= .001 for a, b in zip(glyph[2:], other[2:]))]
        if len(matches) != 1:
            return False
        match = matches[0]
        unmatched[match] -= 1
        if not unmatched[match]:
            del unmatched[match]
    return not unmatched


def standard_text(page):
    # Bold appearance can be produced by filling and then stroking the same
    # glyphs. Allow that consecutive pair of paints with identical glyphs.
    fills = set()
    for span in page.get_texttrace():
        if span['opacity'] != 1:
            return False
        glyphs = (span['font'], span['size'], span['color'], span['chars'])
        seq = span['seqno']
        if span['type'] == 0:
            fills.add((seq, glyphs))
        elif span['type'] != 1 or (seq - 1, glyphs) not in fills:
            return False
    return True


def drawings_with_context(page):
    # The extended API reports each clip/group before its descendants.
    context = []
    for drawing in page.get_drawings(extended=True):
        while context and context[-1]['level'] >= drawing['level']:
            context.pop()
        if drawing['type'] in ('clip', 'group'):
            context.append(drawing)
        else:
            yield drawing, tuple(context)


def drawing_state(drawing, context):
    return tuple({k: v for k, v in item.items() if k not in ('seqno', 'level')}
                 for item in (*context, drawing))


def drawing_fingerprint(page):
    return [drawing_state(drawing, context) for drawing, context in drawings_with_context(page)]


class VectorContentError(ValueError):
    def __init__(self, source_page, drawing, top, bottom):
        super().__init__('non-table vector content')
        box = drawing['rect']
        self.details = (f'page={source_page} type={drawing["type"]} '
                        f'items={dict(Counter(item[0] for item in drawing["items"]))} '
                        f'bbox={tuple(round(n, 2) for n in box)} '
                        f'stroke_width={drawing.get("width")} '
                        f'table_band=({top:.2f}, {bottom:.2f})')
        if drawing['type'] == 'f':
            fill = {(0.0, 0.0, 0.0): 'black', (1.0, 1.0, 1.0): 'white'}.get(drawing.get('fill'), 'other')
            self.details += (f' fill={fill} opaque={drawing.get("fill_opacity") == 1}'
                             f' rectangle={rectangle_path(drawing["items"]) == box}')


def four_edge_loop(items):
    if len(items) != 4 or any(item[0] != 'l' for item in items):
        return None
    if any(item[2] != items[(i + 1) % 4][1] for i, item in enumerate(items)):
        return None
    return [item[1] for item in items]


def rectangle_path(items):
    # PDF producers can encode a rectangle as a single operator or as edges.
    if len(items) == 1 and items[0][0] == 're':
        rect = items[0][1]
    else:
        if len(items) == 1 and items[0][0] == 'qu':
            quad = items[0][1]
            points = [quad.ul, quad.ur, quad.lr, quad.ll]
        else:
            points = four_edge_loop(items)
        if points is None:
            return None
        xs, ys = zip(*(tuple(p) for p in points))
        rect = fitz.Rect(min(xs), min(ys), max(xs), max(ys))
        corners = {tuple(p) for p in (rect.tl, rect.tr, rect.bl, rect.br)}
        if {tuple(p) for p in points} != corners or any(
                (a.x == b.x) == (a.y == b.y) for a, b in zip(points, points[1:] + points[:1])):
            return None
    return rect if rect.is_valid and not rect.is_empty and not rect.is_infinite else None


def mitered_rule_path(drawing):
    points = four_edge_loop(drawing['items'])
    if points is None:
        return False
    box = drawing['rect']
    # Express each point as (across the rule, along the rule).
    sides = [(p.y, p.x) for p in points] if box.width > box.height else [(p.x, p.y) for p in points]
    for offset in (0, 1):
        a, b, c, d = sides[offset:] + sides[:offset]
        if a[0] != b[0] or c[0] != d[0] or a[0] == c[0]:
            continue
        # Opposite sides run in opposite directions around a simple loop.
        # At each end the axial offset can be at most the rule thickness.
        # Allow sub-millipoint rounding in the PDF coordinate conversion.
        thickness = abs(a[0] - c[0])
        return ((b[1] - a[1]) * (c[1] - d[1]) > 0
                and max(abs(a[1] - d[1]), abs(b[1] - c[1])) <= thickness + .001)
    return False


def table_rule(drawing, unit):
    # The PDF.js border extractor accepts thin filled rectangles as well as
    # stroked lines. Retain the original path, not a reconstructed equivalent.
    if drawing['type'] == 's':
        return all(item[0] == 'l' and (abs(item[1].x-item[2].x) <= .05
                                      or abs(item[1].y-item[2].y) <= .05)
                   for item in drawing['items'])
    if (drawing['type'] != 'f' or drawing.get('fill_opacity') != 1
            or drawing.get('fill') != (0.0, 0.0, 0.0)):
        return False
    rect = drawing['rect']
    return (rect.is_valid and not rect.is_infinite
            and 0 < min(rect.width, rect.height) <= 1.8 * unit
            and max(rect.width, rect.height) >= 8 * unit
            and (rectangle_path(drawing['items']) == rect or mitered_rule_path(drawing)))


def white_background_rectangle(drawing):
    # Some report generators paint the complete table background as an
    # opaque white rectangle, even across a header/continuation boundary.
    return (drawing['type'] == 'f' and drawing.get('fill') == (1.0, 1.0, 1.0)
            and drawing.get('fill_opacity') == 1 and drawing.get('color') is None
            and rectangle_path(drawing['items']) == drawing['rect'])


def rectangular_clip(context):
    clip = fitz.INFINITE_RECT()
    for item in context:
        rect = rectangle_path(item['items']) if item['type'] == 'clip' else None
        if rect is None:
            raise ValueError('complex graphics')
        clip &= rect
    return clip


def remove_margin_graphics(page, top, bottom, source_page):
    """Remove complete decorations outside the ruled table band only."""
    if page.get_xobjects() or page.get_oc_items():
        raise ValueError('unsupported form or layer')
    boxes = page.get_bboxlog()
    regions = [fitz.Rect(), fitz.Rect()]
    grid = []

    def outside(box):
        return (box.y1 < top - 2 or box.y0 > bottom + 2)

    def remove(box, padding=.1):
        # Paint bounds include the stroke width, unlike a bare path rect.
        # Never let a graphics redaction touch the protected table band.
        box = fitz.Rect(box) + (-padding, -padding, padding, padding)
        if box.is_empty or box.is_infinite or not outside(box):
            raise ValueError('graphics intersects table')
        margin = 0 if box.y1 < top else 1
        regions[margin] |= box

    for kind, bbox in boxes:
        if kind == 'fill-image':
            remove(fitz.Rect(bbox))
        elif kind not in ('fill-text', 'stroke-text', 'ignore-text', 'fill-path', 'stroke-path'):
            raise ValueError('complex graphics')
    for drawing, context in drawings_with_context(page):
        box = drawing['rect']
        rule = table_rule(drawing, page.rect.width / 842)
        if not outside(box) and context and rule and drawing['type'] == 'f':
            # A generator may draw the full ruled grid and crop it at a page
            # break. Keep the original paths and rectangular clip together.
            clip = rectangular_clip(context)
            visible = box & clip
            if not outside(clip) and (visible.is_empty or
                                      top - 2 <= visible.y0 <= visible.y1 <= bottom + 2):
                grid.append(drawing_state(drawing, context))
                continue
        if outside(box):
            # For a filled-and-stroked path, include both paint operations.
            seq = drawing['seqno']
            kind, bounds = boxes[seq]
            paint = fitz.Rect(bounds)
            if drawing['type'] == 'fs':
                # PyMuPDF may report either operation's sequence number.
                other = seq + 1 if kind == 'fill-path' else seq - 1
                other_kind = 'stroke-path' if kind == 'fill-path' else 'fill-path'
                if kind not in ('fill-path', 'stroke-path') or not (0 <= other < len(boxes)) or boxes[other][0] != other_kind:
                    raise ValueError('complex graphics')
                paint |= fitz.Rect(boxes[other][1])
            elif kind != {'s': 'stroke-path', 'f': 'fill-path'}.get(drawing['type']):
                raise ValueError('complex graphics')
            # Leave clearance around the paint bounds for the coverage test.
            remove(paint | box, padding=1)
            continue
        if not white_background_rectangle(drawing) and (
                box.y0 < top-2 or box.y1 > bottom+2
                or not rule):
            raise VectorContentError(source_page, drawing, top, bottom)
        rectangular_clip(context)
        grid.append(drawing_state(drawing, context))
    regions = [box for box in regions if not box.is_empty]
    if regions:
        for box in regions:
            page.add_redact_annot(box, fill=False, cross_out=False)
        # Each target path has a region covering its full paint bounds.
        # Require coverage so a region can overlap a retained background
        # without deleting it. Leave glyphs for the separate text pass.
        page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_REMOVE,
                              graphics=fitz.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED,
                              text=fitz.PDF_REDACT_TEXT_NONE)
        page.clean_contents(sanitize=True)
    if (page.get_images(full=True) or page.get_image_info() or page.get_xobjects()
            or page.get_oc_items() or any(kind in ('fill-image', 'fill-shade') for kind, _ in page.get_bboxlog())):
        raise ValueError('unexpected retained graphics')
    if drawing_fingerprint(page) != grid:
        raise ValueError('layout changed')
    return grid


def redact(source, plan, target):
    # Copy only table pages; do not copy document-level objects, annotations,
    # links or widgets. Remove graphics confined to the page margins; reject
    # unsupported graphics within the table band.
    expected = []
    with fitz.open(source) as original, fitz.open() as doc:
        if original.needs_pass or original.is_repaired:
            raise ValueError('unsupported PDF')
        summary = doc.new_page(width=842, height=595)
        font = fitz.Font('cjk')
        summary.insert_font(fontname='LocalFont', fontbuffer=font.buffer)
        summary.insert_text((40, 45), 'ADATMENTESÍTETT TESZTMÁSOLAT – NEM HATÓSÁGI IRAT',
                            fontsize=11, fontname='LocalFont')
        if len(plan['statements']) > 25:
            raise ValueError('too many statements')
        for i, s in enumerate(plan['statements']):
            a, b = (s[k].replace('-', '.') + '.' for k in ('start', 'end'))
            summary.insert_text((40, 75 + i * 18),
                                f'A {a} és {b} dátum közötti időszakra vonatkozóan Ön összesen '
                                f'{s["years"]} év {s["days"]} nap nyugdíjjogosultság elbírálásához '
                                'figyelembe vehető szolgálati idővel', fontsize=8, fontname='LocalFont')
        for data in plan['pages']:
            n = data['page'] - 1
            doc.insert_pdf(original, from_page=n, to_page=n, links=False, annots=False, widgets=False)
            page = doc[-1]
            if page.rotation:
                raise ValueError('complex graphics')
            if abs(page.rect.width-data['width']) > .1 or abs(page.rect.height-data['height']) > .1:
                raise ValueError('page geometry')
            # Only ordinary table rules and plain white backgrounds are accepted.
            # Extra insurance columns
            # may extend past the parser's semantic columns; preserve their grid.
            if not data['horizontal'] or not data['vertical']:
                raise ValueError('missing grid')
            top = min(r['top'] for r in data['vertical'])
            bottom = max(r['bottom'] for r in data['vertical'])
            chars, keep = selected_glyphs(page, data['runs'], data['page'])
            text_before = fingerprint(chars[i] for i in keep)
            grid = remove_margin_graphics(page, top, bottom, data['page'])
            chars, keep = selected_glyphs(page, data['runs'], data['page'])
            if not glyph_layout_matches(text_before, (chars[i] for i in keep)):
                raise ValueError('layout changed')
            expected.append((text_before, grid))
            for i, c in enumerate(chars):
                if i in keep:
                    continue
                rect = fitz.Rect(c['bbox'])
                if rect.is_empty or rect.is_infinite:
                    raise ValueError('invalid glyph geometry')
                # Small interior rectangle removes the entire glyph without
                # touching neighbouring glyphs or any table rules.
                x = (rect.x0 + rect.x1) / 2
                y = min(rect.y1-.1, max(rect.y0+.1, c['origin'][1] - .5))
                page.add_redact_annot(fitz.Rect(x-.05, y-.05, x+.05, y+.05), fill=False, cross_out=False)
            page.apply_redactions(images=0, graphics=0, text=0)
            page.clean_contents(sanitize=True)
        doc.scrub(attached_files=True, embedded_files=True, hidden_text=True,
                  javascript=True, metadata=True, remove_links=True, thumbnails=True, xml_metadata=True)
        doc.set_metadata({})
        doc.set_toc([])
        doc.save(target, garbage=4, deflate=True, clean=True, incremental=False)
    # Reopen the rewritten PDF. Verify all remaining non-space glyphs, not just
    # parser fields, and fail if redaction removed or moved any selected text.
    with fitz.open(target) as doc:
        if (doc.embfile_names() or doc.get_toc() or doc.get_xml_metadata()
                or any(doc.xref_get_key(xref, 'Subtype') == ('name', '/Image')
                       for xref in range(1, doc.xref_length()))):
            raise ValueError('unexpected document content')
        for page, data, (text_before, grid_before) in zip(list(doc)[1:], plan['pages'], expected, strict=True):
            chars, keep = selected_glyphs(page, data['runs'], data['page'])
            if len(chars) != len(keep) or page.get_images() or page.get_image_info() or page.get_xobjects() or page.get_oc_items() or list(page.annots() or []) or page.get_links():
                raise ValueError('unexpected retained content')
            if not glyph_layout_matches(text_before, chars) or drawing_fingerprint(page) != grid_before:
                raise ValueError('layout changed')
            if not standard_text(page):
                raise ValueError('nonstandard text')


def debug_trace(error):
    # Raw exception messages and subprocess arguments may contain private data.
    print(f'[debug] Python exception: {type(error).__name__}', file=sys.stderr)
    for frame in traceback.extract_tb(error.__traceback__):
        if Path(frame.filename).resolve() == Path(__file__).resolve():
            print(f'[debug]   anonymize-pdf.py:{frame.lineno} in {frame.name}', file=sys.stderr)


def debug_helper(stderr):
    # Treat subprocess stderr as untrusted. Forward only bounded fields.
    for line in (stderr or b'').decode('utf-8', errors='replace').splitlines():
        frame = re.fullmatch(r'Private PDF debug frame (\d{1,5}):(\d{1,5})', line)
        if frame:
            print(f'[debug]   pdf-deidentify.mjs:{frame[1]}:{frame[2]}', file=sys.stderr)
        if not line.startswith('Private PDF debug cell '):
            continue
        try:
            cell = json.loads(line.removeprefix('Private PDF debug cell '))
            if not isinstance(cell, dict) or set(cell) != {'page', 'table', 'column', 'x', 'y', 'reason'}:
                continue
            if (cell['table'] not in ('insurance', 'earnings') or
                    cell['reason'] not in ('boundary', 'source-boundary', 'role-format', 'numeric-format', 'identifier-match')):
                continue
            if not all(type(cell[k]) is int and lo <= cell[k] <= hi
                       for k, lo, hi in (('page', 1, 100), ('column', 0, 12), ('x', -2000, 2000), ('y', -2000, 2000))):
                continue
            print(f'[debug] page={cell["page"]} table={cell["table"]} column={cell["column"] + 1} '
                  f'x={cell["x"]} y={cell["y"]} reason={cell["reason"]}', file=sys.stderr)
        except (ValueError, TypeError):
            continue


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--debug', action='store_true', help='Show local stages and sanitized stack frames (no PDF text).')
    parser.add_argument('--debug-raw', action='store_true', help='Show full local tracebacks, helper stderr and offending PDF text. Do not share output.')
    args = parser.parse_args()
    if args.debug_raw:
        args.debug = True
        print('[debug] Raw local diagnostics may contain private PDF text and paths. Do not share.', file=sys.stderr)

    def report_error(error):
        if args.debug and isinstance(error, GlyphMappingError):
            print(f'[debug] glyph {error.details}', file=sys.stderr)
        if args.debug and isinstance(error, VectorContentError):
            print(f'[debug] vector {error.details}', file=sys.stderr)
        if args.debug_raw:
            if isinstance(error, subprocess.CalledProcessError) and error.stderr:
                print(error.stderr.decode('utf-8', errors='replace'), file=sys.stderr, end='')
            traceback.print_exception(type(error), error, error.__traceback__)
        elif args.debug:
            debug_trace(error)
            if isinstance(error, subprocess.CalledProcessError):
                debug_helper(error.stderr)

    def progress(label):
        if args.debug:
            print(f'[debug] {label}', file=sys.stderr, flush=True)
        return label
    stage = progress('előkészítés')
    if fitz is None:
        print('Előbb futtassa: uv sync --group redact (internetkapcsolattal, PDF nélkül).')
        return 1
    try:
        source, output = args.source.resolve(), args.output.resolve()
        if source == output or output.exists() or not output.parent.is_dir():
            raise ValueError('destination')
        if not (ROOT / 'dist/pdf/registry-layout.js').is_file():
            print('Előbb futtassa: npm run build')
            return 1
        stage = progress('táblázatok ellenőrzése')
        plan = json.loads(helper('plan', source, debug=args.debug, raw_debug=args.debug_raw))
        with tempfile.TemporaryDirectory(prefix='nyugdij-preview-') as tmp:
            preview = Path(tmp) / 'preview.pdf'
            stage = progress('végleges kitakarás')
            redact(source, plan, preview)
            del plan
            stage = progress('számítási adatok összehasonlítása')
            if helper('verify', source, preview, debug=args.debug, raw_debug=args.debug_raw).strip() != b'OK':
                raise ValueError('verification')
            checked = preview.read_bytes()
            digest = hashlib.sha256(checked).digest()
            print('A felismert adatok és a 2026.12.01-i számítási ellenőrzések egyeznek.')
            print('A megtartott táblázatszöveg betűtípusa, helye és a vonalrajz egyezik.')
            print('Nyissa meg ezt az ELŐNÉZETET helyi, offline PDF-olvasóban:')
            print(preview)
            print('Ellenőrizze MINDEN oldalt: név, TAJ, ügyszám, munkáltató, egyéb azonosítók.')
            print('A helyi előnézet átmeneti fájl; ellenőrzés után zárja be az olvasót.')
            print('A dátumok és keresetek megmaradnak; az irat továbbra is azonosítható lehet.')
            print('Ne töltse fel GitHubra vagy külső szolgáltatásba. Zárja be az előnézetet.')
            stage = progress('jóváhagyás')
            if input('Mentéshez írja be: JÓVÁHAGYOM (más válasz: megszakítás): ').strip() != 'JÓVÁHAGYOM':
                print('Megszakítva. Nem készült végleges másolat.')
                return 0
            if hashlib.sha256(preview.read_bytes()).digest() != digest:
                raise ValueError('preview changed')
            stage = progress('mentés')
            # Never overwrite an existing file, including the original.
            fd = os.open(output, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            try:
                with os.fdopen(fd, 'wb') as f:
                    f.write(checked)
            except BaseException:
                output.unlink(missing_ok=True)
                raise
            print('A jóváhagyott helyi tesztmásolat elkészült. Megosztása nem automatikus.')
        return 0
    except subprocess.CalledProcessError as e:
        # Only the helper's fixed, allowlisted diagnostic is displayed. Other
        # stderr (e.g. dependency failures) can include private paths.
        message = re.search(rb'^Private PDF redaction check failed \(([a-z ]{1,60})\)\. No records printed\.$', e.stderr or b'', re.M)
        codes = {'limits', 'rotation or page dimensions', 'unsupported layout',
                 'reconstruction requires ruled columns', 'reconstruction table bounds',
                 'cell boundary', 'role source crosses cell', 'unexpected role text',
                 'unexpected numeric text', 'employer text overlaps role', 'records differ',
                 'review differs', 'estimate differs', 'arguments', 'PDF or dependency error'}
        code = message.group(1).decode('ascii') if message else ''
        print(f'A művelet nem fejeződött be ({stage}).' + (f' [{code}]' if code in codes else ''))
        report_error(e)
        return 1
    except ValueError as e:
        codes = {'destination', 'unsupported PDF', 'too many statements', 'complex graphics',
                 'page geometry', 'missing grid', 'non-table vector content', 'glyph mapping',
                 'graphics intersects table', 'unsupported form or layer', 'unexpected retained graphics',
                 'invalid glyph geometry', 'unexpected document content', 'unexpected retained content',
                 'layout changed', 'nonstandard text', 'verification', 'preview changed'}
        code = str(e) if str(e) in codes else 'invalid input'
        print(f'A művelet nem fejeződött be ({stage}). [{code}]')
        report_error(e)
        return 1
    except (Exception, KeyboardInterrupt) as e:
        # Do not print exception strings, source paths or document contents.
        print(f'A művelet nem fejeződött be ({stage}). Ellenőrizze a helyi beállításokat.')
        report_error(e)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
