"""Optional offline integration test. Only point at independently trusted legacy checkouts and packages."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]
SKILL = Path(".agents/skills/designweave")
CASES = Path(".designweave/cases")
VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf8"))["version"]


def check_versions(m5, m8, old_pack, new_pack):
    with TemporaryDirectory() as tmp:
        project = Path(tmp).resolve()
        doc = project / "DESIGN.md"
        doc.write_bytes(b"# Original project\n")

        def run(cwd, *cmd):
            raw = subprocess.check_output([str(s) for s in cmd], cwd=cwd)
            return json.loads(raw)

        def skill(root, action):
            return run(root, "node", "tools/install.mjs", action, project)

        def pack(root, action, *paths):
            return run(root, sys.executable, "-X", "utf8", "tools/cases.py", action, project, *paths)

        def query():
            return run(project, "node", SKILL / "scripts/cases.mjs", "--project", project,
                       "mobile booking sold out subtotal retry")

        def advice():
            return run(project, "node", SKILL / "scripts/search.mjs", "sold out")

        def size():
            return max(p.stat().st_size for p in (project / SKILL).rglob("*") if p.is_file())

        # Install the 1.0.0 release, then the independent case bundle, then change only the Skill.
        assert skill(m5, "install")["version"] == "1.0.0"
        initial = advice()
        assert initial["results"]
        assert pack(ROOT, "install", new_pack)["status"] == "matched"
        assert not (project / SKILL / "scripts/cases.mjs").exists()
        assert advice() == initial
        assert skill(ROOT, "upgrade")["version"] == VERSION
        sizes = [size()]
        assert query()["access"] == "verified-text"
        assert skill(ROOT, "rollback")["version"] == "1.0.0"
        assert advice() == initial
        assert pack(ROOT, "status")["status"] == "matched"
        skill(ROOT, "remove")
        pack(ROOT, "remove")

        # Use the first gallery release for a real upgrade, both rollback orders and offline fallback.
        assert skill(m8, "install")["version"] == "1.3.0"
        assert pack(m8, "install", old_pack)["status"] == "matched"
        assert query()["access"] == "verified-text"
        assert skill(ROOT, "upgrade")["rollback"] == "1.3.0"
        sizes.append(size())
        assert query()["pack"] == "pack-mismatch"
        assert pack(ROOT, "preview", new_pack)["status"] == "pack-mismatch"
        assert pack(ROOT, "upgrade", new_pack)["previous"] == "1.0.0"
        assert query()["access"] == "verified-text"
        assert pack(ROOT, "rollback")["status"] == "pack-mismatch"
        assert query()["access"] == "summary-only"
        assert skill(ROOT, "rollback")["version"] == "1.3.0"
        assert query()["access"] == "verified-text"
        assert pack(ROOT, "rollback")["status"] == "matched"
        assert query()["pack"] == "pack-mismatch"
        assert skill(ROOT, "upgrade")["version"] == VERSION
        assert query()["access"] == "verified-text"
        skill(ROOT, "remove")
        assert (project / CASES / "active.json").is_file()
        pack(ROOT, "remove")
        assert not (project / CASES / "active.json").exists()
        assert doc.read_bytes() == b"# Original project\n"
        assert max(sizes) < 2_000_000
        print("Version matrix passed: 1.0.0, 1.3.0,", VERSION, "largest installed files:", sizes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    for name in ("m5", "m8", "old_pack", "new_pack"):
        parser.add_argument(name, type=lambda value: Path(value).resolve(strict=True))
    check_versions(**vars(parser.parse_args()))
