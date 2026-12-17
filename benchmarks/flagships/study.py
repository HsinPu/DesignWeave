"""Issue isolated offline workspaces for independent users of the frozen Skill.

No inference, credentials or criteria in the delivery folders. Keep the ledger private.
Give a worker only its own input folder. Use a host sandbox to hide sibling directories
and the source tree. A convenient local copy alone does not enforce host isolation.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from secrets import token_hex
import subprocess
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PIN = json.loads((HERE / "candidate.json").read_bytes())
BASE = json.loads((HERE / "baseline.json").read_bytes())
SEAL = json.loads((HERE / "seal.json").read_bytes())


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as output:
        output.write(data if isinstance(data, bytes) else data.encode())


def digest(data):
    return sha256(data).hexdigest()


def bundle(path, prefix, known):
    assert path.is_file() and not path.is_symlink() and digest(path.read_bytes()) == known[path.name]
    files = {}
    with ZipFile(path) as z:
        for m in z.infolist():
            name = m.filename.removeprefix(prefix + "/")
            assert name != m.filename and name not in files and "\\" not in name and ":" not in name
            assert not {".", "..", ""}.intersection(name.split("/")) and m.file_size < 2_000_000
            assert (m.external_attr >> 16) & 0o170000 in (0, 0o100000)
            files[name] = z.read(m)
    return files


def load_packs(dist, pin=PIN):
    name = "DesignWeave-" + pin["version"]
    new = bundle(dist / (name + "-skill.zip"), "designweave", pin["archives"])
    images = bundle(dist / (name + "-flagships.zip"), "flagships", pin["archives"])
    old = bundle(dist / ("DesignWeave-" + BASE["version"] + "-skill.zip"), "designweave", BASE["archives"])
    assert new["assets/cases.json"] == old["assets/cases.json"]
    briefs = []
    for item in json.loads(new["assets/flagship-index.json"])["entries"]:
        p = json.loads(new["assets/flagship-" + item["id"] + ".json"])
        briefs.append("- " + p["name"] + " · " + item["title"])
    # Same runtime in O and S. Withhold all five products and their rules. Programs
    # run as opaque tools. The host disables optional adoption for these two arms.
    restricted = {k: v for k, v in new.items() if not k.startswith("assets/flagship-")
                  and k != "references/flagships.md"}
    restricted["references/spec.md"] = restricted["references/spec.md"].split(
        "## 選用的旗艦引用".encode())[0]
    lines = restricted["SKILL.md"].decode().splitlines()
    assert sum("references/flagships.md" in line for line in lines) == 1

    def limited(summary):
        lines2 = [line if "references/flagships.md" not in line else
                  ("另有以下名稱與類型可供參考。\n\n" + "\n".join(briefs) if summary else "")
                  for line in lines]
        return {**restricted, "SKILL.md": ("\n".join(lines2) + "\n").encode()}

    return {"V": (old, {}), "O": (limited(False), {}), "S": (limited(True), {}), "F": (new, images)}


def tasks(data):
    for i, item in enumerate(data["tasks"]):
        for r in range(3):
            offset = (i + r) % 4
            for arm in ("VOSF"[offset:] + "VOSF"[:offset]):
                yield item, arm, r + 1, 1000 + i * 3 + r
    for kind in ("limits", "natural"):
        for i, item in enumerate(data[kind]):
            for r in range(3):
                yield item, "F", r + 1, (2000 if kind == "limits" else 3000) + i * 3 + r


def fingerprints(files):
    return {name: digest(value if isinstance(value, bytes) else value.encode()) for name, value in files.items()}


def issue(private, destination, dist, selected, release_seal=None):
    args = ["node", HERE / "freeze.mjs", dist, private]
    if release_seal is not None:
        args.append(release_seal)
    checked = json.loads(subprocess.run(args, check=True, cwd=ROOT, stdout=subprocess.PIPE).stdout)["trial"]
    pin = PIN if release_seal is None else json.loads((HERE / "revision.json").read_bytes())
    assert checked["candidate"] == pin["version"]
    raw = private.read_bytes()
    assert digest(raw) == (SEAL["sha256"] if release_seal is None else release_seal)
    data = json.loads(raw)
    arms = load_packs(dist, pin)
    all_rows = {f"{t['id']}-{r}-{a}": (t, a, r, s) for t, a, r, s in tasks(data)}
    assert len(all_rows) == 264
    assert len(selected) == len(set(selected)) and set(selected) <= set(all_rows)
    assert not destination.exists() and not destination.resolve().is_relative_to(ROOT.resolve())
    assert destination.resolve() == destination.absolute() and destination.parent.is_dir()
    destination.mkdir(mode=0o700)
    ledger = []
    for key, (t, a, r, seed) in all_rows.items():
        if selected and key not in selected:
            continue
        name = token_hex(9)
        home = destination / name
        home.mkdir()
        files = t.get("files", {})
        assert set(files) <= {"site.css", "index.html", "help.html"}
        (home / "site").mkdir()
        for file, value in files.items():
            write(home / "site" / file, value)
        skill, gallery = arms[a]
        for file, value in skill.items():
            write(home / ".agents/skills/designweave" / file, value)
        for file, value in gallery.items():
            write(home / "flagships" / file, value)
        write(home / "request.txt", t["prompt"])
        restricted = a in ("S", "O")
        ledger.append({"key": key, "id": name, "seed": seed, "request": digest(t["prompt"].encode()),
                       "source": fingerprints(files), "runtime": fingerprints(skill), "gallery": fingerprints(gallery),
                       "restricted": restricted, "args": {"flagships": {"disabled": True}} if restricted else {}})
        print(key, name)
    write(destination / "ledger.json", json.dumps({"seal": digest(raw), "candidate": checked["candidate"],
          "freeze": checked["freeze"], "runs": ledger}, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("private", type=Path)
    parser.add_argument("new_directory", type=Path)
    parser.add_argument("rows", nargs="*")
    parser.add_argument("--dist", type=Path, default=ROOT / "dist")
    parser.add_argument("--release-seal", help="Independent SHA-256 of new held-out tasks for the revised release")
    if not __debug__:
        raise SystemExit("Run with Python assertions enabled")
    args = parser.parse_args()
    issue(args.private.resolve(), args.new_directory.absolute(), args.dist.resolve(), args.rows, args.release_seal)
