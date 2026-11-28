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

try:
    import pymupdf as fitz
except ImportError:
    fitz = None

ROOT = Path(__file__).resolve().parent.parent


def helper(mode, *paths):
    result = subprocess.run(['node', str(ROOT / 'scripts/pdf-deidentify.mjs'), mode,
                             *(str(p) for p in paths)], cwd=ROOT, capture_output=True,
                            timeout=120, check=True)
    return result.stdout


def glyphs(page):
    # Use original glyph positions, not replacement text boxes. The two PDF
    # engines must agree on every selected token before anything can be saved.
    return [{**c, 'font': span['font'], 'size': span['size']} for block in page.get_text('rawdict', clip=fitz.INFINITE_RECT(), flags=fitz.TEXTFLAGS_RAWDICT & ~fitz.TEXT_PRESERVE_IMAGES)['blocks']
            if block['type'] == 0 for line in block['lines'] for span in line['spans']
            for c in span['chars'] if not c['c'].isspace()]


def selected_glyphs(page, runs):
    chars = glyphs(page)
    selected = set()
    for r in runs:
        line = sorted((i for i, c in enumerate(chars) if abs(c['origin'][1] - r['y']) < .8),
                      key=lambda i: chars[i]['origin'][0])
        expected = unicodedata.normalize('NFC', ''.join(r['text'].split()))
        matches = []
        for start, i in enumerate(line):
            if abs(chars[i]['origin'][0] - r['x']) > 5:
                continue
            indices = line[start:start+len(expected)]
            actual = unicodedata.normalize('NFC', ''.join(chars[j]['c'] for j in indices))
            if actual == expected:
                matches.append(indices)
        if len(matches) != 1 or selected.intersection(matches[0]):
            raise ValueError('glyph mapping')
        indices = matches[0]
        selected.update(indices)
    return chars, selected


def fingerprint(chars):
    return Counter((c['c'], c['font'], round(c['size'], 2),
                    tuple(round(n, 2) for n in c['origin']),
                    tuple(round(n, 2) for n in c['bbox'])) for c in chars)


def drawing_fingerprint(page):
    return [{k: v for k, v in d.items() if k != 'seqno'} for d in page.get_drawings()]


def redact(source, plan, target):
    # Copy only table pages; do not copy document-level objects, annotations,
    # links or widgets. Reject complex page graphics rather than guessing which
    # image, form XObject, or vector artwork may carry private information.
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
            if (page.rotation or page.get_images(full=True) or page.get_xobjects()
                    or page.get_image_info() or page.get_oc_items()):
                raise ValueError('complex graphics')
            if abs(page.rect.width-data['width']) > .1 or abs(page.rect.height-data['height']) > .1:
                raise ValueError('page geometry')
            # Only ordinary table rules are accepted. Extra insurance columns
            # may extend past the parser's semantic columns; preserve their grid.
            if not data['horizontal'] or not data['vertical']:
                raise ValueError('missing grid')
            top = min(r['top'] for r in data['vertical'])
            bottom = max(r['bottom'] for r in data['vertical'])
            for drawing in page.get_drawings():
                box = drawing['rect']
                if (drawing['type'] != 's' or box.y0 < top-2 or box.y1 > bottom+2
                        or any(item[0] != 'l' or (abs(item[1].x-item[2].x) > .05
                                                and abs(item[1].y-item[2].y) > .05)
                               for item in drawing['items'])):
                    raise ValueError('non-table vector content')
            chars, keep = selected_glyphs(page, data['runs'])
            expected.append((fingerprint(chars[i] for i in keep), drawing_fingerprint(page)))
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
        if doc.embfile_names() or doc.get_toc() or doc.get_xml_metadata():
            raise ValueError('unexpected document content')
        for page, data, (text_before, grid_before) in zip(list(doc)[1:], plan['pages'], expected, strict=True):
            chars, keep = selected_glyphs(page, data['runs'])
            if len(chars) != len(keep) or page.get_images() or page.get_xobjects() or list(page.annots() or []) or page.get_links():
                raise ValueError('unexpected retained content')
            if fingerprint(chars) != text_before or drawing_fingerprint(page) != grid_before:
                raise ValueError('layout changed')
            if any(s['type'] != 0 or s['opacity'] != 1 for s in page.get_texttrace()):
                raise ValueError('nonstandard text')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    stage = 'előkészítés'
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
        stage = 'táblázatok ellenőrzése'
        plan = json.loads(helper('plan', source))
        with tempfile.TemporaryDirectory(prefix='nyugdij-preview-') as tmp:
            preview = Path(tmp) / 'preview.pdf'
            stage = 'végleges kitakarás'
            redact(source, plan, preview)
            del plan
            stage = 'számítási adatok összehasonlítása'
            if helper('verify', source, preview).strip() != b'OK':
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
            stage = 'jóváhagyás'
            if input('Mentéshez írja be: JÓVÁHAGYOM (más válasz: megszakítás): ').strip() != 'JÓVÁHAGYOM':
                print('Megszakítva. Nem készült végleges másolat.')
                return 0
            if hashlib.sha256(preview.read_bytes()).digest() != digest:
                raise ValueError('preview changed')
            stage = 'mentés'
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
        return 1
    except ValueError as e:
        codes = {'destination', 'unsupported PDF', 'too many statements', 'complex graphics',
                 'page geometry', 'missing grid', 'non-table vector content', 'glyph mapping',
                 'invalid glyph geometry', 'unexpected document content', 'unexpected retained content',
                 'layout changed', 'nonstandard text', 'verification', 'preview changed'}
        code = str(e) if str(e) in codes else 'invalid input'
        print(f'A művelet nem fejeződött be ({stage}). [{code}]')
        return 1
    except (Exception, KeyboardInterrupt):
        # Do not print exception strings, source paths or document contents.
        print(f'A művelet nem fejeződött be ({stage}). Ellenőrizze a helyi beállításokat.')
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
