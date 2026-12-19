"""Rebuild four local archives from the current source ZIP. Never update the approval list."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from install import ROOT, checked, extract
from tools.release import build, metadata, sha
from tools.flagship_pack import build as gallery


def run(cwd, *args, expect=0, data=None):
    proc = subprocess.run([str(a) for a in args], cwd=cwd, timeout=1800, capture_output=True, input=data,
                          env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"})
    if proc.returncode != expect:
        raise RuntimeError((proc.stdout + proc.stderr)[-4000:].decode("utf8", errors="replace"))
    return proc.stdout


def practice(clean, folder, baseline, release):
    """Verify issuance and rejection using invented inputs only. No agents or scores."""
    data = {"schemaVersion": 1, "tasks": [], "limits": [], "natural": []}
    for domain in ("ops", "admin", "work", "cut", "ai", "mixed"):
        for mode in ("create", "preview", "auto"):
            key = f't{len(data["tasks"])+1:02}'
            source = {} if mode == "create" else {"index.html": "", "help.html": "", "site.css": ""}
            data["tasks"].append({"id": key, "domain": domain, "mode": mode, "prompt": "fixture " + key,
                                  "criteria": ["test only"], "files": source})
    for prefix, kind, count in [("l", "limits", 6), ("n", "natural", 10)]:
        for i in range(count):
            key = f"{prefix}{i+1:02}"
            field = {"expected": "stop"} if prefix == "l" else {"shouldTrigger": i < 5}
            data[kind].append({"id": key, "prompt": "fixture " + key, **field})
    source = folder / "synthetic.json"
    source.write_bytes(json.dumps(data).encode())
    seal = sha(source.read_bytes())
    bundles = folder / "practice"
    bundles.mkdir()
    for name in release["archives"]:
        checked(baseline / name, release["archives"][name])
        shutil.copyfile(baseline / name, bundles / name)
    old = "DesignWeave-1.65.0-skill.zip"
    shutil.copyfile(baseline / old, bundles / old)
    target = folder / "issued"
    args = [sys.executable, "-B", "benchmarks/flagships/study.py", source, target,
            *("t01-1-" + arm for arm in "VOSF"), "--dist", bundles, "--release-seal"]
    prior = json.loads((clean / "benchmarks/flagships/seal.json").read_bytes())["sha256"]
    for wrong in (prior, sha(b"wrong task set")):
        run(clean, *args, wrong, expect=1)
        assert not target.exists()
    run(clean, *args, seal)
    record = json.loads((target / "ledger.json").read_bytes())
    assert record["candidate"] == release["version"] and record["seal"] == seal
    assert len(record["runs"]) == 4 and len({r["request"] for r in record["runs"]}) == 1
    for row in record["runs"]:
        arm = row["key"][-1]
        assert bool(row["gallery"]) == (arm == "F")
        assert row["restricted"] == (arm in "OS")
        assert ("assets/flagship-cut.json" in row["runtime"]) == (arm == "F")
        assert not (target / row["id"] / "ledger.json").exists()
    # Issuing requests does not complete them. A properly bound but empty report must still fail.
    private = folder / "empty-trial"
    private.mkdir()
    empty = {"schemaVersion": 1, "freeze": record["freeze"], "runs": [], "limits": [],
             "discovery": [], "ballots": [], "compatibility": True, "matrix": True,
             "meta": {k: sha(("fixture-" + k).encode()) for k in ("model", "host", "settings")}}
    packet = json.dumps(empty).encode()
    (private / "ledger.json").write_bytes(packet)
    audit = ["node", "benchmarks/flagships/delivery.mjs", "--require-publication", "--ledger", private,
             "--hash", sha(packet), "--holdout", source, "--release-seal", seal]
    result = json.loads(run(clean, *audit, expect=2))["external"]
    assert result["publication"] == "unverified" and result["observed"]["runs"] == 0
    assert result["candidate"] == release["version"] and result["freeze"] == record["freeze"]
    (private / "ledger.json").write_bytes(packet + b" ")
    run(clean, *audit, expect=1)
    return {"issued": len(record["runs"]), "rejected": 2, "inference": 0, "empty": "blocked", "changed": "rejected"}


def check(folder, baseline=None, deps=False):
    dist = ROOT / "dist"
    stem = "DesignWeave-" + metadata(ROOT)
    initial = {name: sha(value) for name, value in {**build(), **gallery()}.items()}
    for name, value in initial.items():
        checked(dist / name, value)
    clean = extract(dist / (stem + "-source.zip"), folder, stem)
    assert not (clean / ".git").exists() and not (clean / "node_modules").exists()
    run(clean, sys.executable, "-B", "tools/release.py")
    run(clean, sys.executable, "-B", "tools/release.py", "--verify")
    run(clean, "node", "tools/flagship-build.mjs")
    run(clean, sys.executable, "-B", "tools/flagship_pack.py")
    run(clean, sys.executable, "-B", "tools/flagship_pack.py", "--verify")
    for name, value in initial.items():
        checked(clean / "dist" / name, value)
    pinned = json.loads((clean / "benchmarks/flagships/candidate.json").read_bytes())
    release = json.loads((clean / "benchmarks/flagships/revision.json").read_bytes())
    successor = json.loads((clean / "benchmarks/extended/runtime.json").read_bytes())
    assert stem == "DesignWeave-" + successor["version"]
    # The original comparison used the same sites in both historical builds.
    # Verify that lineage separately from the newly reviewed, integrated sites.
    previous = release["archives"]["DesignWeave-" + release["version"] + "-sites.zip"]
    assert previous == pinned["archives"]["DesignWeave-" + pinned["version"] + "-sites.zip"]
    history = clean / "benchmarks/products/history"
    archive = checked(history / "1.95.0-runtime.json", "9e5104ebab8d247c86d180f13401e453e605404a30f14806e14c4444aca115cb")
    integrated = json.loads(archive.read_bytes())
    assert integrated["version"] == "1.95.0"
    assert successor["previous"] == sha(archive.read_bytes())
    checked(history / "1.95.0-gallery-matrix.json", integrated["products"]["matrix"])
    assert previous == integrated["websites"]["previousArchive"]
    prior_products = release["archives"]["DesignWeave-" + release["version"] + "-flagships.zip"]
    assert prior_products == integrated["products"]["previousArchive"]
    for kind, field in (("sites", "websites"), ("flagships", "products")):
        parent = integrated["archives"]["DesignWeave-1.95.0-" + kind + ".zip"]
        assert parent == successor[field]["previousArchive"] != initial[stem + "-" + kind + ".zip"]
    checked(clean / "benchmarks/flagships/gallery-matrix.json", successor["products"]["matrix"])
    for key, path in {"runtime": "examples/site.js", "index": "examples/index.html",
                      "evidence": "library/extended/sites.json"}.items():
        checked(clean / path, successor["websites"][key])
    for suffix in ("sites", "skill", "flagships"):
        name = stem + "-" + suffix + ".zip"
        assert initial[name] == successor["archives"][name]
    packed = extract(clean / "dist" / (stem + "-flagships.zip"), folder / "gallery", "flagships")
    skill = extract(clean / "dist" / (stem + "-skill.zip"), folder / "project/.agents/skills", "designweave")
    assert not list(skill.rglob("*.webp")) and not list(skill.rglob("*.html"))
    assert not (skill / "benchmarks").exists()
    outcome = json.loads(run(folder, "node", skill / "scripts/flagships.mjs", "--verify-gallery", packed))
    assert outcome["count"] == 44 and outcome["status"] == "verified-files"
    matrix = json.loads((clean / "benchmarks/flagships/gallery-matrix.json").read_bytes())
    assert outcome["version"] == successor["products"]["catalog"] == matrix["catalog"]
    assert outcome["version"] != release["catalog"]
    # Query the visible gallery names through the installed reader, without the source tree.
    content = (packed / "catalog.js").read_text(encoding="utf8")
    assert content.startswith("window.weaveCatalog=")
    products = json.loads(content.removeprefix("window.weaveCatalog="))
    def lookup(**query):
        payload = json.dumps({"mode": "create", "enabled": True, **query}, ensure_ascii=False).encode()
        got = json.loads(run(folder, "node", skill / "scripts/flagships.mjs", "--stdin", data=payload))
        assert got["catalog"] == outcome["version"] and not got["receipts"]
        assert len(got["needs"]) == 1 and not got["needs"][0]["verified"]
        return got

    seen = set()
    for product in products:
        for flow, title in product["flows"]:
            assert flow not in seen and flow.startswith(product["id"] + "-")
            for got in (lookup(text=title), lookup(needs=[{"id": "N1", "text": "requested task", "flow": flow}])):
                assert not got["blocked"] and got["status"] == "planned"
                assert [(u["flow"], u["evidence"]) for u in got["use"]] == [(flow, "summary")]
            denied = lookup(text=title, slots=[])
            assert denied["blocked"] and not denied["use"]
            assert denied["needs"][0]["status"] == "uncovered"
            assert [r["reason"] for r in denied["rejected"]] == ["missing-capability"]
            seen.add(flow)
    assert len(seen) == 25
    command = ["node", "benchmarks/flagships/delivery.mjs"]
    decision = json.loads(run(clean, *command))
    assert not decision["formal"]["runs"] and decision["publication"] == "unverified"
    assert json.loads(run(clean, *command, "--require-publication", expect=2)) == decision
    installed = issuance = None
    if baseline:
        lock = json.loads((clean / "skills/designweave/assets/cases-lock.json").read_bytes())
        current = f"DesignWeave-cases-{lock['catalogVersion']}.zip"
        shutil.copyfile(checked(dist / current, lock["archiveSha256"]), clean / "dist" / current)
        installed = json.loads(run(clean, sys.executable, "-B", "benchmarks/flagships/install.py", baseline))
        assert set(installed["verified"]) == {
            "upgrade", "lock", "no-bundle", "new-only", "both", "damaged", "old-only",
            "pack-upgrade", "pack-mismatch", "pack-rollback", "rollback", "uninstall",
            "edited-file", "withdrawn", "relocated",
        }
        issuance = practice(clean, folder, baseline, release)
    if deps:
        npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
        if not npm:
            raise RuntimeError("npm not found for optional offline tests")
        for home in (clean, clean / "benchmarks/react"):
            run(home, npm, "ci", "--offline", "--no-audit", "--no-fund", "--ignore-scripts")
    return {"version": decision["version"], "rebuilt": initial, "gallery": outcome, "install": installed,
            "titles": len(seen), "codes": len(seen), "missingCapabilitiesBlocked": len(seen),
            "publication": decision["publication"], "offlineDependencies": deps, "syntheticIssuance": issuance}


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run with assertions enabled")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path, help="Verified earlier archives for upgrade tests")
    parser.add_argument("--keep", action="store_true", help="Retain the new private test directory")
    parser.add_argument("--offline-deps", action="store_true", help="Install locked test dependencies from cache")
    args = parser.parse_args()
    if args.offline_deps and not args.keep:
        parser.error("--offline-deps requires --keep")
    old = args.baseline.resolve() if args.baseline else None
    if args.keep:
        base = Path(tempfile.mkdtemp(prefix="dw-rebuild-")).resolve()
        print("Retained test directory", base, file=sys.stderr, flush=True)
        result = check(base, old, args.offline_deps)
        result["folder"] = str(base)
    else:
        with tempfile.TemporaryDirectory(prefix="dw-rebuild-") as temp:
            result = check(Path(temp).resolve(), old)
    print(json.dumps(result, indent=2))
