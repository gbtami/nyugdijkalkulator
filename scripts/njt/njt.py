#!/usr/bin/env python3
"""Offline, development-only NJT version resolver and private source staging."""

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path


LOCAL = Path(__file__).resolve().parents[2] / "docs/legal-sources/local"
LAW = re.compile(r"\d{4}-\d+-\d+-\d+")
BASE_URL = "https://njt.jog.gov.hu/jogszabaly/"
VERSION_URL = re.compile(r"https://njt\.jog\.gov\.hu/jogszabaly/(\d{4}-\d+-\d+-\d+\.\d+)(?![\d.])")


def law_id(value):
    if not isinstance(value, str) or not LAW.fullmatch(value):
        raise ValueError(f"Invalid NJT law identifier: {value!r}")
    return value


def iso_date(value):
    parsed = date.fromisoformat(value)
    if parsed.isoformat() != value:
        raise ValueError(f"Expected YYYY-MM-DD: {value!r}")
    return parsed


def load_index(path):
    raw = json.loads(path.read_text(encoding="utf-8"))
    law = law_id(raw["law"])
    entries = []
    seen = set()
    for item in raw["versions"]:
        version = item["version"]
        if type(version) is not int or version < 1 or version in seen:
            raise ValueError(f"Invalid or duplicate consolidated version: {version!r}")
        seen.add(version)
        start = iso_date(item["from"])
        end = None if item["to"] is None else iso_date(item["to"])
        url = f"{BASE_URL}{law}.{version}"
        if (end is not None and start > end) or item.get("url", url) != url:
            raise ValueError(f"Invalid interval or URL for version {version}")
        entries.append({"version": version, "from": start.isoformat(), "to": end.isoformat() if end is not None else None, "url": url})
    if not entries:
        raise ValueError("Index contains no consolidated intervals")
    entries.sort(key=lambda item: item["from"])
    for previous, current in zip(entries, entries[1:]):
        if previous["to"] is None or previous["to"] >= current["from"]:
            raise ValueError(f"Overlapping intervals: {previous['version']}, {current['version']}")
    # Gaps are allowed; never fill them by extrapolating a neighbouring state.
    return {"law": law, "versions": entries}


def resolve(index, requested):
    day = iso_date(requested).isoformat()
    for item in index["versions"]:
        if item["from"] <= day and (item["to"] is None or day <= item["to"]):
            return item
    raise ValueError(f"No indexed consolidated version for {index['law']} on {day}")


def plan(index, requested_dates):
    groups = {}
    for requested in requested_dates:
        item = resolve(index, requested)
        group = groups.setdefault(item["version"], {**item, "requested_dates": []})
        if requested not in group["requested_dates"]:
            group["requested_dates"].append(requested)
    return list(groups.values())


def index_path(law):
    return LOCAL / "indexes" / f"{law_id(law)}-versions.json"


def read_law_index(law):
    index = load_index(index_path(law))
    if index["law"] != law:
        raise ValueError("Index filename and legislation identifier disagree")
    return index


def json_text(data):
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def import_index(source, replace=False):
    index = load_index(source)
    target = index_path(index["law"])
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        if load_index(target) == index:
            return target
        if not replace:
            raise ValueError(f"Index already exists: {target}; review changes and use --replace")
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=target.parent, delete=False) as handle:
        temporary = Path(handle.name)
        try:
            handle.write(json_text(index))
        except BaseException:
            temporary.unlink(missing_ok=True)
            raise
    try:
        os.replace(temporary, target)
    finally:
        temporary.unlink(missing_ok=True)
    return target


def poppler(command, *args):
    if not shutil.which(command):
        raise ValueError(f"Missing {command}; install poppler-utils")
    result = subprocess.run([command, *map(str, args)], check=True, capture_output=True,
                            text=True, encoding="utf-8", env={**os.environ, "LC_ALL": "C"})
    return result.stdout


def pdf_metadata(path, law, version):
    path = path.resolve(strict=True)
    first_page = poppler("pdftotext", "-f", "1", "-l", "1", "-layout", path, "-")
    # Firefox prints the source URL in the top header. Only inspect the first
    # few non-empty lines, not legislative cross-references in the body.
    header = "\n".join(line for line in first_page.splitlines() if line.strip())
    header = "\n".join(header.splitlines()[:3])
    urls = set(VERSION_URL.findall(header))
    if urls != {f"{law}.{version}"}:
        raise ValueError(f"PDF header does not uniquely confirm {law}.{version}: {sorted(urls)}. "
                         "Print with browser headers enabled; do not relabel a different version.")
    info = poppler("pdfinfo", path)
    match = re.search(r"^Pages:\s+(\d+)\s*$", info, re.MULTILINE)
    if not match or int(match[1]) < 1:
        raise ValueError("Cannot determine PDF page count")
    return {"pages": int(match[1]), "sha256": digest(path)}


def digest(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def stage(index, requested, pdf, screenshot=None):
    law = index["law"]
    item = resolve(index, requested)
    version = item["version"]
    metadata = pdf_metadata(pdf, law, version)
    folder = LOCAL / "inbox" / f"{law}.{version}"
    if screenshot is not None:
        with screenshot.open("rb") as handle:
            if handle.read(8) != b"\x89PNG\r\n\x1a\n":
                raise ValueError("Validity screenshot must be a PNG")
    if folder.exists():
        existing = folder / "source.pdf"
        if existing.is_file() and digest(existing) == metadata["sha256"]:
            raise ValueError(f"Identical PDF already staged: {folder}")
        raise ValueError(f"Version already staged: {folder}; review manually (never overwrite)")
    folder.parent.mkdir(parents=True, exist_ok=True)
    folder.mkdir()  # refuse existing files, including concurrent invocations
    try:
        shutil.copyfile(pdf, folder / "source.pdf")
        if digest(folder / "source.pdf") != metadata["sha256"]:
            raise ValueError("PDF changed while staging")
        record = {"law": law, **item, "requested_date": requested,
                  "staged_on": date.today().isoformat(), "pdf": "source.pdf", **metadata,
                  "validity_screenshot": None, "review_status": "pending"}
        if screenshot is not None:
            target = folder / "idoallapot.png"
            shutil.copyfile(screenshot, target)
            record["validity_screenshot"] = {"file": target.name, "sha256": digest(target)}
        (folder / "source.json").write_text(json_text(record), encoding="utf-8")
    except BaseException:
        shutil.rmtree(folder)
        raise
    return folder


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    imp = sub.add_parser("import-index", help="validate and store a private version index")
    imp.add_argument("file", type=Path)
    imp.add_argument("--replace", action="store_true", help="explicitly replace a changed index")
    lookup = sub.add_parser("resolve", help="print unique direct URLs for requested dates")
    lookup.add_argument("law")
    lookup.add_argument("dates", nargs="+")
    lookup.add_argument("--json", action="store_true")
    archive = sub.add_parser("stage", help="check and copy a manually printed PDF into the private inbox")
    archive.add_argument("law")
    archive.add_argument("date")
    archive.add_argument("pdf", type=Path)
    archive.add_argument("--screenshot", type=Path)
    args = parser.parse_args(argv)
    try:
        if args.command == "import-index":
            print(import_index(args.file, args.replace))
        elif args.command == "resolve":
            groups = plan(read_law_index(args.law), args.dates)
            if args.json:
                print(json_text(groups), end="")
            else:
                for item in groups:
                    end = item["to"] if item["to"] is not None else "Nem ismert (verify current validity)"
                    print(f"{', '.join(item['requested_dates'])}: {item['from']} – {end} "
                          f"(version {item['version']})\n  {item['url']}")
        else:
            print(stage(read_law_index(args.law), args.date, args.pdf, args.screenshot))
    except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError) as error:
        print(f"NJT: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
