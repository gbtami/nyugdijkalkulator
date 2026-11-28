import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import njt


class NJTTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.local = patch.object(njt, "LOCAL", self.root / "local")
        self.local.start()
        self.addCleanup(self.local.stop)
        self.data = {"law": "1991-4-00-00", "versions": [
            {"version": 8, "from": "1992-03-26", "to": "1992-06-30"},
            {"version": 10, "from": "1991-03-01", "to": "1991-12-28"},
            {"version": 4, "from": "1991-12-29", "to": "1992-02-29"},
        ]}
        self.file = self.root / "index.json"

    def load(self):
        self.file.write_text(json.dumps(self.data))
        return njt.load_index(self.file)

    def test_inclusive_boundaries_and_nonchronological_ids(self):
        index = self.load()
        self.assertEqual(njt.resolve(index, "1991-12-28")["version"], 10)
        self.assertEqual(njt.resolve(index, "1991-12-29")["version"], 4)
        self.assertEqual(njt.resolve(index, "1992-02-29")["version"], 4)
        self.assertEqual(njt.resolve(index, "1992-03-26")["version"], 8)

    def test_missing_date_and_invalid_date(self):
        index = self.load()
        for day in ("1992-03-01", "1990-01-01", "1991-02-29", "19910301"):
            with self.subTest(day=day), self.assertRaises(ValueError):
                njt.resolve(index, day)

    def test_deduplicated_plan(self):
        result = njt.plan(self.load(), ["1991-03-01", "1991-12-28", "1991-03-01", "1992-02-29"])
        self.assertEqual([x["version"] for x in result], [10, 4])
        self.assertEqual(result[0]["requested_dates"], ["1991-03-01", "1991-12-28"])

    def test_open_ended_interval(self):
        self.data["versions"][0]["to"] = None
        index = self.load()
        self.assertIsNone(njt.resolve(index, "1992-03-26")["to"])
        self.assertEqual(njt.resolve(index, "2026-11-28")["version"], 8)
        target = njt.import_index(self.file)
        self.assertEqual(njt.load_index(target), index)

    def test_open_ended_interval_cannot_precede_another(self):
        self.data["versions"][1]["to"] = None
        with self.assertRaisesRegex(ValueError, "Overlapping"):
            self.load()

    def test_overlap_rejected(self):
        self.data["versions"][2]["from"] = "1991-12-28"
        with self.assertRaisesRegex(ValueError, "Overlapping"):
            self.load()

    def test_duplicate_and_original_version_rejected(self):
        for version in (10, 0, True):
            self.data["versions"][2]["version"] = version
            with self.subTest(version=version), self.assertRaises(ValueError):
                self.load()

    def test_invalid_url_rejected(self):
        self.data["versions"][0]["url"] = "https://example.org"
        with self.assertRaises(ValueError):
            self.load()

    def test_import_idempotent_and_replace(self):
        self.load()
        target = njt.import_index(self.file)
        self.assertEqual(njt.import_index(self.file), target)
        self.data["versions"][0]["to"] = "1992-07-01"
        self.load()
        with self.assertRaises(ValueError):
            njt.import_index(self.file)
        njt.import_index(self.file, replace=True)
        self.assertEqual(njt.read_law_index(self.data["law"])["versions"][-1]["to"], "1992-07-01")

    def test_pdf_metadata_header_and_pages(self):
        pdf = self.root / "example.pdf"
        pdf.write_bytes(b"synthetic data")
        with patch.object(njt, "poppler", side_effect=[
            "Title https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.10#NR\n\nBody", "Pages: 12\n"
        ]):
            self.assertEqual(njt.pdf_metadata(pdf, "1991-4-00-00", 10), {"pages": 12, "sha256": njt.digest(pdf)})

    def test_wrong_version_and_body_reference_rejected(self):
        pdf = self.root / "example.pdf"
        pdf.touch()
        for text in ("Title https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.100",
                     "Title\nheader\nother\nhttps://njt.jog.gov.hu/jogszabaly/1991-4-00-00.10"):
            with patch.object(njt, "poppler", return_value=text), self.assertRaises(ValueError):
                njt.pdf_metadata(pdf, "1991-4-00-00", 10)

    def test_stage_and_refuse_overwrite(self):
        pdf = self.root / "example.pdf"
        pdf.write_bytes(b"synthetic data")
        screenshot = self.root / "date.png"
        screenshot.write_bytes(b"\x89PNG\r\n\x1a\nsynthetic")
        index = self.load()
        with patch.object(njt, "pdf_metadata", side_effect=lambda *a: {"pages": 12, "sha256": njt.digest(pdf)}):
            folder = njt.stage(index, "1991-03-01", pdf, screenshot)
            record = json.loads((folder / "source.json").read_text())
            self.assertEqual(record["review_status"], "pending")
            self.assertEqual(record["sha256"], njt.digest(pdf))
            self.assertEqual(record["validity_screenshot"]["sha256"], njt.digest(screenshot))
            with self.assertRaisesRegex(ValueError, "Identical"):
                njt.stage(index, "1991-12-28", pdf)
            pdf.write_bytes(b"different print")
            with self.assertRaisesRegex(ValueError, "never overwrite"):
                njt.stage(index, "1991-12-28", pdf)


if __name__ == "__main__":
    unittest.main()
