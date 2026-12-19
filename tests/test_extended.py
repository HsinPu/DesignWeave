"""Exercise the integrated archive without updating approvals or using Git."""
import io
import json
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile

from tools import collection, extended_pack
from tools.extended import LOCK, SKILL_INDEX, catalog, skill_index, verify
from tools.release import ROOT, MANIFEST, build, load, output, sha


class ExtendedTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads(load(ROOT, MANIFEST))
        cls.label = "DesignWeave-" + cls.manifest["version"]
        cls.name = cls.label + "-gallery.zip"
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
            with self.assertRaisesRegex(ValueError, "Changed layout source"):
                extended_pack.build(fresh)

    def test_every_site_has_one_runtime_and_a_bookmark_redirect(self):
        self.assertEqual(self.pack, collection.build())
        self.assertNotIn(self.label + "-extended.zip", {**self.pack, **self.standard})
        with ZipFile(io.BytesIO(self.pack[self.name])) as gallery, \
                ZipFile(io.BytesIO(self.standard[self.label + "-sites.zip"])) as sites:
            paths = set(gallery.namelist())
            self.assertTrue({"index.html", "examples/extended/index.html",
                             "examples/extended/gallery.js", "examples/extended/catalog.js"} <= paths)
            self.assertIn(b"location.replace", gallery.read("examples/extended/gallery.js"))
            self.assertNotIn("examples/extended/app.js", paths)
            self.assertNotIn("examples/extended-links.css", paths)
            self.assertIn(b"dw-workbench", sites.read("site.js"))
            for key in sites.namelist():
                self.assertEqual(gallery.read("examples/" + key), sites.read(key))
            for row in catalog():
                for device in ("desktop", "mobile"):
                    key = f"examples/extended/previews/{row['id']}-{device}.webp"
                    self.assertEqual(gallery.read(key), load(ROOT, key))

    def test_reject_swapped_previews_unapproved_runtime_or_changed_skill(self):
        files = {n: load(ROOT, n) for n in self.manifest["source"]}
        verify(ROOT, files)
        for path in (LOCK, "examples/site.js", "library/extended/navigation.js", "examples/extended/host.js",
                     "examples/extended/ui.js", "library/flagships/shared/palettes.js",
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


if __name__ == "__main__":
    unittest.main()
