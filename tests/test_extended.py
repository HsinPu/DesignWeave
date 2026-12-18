"""Exercise the optional archive without updating approvals or using Git."""
import io
import json
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile

from tools import extended_pack
from tools.extended import LOCK, SKILL_INDEX, catalog, skill_index, verify
from tools.release import ROOT, MANIFEST, build, load, output, sha


class ExtendedTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads(load(ROOT, MANIFEST))
        cls.label = "DesignWeave-" + cls.manifest["version"]
        cls.name = cls.label + "-extended.zip"
        cls.pack = extended_pack.build()
        cls.standard = build()

    def test_clean_source_and_independent_checksum(self):
        with tempfile.TemporaryDirectory() as name:
            folder = Path(name).resolve()
            with ZipFile(io.BytesIO(self.standard[self.label + "-source.zip"])) as source:
                source.extractall(folder)
            fresh = folder / self.label
            self.assertFalse((fresh / ".git").exists())
            self.assertEqual(extended_pack.build(fresh), self.pack)
            checksum = self.name + ".sha256"
            self.assertEqual(self.pack[checksum], (sha(self.pack[self.name]) + "  " + self.name + "\n").encode())
            output(fresh, self.pack)
            output(fresh, self.pack, True)
            (fresh / "dist" / self.name).write_bytes(self.pack[self.name] + b"extra")
            with self.assertRaisesRegex(ValueError, "Mismatch"):
                output(fresh, self.pack, True)
            site = fresh / "examples/beacon/index.html"
            site.write_bytes(site.read_bytes() + b" ")
            with self.assertRaisesRegex(ValueError, "Original archive changed"):
                extended_pack.build(fresh)

    def test_every_original_has_a_route_and_no_unrelated_assets(self):
        self.assertNotIn(self.name, self.standard)
        with ZipFile(io.BytesIO(self.pack[self.name])) as new, \
                ZipFile(io.BytesIO(self.standard[self.label + "-sites.zip"])) as old:
            expected = {"examples/" + n for n in old.namelist()}
            expected.update(n for n in self.manifest["source"] if n.startswith("examples/extended/"))
            expected.update({"LICENSE", "index.html", "CREDITS.txt", "examples/extended-links.css",
                             "library/flagships/shared/palettes.js"})
            self.assertEqual(sorted(expected), new.namelist())
            self.assertIn(b"examples/extended/index.html", new.read("index.html"))
            self.assertIn(b'data-workflow href="extended/index.html"', new.read("examples/index.html"))
            for original in old.namelist():
                if original.endswith("index.html"):
                    continue
                self.assertEqual(new.read("examples/" + original), old.read(original))
            for row in catalog():
                site = row["id"]
                self.assertEqual(new.read("examples/" + site + "/index.html"),
                                 extended_pack.link_original(old.read(site + "/index.html"), row))
                for device in ("desktop", "mobile"):
                    key = f"examples/extended/previews/{site}-{device}.webp"
                    self.assertEqual(new.read(key), load(ROOT, key))
            self.assertNotIn(b"dw-route", old.read("index.html"))
            self.assertTrue(all("extended/" not in n for n in old.namelist()))

    def test_reject_swapped_previews_unapproved_runtime_or_changed_skill(self):
        files = {n: load(ROOT, n) for n in self.manifest["source"]}
        verify(ROOT, files)
        for path in (LOCK, "examples/extended/ui.js", "library/flagships/shared/palettes.js",
                     "library/extended/workflows.json", SKILL_INDEX):
            changed = {**files, path: files[path] + b" "}
            with self.subTest(path=path), self.assertRaises(ValueError):
                verify(ROOT, changed)
        a, b = ("examples/extended/previews/" + site + "-desktop.webp" for site in ("beacon", "hostline"))
        with self.assertRaisesRegex(ValueError, "Unreviewed"):
            verify(ROOT, {**files, a: files[b], b: files[a]})
        with self.assertRaisesRegex(ValueError, "Unexpected workflow inventory"):
            verify(ROOT, {**files, "examples/extended/unknown.js": b"0"})
        original = json.loads(files["skills/designweave/assets/cases.json"])
        original["revoked"].append("beacon")
        with self.assertRaisesRegex(ValueError, "active sites"):
            skill_index(catalog(), json.dumps(original))
        with self.assertRaisesRegex(ValueError, "Unknown original layout"):
            extended_pack.link_original(b"<html></html>")


if __name__ == "__main__":
    unittest.main()
