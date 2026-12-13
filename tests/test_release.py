import io
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from tools.release import ROOT, SKILL, MANIFEST, build, output, sha, load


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

    def test_source_only_webp_paths_round_trip_without_text_normalization(self):
        root = self.fresh()
        assets = [p for p in self.manifest["source"] if p.endswith(".webp")]
        self.assertEqual(len(assets), 2*11+3)
        for name in assets:
            self.assertEqual((ROOT / name).read_bytes(), (root / name).read_bytes())
        for name in ("examples/extra.webp", "examples/sunzip/unreviewed.webp", "docs/file.webp",
                     "skills/designweave/assets/hero.webp", "examples/previews/other.webp"):
            with self.assertRaisesRegex(ValueError, "Not a release file"):
                load(root, name)
        (root / "examples/sunzip/hero.webp").write_bytes(b"data")
        with self.assertRaisesRegex(ValueError, "WebP"):
            build(root)
