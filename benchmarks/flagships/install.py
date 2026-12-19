"""Offline upgrade and package compatibility checks, using the frozen G0 ZIP as the old Skill."""
from hashlib import sha256
import json
import os
import shutil
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from tools.cases import manage as manage_cases
from tools.flagship_pack import build as gallery
from tools.release import build, metadata


def checked(path, expected):
    assert path.is_file() and not path.is_symlink() and path.stat().st_nlink == 1
    assert sha256(path.read_bytes()).hexdigest() == expected, path
    return path


def command(*args, data=None, reject=False):
    result = subprocess.run([str(s) for s in args], cwd=ROOT, capture_output=True,
                            input=data, encoding="utf8", env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})
    if reject:
        assert result.returncode != 0, args
        return result.stderr
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)


def extract(path, target, prefix):
    with ZipFile(path) as bundle:
        assert len(bundle.namelist()) == len(set(n.casefold() for n in bundle.namelist()))
        for m in bundle.infolist():
            assert m.filename.startswith(prefix + "/") and not m.is_dir() and "\\" not in m.filename
            assert (m.external_attr >> 16) & 0o170000 in (0, 0o100000)
            out = target / m.filename
            assert out.resolve().is_relative_to(target.resolve())
            out.parent.mkdir(parents=True, exist_ok=True)
            with out.open("xb") as f:
                f.write(bundle.read(m))
    return target / prefix


def withdrawal(parent, source, gallery_path):
    # Use a separate synthetic authority to exercise the withdrawal check, even with
    # internally consistent hashes. Do not change the installed or packaged root.
    copied = parent / "trial-authority"
    shutil.copytree(source, copied)
    index = copied / "assets/flagship-index.json"
    lock = copied / "assets/flagship-lock.json"
    authority = copied / "scripts/flagship-root.mjs"
    prior = sha256(lock.read_bytes()).hexdigest()
    data = json.loads(index.read_bytes())
    item = data["entries"][0]
    data["revoked"].append(item["id"] + "@" + item["version"])
    index.write_bytes((json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode())
    links = json.loads(lock.read_bytes())
    links["files"][index.name] = sha256(index.read_bytes()).hexdigest()
    lock.write_bytes((json.dumps(links, separators=(",", ":")) + "\n").encode())
    original = authority.read_bytes()
    assert original.count(prior.encode()) == 1
    authority.write_bytes(original.replace(prior.encode(), sha256(lock.read_bytes()).hexdigest().encode()))
    script = ("import assert from 'node:assert/strict';"
              "const {directory,verifyGallery}=await import(process.argv[1]);"
              "await assert.rejects(directory(), /withdrawn/);"
              "await assert.rejects(verifyGallery(process.argv[2]), /withdrawn/);console.log('true')")
    assert command("node", "--input-type=module", "-e", script,
                   (copied / "scripts/flagships.mjs").as_uri(), gallery_path) is True
    return command("node", copied / "scripts/cases.mjs", "--project", parent, "mobile booking sold out subtotal retry")


def exercise(dist):
    frozen = json.loads((ROOT / "benchmarks/flagships/baseline.json").read_bytes())["archives"]
    old = "DesignWeave-1.65.0-skill.zip"
    cases = "DesignWeave-cases-1.6.1.zip"
    current = metadata(ROOT)
    label = "DesignWeave-" + current
    for key in (old, cases):
        checked(dist / key, frozen[key])
    approved = json.loads((ROOT / "skills/designweave/assets/cases-lock.json").read_bytes())
    latest = checked(ROOT / "dist" / f"DesignWeave-cases-{approved['catalogVersion']}.zip", approved["archiveSha256"])
    for name, raw in {**build(), **gallery()}.items():
        checked(ROOT / "dist" / name, sha256(raw).hexdigest())

    with TemporaryDirectory(prefix="dw-upgrade-") as tmp:
        parent = Path(tmp).resolve()
        project = parent / "host"
        project.mkdir()
        note = project / "DESIGN.md"
        note.write_bytes(b"# Untouched design")
        prior = parent / "previous"
        skill = extract(dist / old, prior / "skills", "designweave")
        files = {p.relative_to(skill).as_posix(): sha256(p.read_bytes()).hexdigest()
                 for p in skill.rglob("*") if p.is_file()}
        (prior / "tools").mkdir()
        shutil.copyfile(ROOT / "tools/pack-trust.json", prior / "tools/pack-trust.json")
        (prior / "tools/release.json").write_text(json.dumps({"version": "1.65.0", "skill": files}), encoding="utf8")
        (prior / "package.json").write_text('{"version":"1.65.0"}', encoding="utf8")
        target = project / ".agents/skills/designweave"
        packed = extract(ROOT / "dist" / (label + "-flagships.zip"), parent / "gallery", "flagships")
        plain = extract(ROOT / "dist" / (label + "-skill.zip"), parent / "direct", "designweave")
        assert not list(plain.rglob("*.webp")) and not list(plain.rglob("*.html"))
        assert max(f.stat().st_size for f in plain.rglob("*") if f.is_file()) < 2_000_000
        assert "Node.js" in (plain / "SKILL.md").read_text(encoding="utf8")

        def manage(op, source=ROOT, reject=False):
            code = ("import {manage} from './tools/install.mjs';"
                    "console.log(JSON.stringify(await manage(...process.argv.slice(1))))")
            return command("node", "--input-type=module", "-e", code, op, project, source, reject=reject)

        def pack(op, *args):
            return command(sys.executable, "-B", "-X", "utf8", "tools/cases.py", op, project, *args)

        def review(ref):
            return command("node", ref / "scripts/flagships.mjs", "--stdin",
                           data=json.dumps({"mode": "create", "enabled": True, "text": "GPU metrics"}))

        def old_lookup():
            return command("node", target / "scripts/cases.mjs", "--project", project,
                           "mobile booking sold out subtotal retry")

        def verify(reject=False):
            return command("node", target / "scripts/flagships.mjs", "--verify-gallery", packed, reject=reject)

        assert manage("install", prior)["version"] == "1.65.0"
        original = old_lookup()
        lock = project / ".agents/.designweave.lock"
        lock.write_bytes(b"interrupted")
        assert "EEXIST" in manage("upgrade", reject=True)
        assert manage("status")["version"] == "1.65.0"
        lock.unlink()
        assert manage("upgrade")["rollback"] == "1.65.0"
        current_result = dict(original, catalogVersion=approved["catalogVersion"])
        assert original["catalogVersion"] == "1.6.1" and old_lookup() == current_result
        compact = review(target)
        assert compact["use"][0]["flow"] == "ops-02" and compact == review(plain)
        assert verify()["status"] == "verified-files"
        assert withdrawal(parent, plain, packed) == current_result
        moved = parent / "alternate" / "離線作品"
        moved.parent.mkdir()
        assert moved.resolve().is_relative_to(parent) and packed.resolve().is_relative_to(parent)
        packed.rename(moved)
        assert verify(reject=True) and old_lookup() == current_result
        packed = moved
        assert verify()["count"] == 44
        # Reproduce a project carrying the original pack through a Skill-only upgrade.
        assert manage_cases("install", project, dist / cases, root=prior)["status"] == "matched"
        assert pack("status")["status"] == "pack-mismatch"
        assert old_lookup() == dict(current_result, pack="pack-mismatch")
        assert pack("upgrade", latest)["status"] == "matched"
        assert review(target) == compact and old_lookup()["access"] == "verified-text"
        assert verify()["status"] == "verified-files"
        (packed / "catalog.js").write_bytes(b"damaged")
        assert verify(reject=True)
        assert review(target) == compact and old_lookup()["access"] == "verified-text"
        assert manage("rollback")["version"] == "1.65.0"
        assert not (target / "scripts/flagships.mjs").exists()
        assert old_lookup() == dict(original, pack="pack-mismatch")
        assert pack("rollback")["catalog"] == original["catalogVersion"]
        assert old_lookup()["access"] == "verified-text"
        assert manage("upgrade")["version"] == current
        assert old_lookup() == dict(current_result, pack="pack-mismatch")
        assert pack("upgrade", latest)["status"] == "matched"
        assert old_lookup()["access"] == "verified-text"
        assert pack("remove")["status"] == "removed"
        assert pack("status")["status"] == "absent"
        assert manage("remove")["status"] == "removed"
        assert manage("status")["status"] == "absent"
        assert note.read_bytes() == b"# Untouched design"
        assert manage("install")["version"] == current
        path = target / "references/flagships.md"
        path.write_bytes(b"local edit")
        assert "Edited skill" in manage("remove", reject=True) and path.read_bytes() == b"local edit"
        assert note.read_bytes() == b"# Untouched design"
        return {"version": current, "baseline": "1.65.0", "textBytes": compact["spent"],
                "oldSkillFiles": len(files), "galleryFiles": len(list(p for p in packed.rglob("*") if p.is_file())),
                "verified": ["upgrade", "lock", "no-bundle", "new-only", "both", "damaged", "old-only",
                             "pack-upgrade", "pack-mismatch", "pack-rollback",
                             "rollback", "uninstall", "edited-file", "withdrawn", "relocated"]}


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run with Python assertions enabled")
    print(json.dumps(exercise(Path(sys.argv[1]).resolve() if sys.argv[1:] else ROOT / "dist")))
