import io
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from tools.release import ROOT, SKILL, MANIFEST, build, output, sha, load
from tools import collection, spec_package


class ReleaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads((ROOT / MANIFEST).read_text(encoding="utf-8"))
        cls.prefix = "DesignWeave-" + cls.manifest["version"]
        cls.release = build()

    def fresh(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name).resolve()
        with ZipFile(io.BytesIO(self.release[self.prefix + "-source.zip"])) as archive:
            for name in archive.namelist():
                self.assertTrue(name.startswith(self.prefix + "/"))
                self.assertNotIn("..", Path(name).parts)
                self.assertNotIn("node_modules", Path(name).parts)
                self.assertNotIn(".artifacts", Path(name).parts)
            archive.extractall(root)
        return root / self.prefix

    def test_clean_source_round_trip_and_checksum(self):
        root = self.fresh()
        self.assertEqual(build(root), self.release)
        output(root, self.release)
        output(root, build(root), verify=True)
        for line in self.release["SHA256SUMS.txt"].decode().splitlines():
            digest, name = line.split("  ")
            self.assertEqual(sha((root / "dist" / name).read_bytes()), digest)
        (root / "dist" / (self.prefix + "-skill.zip")).write_bytes(b"corrupt")
        with self.assertRaisesRegex(ValueError, "Mismatch"):
            output(root, self.release, verify=True)

    def test_skill_archive_contains_only_runtime_materials(self):
        with ZipFile(io.BytesIO(self.release[self.prefix + "-skill.zip"])) as archive:
            expected = self.manifest["skill"]
            self.assertEqual(len(archive.namelist()), len(expected))
            self.assertIn("designweave/SKILL.md", archive.namelist())
            self.assertIn("designweave/LICENSE", archive.namelist())
            for name in archive.namelist():
                self.assertRegex(name, r"^designweave/(SKILL\.md|LICENSE|(?:agents|assets|references|scripts)/[\w.-]+)$")
                self.assertEqual(sha(archive.read(name)), expected[name.split("/", 1)[1]])

    def test_collection_opens_from_root_and_rejects_stale_reader_pages(self):
        root = self.fresh()
        name = self.prefix + "-gallery.zip"
        packages = collection.build(root)
        self.assertEqual(packages[name + ".sha256"], (sha(packages[name]) + "  " + name + "\n").encode())
        with ZipFile(io.BytesIO(packages[name])) as gallery:
            names = set(gallery.namelist())
            self.assertEqual({n.split("/")[0] for n in names}, {
                "index.html", "gallery", "examples", "library", "docs", "LICENSE", "THIRD_PARTY_NOTICES.md"})
            self.assertTrue({"index.html", "gallery/data.js", "gallery/specs/index.html",
                             "examples/CREDITS.txt", "library/flagships/shared/palettes.js"} <= names)
            for path in names:
                if path.startswith("docs/"):
                    self.assertIn(path, {"docs/planning/spec/" + image for image in spec_package.IMAGES})
                if path.startswith("library/"):
                    self.assertTrue(path.startswith("library/flagships/"))
            for key in spec_package.LAYOUTS:
                for page in spec_package.PAGES:
                    file = "gallery/specs/" + key + "/" + page + ".html"
                    self.assertEqual(gallery.read(file), (root / file).read_bytes())
                    self.assertIn(b"../../../index.html?view=spec#", gallery.read(file))
        wrong = root / "gallery/specs/SP-06/api.html"
        wrong.write_bytes((root / "gallery/specs/SP-07/api.html").read_bytes())
        with self.assertRaisesRegex(ValueError, "Stale gallery file gallery/specs/SP-06/api.html"):
            collection.build(root)

    def test_optional_specs_archive_is_portable_and_bound_to_approved_views(self):
        root = self.fresh()
        result = spec_package.build(root)
        name = self.prefix + "-specs.zip"
        self.assertEqual(result[name + ".sha256"], (sha(result[name]) + "  " + name + "\n").encode())
        with ZipFile(io.BytesIO(result[name])) as archive:
            self.assertEqual(set(archive.namelist()), spec_package.EXPECTED | set(spec_package.IMAGES) | {"LICENSE"})
            catalog = archive.read("index.html")
            self.assertEqual(catalog.count(b"<img "), len(spec_package.LAYOUTS))
            self.assertEqual(catalog.count(b'class="flow-sheet"'), len(spec_package.LAYOUTS))
            self.assertEqual(catalog.count(b'data-pick-node="'), 172)
            self.assertIn(b'href="SP-06/workflows.html#FL-01-node-P04"', catalog)
            self.assertNotIn(b"<iframe", archive.read("index.html"))
            for item in json.loads(archive.read("gallery.json"))["items"]:
                prefix = item["id"] + "/"
                self.assertTrue(json.loads(archive.read(prefix + "data/spec.json"))["example"])
                rows = json.loads(archive.read(prefix + "data/acceptance.json"))
                self.assertTrue(rows and not any(row["status"] == "passed" for row in rows))
        lock = root / "tools/spec-previews.json"
        data = json.loads(lock.read_bytes())
        data["views"]["SP-07/index.html"] = "0" * 64
        lock.write_text(json.dumps(data), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "Review screenshots"):
            spec_package.build(root)

    def test_sites_zip_is_portable_without_build_or_evaluation_files(self):
        root = self.fresh()
        entries = json.loads((root / SKILL / "assets/cases.json").read_bytes())["entries"]
        with ZipFile(io.BytesIO(self.release[self.prefix + "-sites.zip"])) as archive:
            expected = {"index.html", "site.js", "site.css", "previews/app.js", "previews/style.css"}
            credits = archive.read("CREDITS.txt").decode()
            for key in [case["id"] for case in entries]:
                case = json.loads((root / "library/cases" / key / "case.json").read_bytes())
                expected.update(key + "/" + name for name in case["files"])
                expected.update(f"previews/{key}-{device}.webp" for device in ["mobile", "desktop"])
                for credit in case["rights"]["credits"]:
                    self.assertIn(key + "/" + credit, credits)
            self.assertEqual(set(archive.namelist()), expected | {"LICENSE", "CREDITS.txt"})
            for name in expected:
                self.assertEqual(archive.read(name), (root / "examples" / name).read_bytes())
            self.assertEqual(archive.read("LICENSE"), (root / "LICENSE").read_bytes())
        view = root / "examples/previews"
        (view / "tavola-mobile.webp").write_bytes((view / "forma-mobile.webp").read_bytes())
        with self.assertRaisesRegex(ValueError, "Stale screenshot"):
            build(root)

    def test_unexpected_file_and_changed_contents_stop_packaging(self):
        root = self.fresh()
        extra = root / SKILL / "private.txt"
        extra.write_bytes(b"not intended for redistribution")
        with self.assertRaisesRegex(ValueError, "Unexpected files"):
            build(root)
        extra.unlink()
        (root / SKILL / "scripts" / "search.mjs").write_bytes(b"// edited\n")
        with self.assertRaisesRegex(ValueError, "Skill files changed"):
            build(root)

    def test_manifest_cannot_traverse(self):
        for name in ("../README.md", "tools/../README.md", "tools/.env", "tests/node_modules/leak.txt", "C:/README.md"):
            with self.subTest(name=name), self.assertRaises(ValueError):
                load(ROOT, name)

    def test_flagship_gallery_rejects_swapped_images_and_unreviewed_sources(self):
        root = self.fresh()
        view = root / "library/flagships/ops/previews"
        original = (view / "desktop.webp").read_bytes()
        (view / "desktop.webp").write_bytes((view / "mobile.webp").read_bytes())
        with self.assertRaisesRegex(ValueError, "Unexpected flagship size"):
            build(root)
        (view / "desktop.webp").write_bytes((view / "active.webp").read_bytes())
        with self.assertRaisesRegex(ValueError, "Stale flagship file"):
            build(root)
        (view / "desktop.webp").write_bytes(original)
        extra = "library/flagships/ops/notes.md"
        (root / extra).write_bytes(b"private notes")
        manifest = json.loads((root / MANIFEST).read_bytes())
        manifest["source"] = sorted(manifest["source"] + [extra])
        (root / MANIFEST).write_bytes(json.dumps(manifest).encode())
        with self.assertRaisesRegex(ValueError, "Unexpected flagship inventory"):
            build(root)

    def test_workflow_images_have_approved_identity_and_dimensions(self):
        root = self.fresh()
        folder = root / "examples/extended/previews"
        target = folder / "beacon-desktop.webp"
        target.write_bytes((folder / "cove-desktop.webp").read_bytes())
        with self.assertRaisesRegex(ValueError, "Unreviewed workflow"):
            build(root)
        target.write_bytes((folder / "beacon-mobile.webp").read_bytes())
        with self.assertRaisesRegex(ValueError, "Unexpected workflow preview size"):
            build(root)

    def test_source_only_webp_paths_round_trip_without_text_normalization(self):
        root = self.fresh()
        assets = [p for p in self.manifest["source"] if p.endswith(".webp")]
        expected = {f"docs/planning/spec/previews/SP-{i:02d}-{device}.webp" for i in range(1, 17)
                    for device in ("desktop", "mobile")}
        expected.update(f"library/flagships/{site}/previews/{name}.webp"
                        for site in ("ops", "admin", "work", "cut", "ai")
                        for name in ("desktop", "mobile", "active", "error"))
        for path in (ROOT / "library/cases").glob("*/case.json"):
            record = json.loads(path.read_bytes())
            key = record["id"]
            expected.update(f"examples/{key}/{name}" for name in record["files"] if name.endswith(".webp"))
            expected.update(f"examples/previews/{key}-{device}.webp" for device in ["desktop", "mobile"])
        for row in json.loads((ROOT / "library/extended/workflows.json").read_bytes()):
            expected.update(f"examples/extended/previews/{row['id']}-{device}.webp"
                            for device in ("desktop", "mobile"))
        self.assertEqual(set(assets), expected)
        for name in assets:
            self.assertEqual((ROOT / name).read_bytes(), (root / name).read_bytes())
        for name in ("examples/extra.webp", "examples/sunzip/unreviewed.webp", "docs/file.webp",
                     "docs/planning/spec/previews/SP-17-desktop.webp", "docs/planning/spec/previews/SP-00-mobile.webp",
                     "library/flagships/ops/previews/private.webp", "library/flagships/ops/site/active.webp",
                     "library/flagships/new/previews/desktop.webp",
                     "skills/designweave/assets/hero.webp", "examples/previews/other.webp"):
            with self.assertRaisesRegex(ValueError, "Not a release file"):
                load(root, name)
        (root / "examples/sunzip/hero.webp").write_bytes(b"data")
        with self.assertRaisesRegex(ValueError, "WebP"):
            build(root)
