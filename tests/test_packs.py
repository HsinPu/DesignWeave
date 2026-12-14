import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from tools.build_cases import archive
from tools.cases import manage, sha
from tools.case_paths import direct_path


class InstallTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name).resolve()
        self.project = self.base / "project"
        self.project.mkdir()
        self.user = self.project / "DESIGN.md"
        self.user.write_bytes(b"user data")
        self.root = self.base / "release"
        self.assets = self.root / "skills/designweave/assets"
        self.assets.mkdir(parents=True)
        (self.root / "tools").mkdir()
        (self.root / "package.json").write_text('{"version":"1.3.0"}')
        self.folder = self.project / ".designweave/cases"
        self.active = self.folder / "active.json"
        self.registry = {"approved": [], "revoked": []}
        self.release(1)

    def release(self, n):
        index = f"index{n}".encode()
        (self.assets / "cases.json").write_bytes(index)
        data = f"page {n}".encode()
        version = f"1.{n}.0"
        meta = {"schemaVersion": 1, "packId": "test", "catalogVersion": version, "indexSha256": sha(index),
                "minimumSkill": "1.3.0", "maximumSkillExclusive": "2.0.0",
                "files": [{"path": "index.html", "type": "html", "bytes": len(data), "sha256": sha(data)}]}
        blob = json.dumps(meta).encode()
        sig = {k: meta[k] for k in ("packId", "catalogVersion", "indexSha256")}
        self.zip = self.base / f"{n}.zip"
        self.zip.write_bytes(archive({"pack.json": blob, "index.html": data}))
        sig.update(manifestSha256=sha(blob), archiveSha256=sha(self.zip.read_bytes()))
        self.registry["approved"].append(sig)
        self.trust()
        (self.assets / "cases-lock.json").write_text(json.dumps(sig))

    def trust(self):
        (self.root / "tools/pack-trust.json").write_text(json.dumps(self.registry))

    def action(self, verb):
        source = self.zip if verb in ("preview", "install", "upgrade") else None
        return manage(verb, self.project, source, self.root)

    def test_archive_and_expanded_limits_are_enforced_before_installation(self):
        for limit, reason in [("MAX_ARCHIVE_BYTES", "Unsafe file"),
                              ("MAX_CONTENT_BYTES", "Too much content"),
                              ("MAX_FILES", "Too much content")]:
            with self.subTest(limit=limit), patch("tools.cases." + limit, 1):
                with self.assertRaisesRegex(ValueError, reason):
                    self.action("install")
                self.assertFalse(self.active.exists())
        self.assertEqual(self.action("install")["status"], "matched")

    def test_sibling_paths_and_indirect_files(self):
        sibling = self.root / ".." / self.project.name
        archive = self.root / ".." / self.zip.name
        self.assertEqual(direct_path(sibling), self.project)
        self.assertEqual(direct_path(self.root / ".." / "new" / "out"), self.base / "new" / "out")
        with self.assertRaises(ValueError):
            direct_path(self.root / "missing" / ".." / "test")
        self.assertEqual(manage("install", sibling, archive, self.root)["status"], "matched")
        self.assertEqual(manage("remove", sibling, root=self.root)["status"], "removed")
        os.link(self.zip, self.base / "other.zip")
        with self.assertRaisesRegex(ValueError, "Unsafe file"):
            manage("preview", sibling, archive, self.root)
        self.assertEqual(self.user.read_bytes(), b"user data")

    def test_lifecycle_and_retained_project_content(self):
        self.assertEqual(self.action("preview")["status"], "absent")
        self.assertFalse(self.folder.exists())
        self.action("install")
        self.release(2)
        self.assertEqual(self.action("status")["status"], "pack-mismatch")
        self.assertEqual(self.action("upgrade")["previous"], "1.1.0")
        self.assertEqual(self.action("rollback")["catalog"], "1.1.0")
        self.assertEqual(self.action("upgrade")["catalog"], "1.2.0")
        self.release(3)
        self.assertEqual(self.action("upgrade")["catalog"], "1.3.0")
        self.assertFalse((self.folder / "test/1.1.0").exists())
        self.action("remove")
        self.assertEqual(self.action("status")["status"], "absent")
        self.assertEqual(self.user.read_bytes(), b"user data")

    def test_failure_before_commit_is_recoverable(self):
        self.action("install")
        old = self.active.read_bytes()
        self.release(2)
        with patch("tools.cases.os.replace", side_effect=OSError("interrupted")):
            with self.assertRaisesRegex(OSError, "interrupted"):
                self.action("upgrade")
        self.assertEqual(self.active.read_bytes(), old)
        self.assertFalse((self.folder / "test/1.2.0").exists())
        self.assertEqual(self.action("upgrade")["status"], "matched")

    def test_unknown_content_and_busy_lock_never_overwritten(self):
        self.action("install")
        old = self.active.read_bytes()
        self.release(2)
        lock = self.folder / "update.lock"
        lock.write_bytes(b"busy")
        with self.assertRaises(FileExistsError):
            self.action("upgrade")
        self.assertEqual(lock.read_bytes(), b"busy")
        lock.unlink()
        extra = self.folder / "test/1.1.0/notes.txt"
        extra.write_bytes(b"private")
        with self.assertRaisesRegex(ValueError, "Unexpected"):
            self.action("remove")
        self.assertEqual(extra.read_bytes(), b"private")
        extra.unlink()
        (extra.parent / "index.html").write_bytes(b"manual edit")
        with self.assertRaisesRegex(ValueError, "Changed file"):
            self.action("upgrade")
        self.assertEqual(old, self.active.read_bytes())

    def test_builder_and_installer_bound_archive_and_payload_independently(self):
        files = {"index.html": b"four"}
        with patch("tools.build_cases.MAX_CONTENT_BYTES", 4):
            self.assertTrue(archive(files))
        for name, limit, message in [("MAX_ARCHIVE_BYTES", 4, "archive size"),
                                     ("MAX_CONTENT_BYTES", 3, "Too much content"),
                                     ("MAX_FILES", 0, "Too much content")]:
            with self.subTest(name=name):
                with patch("tools.build_cases." + name, limit), self.assertRaisesRegex(ValueError, message):
                    archive(files)
                with patch("tools.cases." + name, limit), self.assertRaises(ValueError):
                    self.action("install")
                self.assertFalse(self.folder.exists())

    def test_unknown_archive_and_unsafe_paths(self):
        for paths in [{"../escape.js": b"x"}, {"C:/escape.js": b"x"}, {"bad.exe": b"x"},
                      {"hero.webp": b"x"}, {"examples/sunzip/unknown.webp": b"x"},
                      {"one.js": b"x", "ONE.js": b"y"}, {"index.html": b"fake"}]:
            self.zip.write_bytes(archive(paths))
            with self.assertRaises(ValueError):
                self.action("install")
        self.assertFalse(self.folder.exists())
        self.assertFalse((self.project / "escape.js").exists())

    def test_withdrawal_blocks_reactivation(self):
        self.action("install")
        self.release(2)
        self.action("upgrade")
        self.registry["revoked"].append(self.registry["approved"][0]["manifestSha256"])
        self.trust()
        with self.assertRaisesRegex(ValueError, "Withdrawn"):
            self.action("rollback")
        self.assertEqual(self.action("status")["catalog"], "1.2.0")

    def test_manual_directory_and_edited_pointer(self):
        dest = self.folder / "test/1.1.0"
        dest.mkdir(parents=True)
        with self.assertRaisesRegex(ValueError, "Refusing"):
            self.action("install")
        dest.rmdir()
        self.action("install")
        self.active.write_bytes(self.active.read_bytes()+b" ")
        with self.assertRaisesRegex(ValueError, "Edited"):
            self.action("remove")
        self.assertTrue((dest/"index.html").exists())
