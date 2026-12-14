"""Run after building the standard archives and the optional offline color preview."""
from pathlib import Path, PurePosixPath
import json
import sys
import tempfile
from unittest import TestCase, main
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import color_preview as preview
from release import sha


class ColorPackage(TestCase):
    def test_optional_offline_bundle(self):
        version = json.loads((ROOT / "package.json").read_bytes())["version"]
        base = ROOT / "dist" / f"DesignWeave-{version}"
        pack = base.with_name(base.name + "-colors.zip")
        checksum = pack.with_suffix(".sha256")
        self.assertEqual(checksum.read_bytes(), (sha(pack.read_bytes()) + "  " + pack.name + "\n").encode())
        with ZipFile(pack) as z, ZipFile(str(base) + "-sites.zip") as sites, ZipFile(str(base) + "-skill.zip") as skill:
            self.assertIsNone(z.testzip())
            paths = set(z.namelist())
            self.assertEqual(len(paths), len(z.namelist()))
            for path in paths:
                parts = PurePosixPath(path).parts
                self.assertFalse(PurePosixPath(path).is_absolute() or ".." in parts or "\\" in path or ":" in path)
                self.assertNotRegex(path, r"(^|/)(tests|benchmarks|tools|\.artifacts|node_modules|library|skills)/")
            self.assertEqual(z.read("LICENSE"), (ROOT / "LICENSE").read_bytes())
            self.assertEqual(z.read("verification.json"), skill.read("designweave/assets/color-evidence.json"))
            self.assertTrue(all(p.startswith("designweave/") and not p.endswith((".webp", ".png", ".html"))
                                for p in skill.namelist()))
            self.assertFalse(any("/benchmarks/" in p or "holdout" in p for p in skill.namelist()))
            meta = json.loads(z.read("catalog.js").decode().removeprefix("window.dwCatalog="))
            self.assertEqual(meta["raw"].encode(), skill.read("designweave/assets/palettes.json"))
            self.assertEqual(len(meta["cases"]), 81)
            self.assertEqual(len([p for p in paths if p.endswith("/preview.html")]), 81)
            for path in sites.namelist():
                if path != "index.html":
                    # Keep failure messages bounded even for large images.
                    self.assertEqual(sha(sites.read(path)), sha(z.read("sites/" + path)), path)
            self.assertEqual(z.read("sites/index.html").count(b"../index.html#site="), 81)
            for name, digest in meta["manifest"].items():
                self.assertEqual(sha(z.read(name)), digest, name)
            original = {"catalog.js": z.read("catalog.js")}
            self.assertEqual(sha(preview.verification(original)), sha(z.read("verification.json")))
            for item, field in [("beacon", "source"), ("aerfield", "bindingHash"), ("cove", "tier")]:
                changed = json.loads(original["catalog.js"].decode().removeprefix("window.dwCatalog="))
                changed["cases"][item][field] = "stale"
                with self.assertRaisesRegex(ValueError, "Stale case evidence"):
                    preview.verification({"catalog.js": preview.encode(changed).encode()})

    def test_invalid_binding_keys(self):
        with tempfile.TemporaryDirectory() as directory:
            temp = Path(directory) / "test.json"
            for payload in ['{"x":1,"x":2}', '{"z":{"__proto__":{}}}', '{"constructor":1}']:
                temp.write_text(payload, encoding="utf-8")
                with self.assertRaisesRegex(ValueError, "Duplicate or unsafe"):
                    preview.read_binding(temp)


if __name__ == "__main__":
    main()
