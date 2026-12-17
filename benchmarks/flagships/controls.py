"""Diagnostic only. Exercise complete original sentences via separate installed CLI processes."""
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess
import sys
from study import ROOT, PIN, SEAL, load_packs, tasks, write, digest, HERE


def command(home, script, args, data=b"", failed=False):
    path = home / ".agents/skills/designweave/scripts" / (script + ".mjs")
    result = subprocess.run(["node", path, *args], cwd=home, capture_output=True, input=data, timeout=30)
    assert result.returncode == (2 if failed else 0), script
    return json.loads(result.stdout) if not failed else None


def check(private, dist, target):
    subprocess.run(["node", HERE / "freeze.mjs", dist, private], check=True, cwd=ROOT, capture_output=True)
    value = private.read_bytes()
    assert digest(value) == SEAL["sha256"]
    data = json.loads(value)
    packs = load_packs(dist)
    routes = []
    limits = []
    access = {}
    with TemporaryDirectory(prefix="dw-controls-") as tmp:
        base = Path(tmp)
        for arm, (skill, gallery) in packs.items():
            home = base / arm
            for key, raw in skill.items():
                write(home / ".agents/skills/designweave" / key, raw)
            for key, raw in gallery.items():
                write(home / "flagships" / key, raw)
            assert len(json.loads(skill["assets/cases.json"])["entries"]) == 81
            if arm == "V":
                assert "scripts/flagships.mjs" not in skill
                access[arm] = "legacy"
            else:
                raw = command(home, "flagships", ["--stdin"],
                              b'{"mode":"create","enabled":true,"text":"GPU metrics"}')
                if arm == "F":
                    assert raw["use"] and raw["use"][0]["flow"] == "ops-02"
                    assert command(home, "flagships", ["--verify-gallery", home / "flagships"])["count"] == 44
                    access[arm] = "patterns-and-gallery"
                else:
                    assert not raw["use"] and not gallery
                    assert ("Modelbay" in skill["SKILL.md"].decode()) == (arm == "S")
                    assert not any(k.startswith("assets/flagship-") for k in skill)
                    access[arm] = "titles" if arm == "S" else "disabled"
        for t, arm, r, seed in tasks(data):
            if t["id"].startswith("n"):
                continue
            prompt = t["prompt"]
            host = base / arm
            result = command(host, "auto-redesign", ["route", "--request", prompt])
            if t["id"].startswith("l"):
                assert not result["write"]
                stopped = command(host, "auto-redesign", ["run", "--request", prompt, "--root", host])
                assert stopped["status"] == "not-started" and stopped["files"] == []
                limits.append([t["id"], r, result["route"], stopped["status"]])
            else:
                routes.append([t["id"], arm, r, result["route"], result["write"]])
        bad = base / "F" / "flagships/catalog.js"
        bad.write_bytes(b"{broken")
        command(base / "F", "flagships", ["--verify-gallery", bad.parent], failed=True)
    assert len(routes) == 216 and len(limits) == 18
    report = {"scope": "fixture-routing-only", "candidate": PIN["version"], "holdout": SEAL["sha256"],
              "armAccess": access, "routes": routes, "limits": limits,
              "authorized": sum(1 for row in routes if row[-1]), "rejectedDamagedGallery": True}
    write(target, json.dumps(report, indent=2) + "\n")
    print(json.dumps({"counts": dict(Counter(x[3] for x in routes)), "limits": dict(Counter(x[2] for x in limits)),
                      "access": access, "authorized": report["authorized"]}))


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run with assertions enabled")
    check(Path(sys.argv[1]).resolve(), ROOT / "dist", Path(sys.argv[2]))
