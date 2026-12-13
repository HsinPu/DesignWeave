"""Validate original case sources, record browser evidence, and gate publication."""
import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import re
import struct
import subprocess

from jsonschema import Draft202012Validator

if __package__:
    from .case_paths import direct_path
    from .web_image import inspect_webp
else:
    from case_paths import direct_path
    from web_image import inspect_webp

ROOT = Path(__file__).resolve().parents[1]
SHARED = ("site.css", "site.js")
SIZES = [[390, 844], [1440, 900], [320, 768], [768, 1024]]
ID = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*")
OUTCOMES = {"text", "value", "visible", "attribute", "checked", "count"}


def check(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    check(path.is_file() and path.resolve() == path and path.stat().st_nlink == 1,
          f"Missing or indirect file {path.name}")
    return path.read_bytes()


def load(path):
    return json.loads(read(path).decode("utf-8"))


def encode(value, compact=False):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=None if compact else 2,
                       separators=(",", ":") if compact else None) + "\n").encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def checked_schema(root, name):
    schema = load(root / "library/schema" / (name + ".schema.json"))
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)


def case_bytes(path):
    data = read(path)
    if path.suffix == ".webp":
        inspect_webp(data)
        return data
    return data.decode("utf-8").replace("\r\n", "\n").encode()


def validate_source(root, record, plan, taxonomy):
    key = record["id"]
    base = root / "examples" / key
    for field in ("industry", "page", "style", "devices"):
        terms = record[field] if isinstance(record[field], list) else [record[field]]
        check(set(terms) <= taxonomy[field].keys(), f"{key}: unknown {field}")
    check(set(record["devices"]) == {"mobile", "desktop"}, f"{key}: both layouts required")
    expected = [f"examples/{key}/{name}" for name in record["files"]]
    expected.extend(f"examples/{name}" for name in SHARED)
    artwork = {name for name in record["files"] if name.endswith(".webp")}
    check(artwork == {credit.split()[0] for credit in record["rights"]["credits"]},
          f"{key}: missing or unexpected artwork credit")
    check(record["entry"] in record["files"] and sorted(plan.get("files", [])) == sorted(expected) and
          not plan.get("origin") and plan.get("sizes") == SIZES[:2], f"{key}: invalid fixture list")
    check({f.name for f in base.iterdir()} == set(record["files"]) | {"check.json"},
          f"{key}: undeclared files")
    tests = {c["id"]: c for c in plan["cases"]}
    check(len(tests) == len(plan["cases"]) and all(c["path"] == f"examples/{key}/index.html"
          for c in tests.values()), f"{key}: invalid test entry")
    seen, pairs, actions = set(), set(), set()
    for state in record["states"]:
        sid, pos = state["id"], state["step"]
        pair = (state["test"], pos)
        check(sid not in seen and pair not in pairs and state["source"] in record["files"],
              f"{key}: duplicate state or invalid file {sid}")
        seen.add(sid)
        pairs.add(pair)
        test = tests.get(state["test"])
        check(test and pos <= len(test["steps"]), f"{key}: invalid state location {sid}")
        assertion = test["steps"][pos-1] if pos else ["visible", test["see"][0]]
        check(assertion[0] in OUTCOMES and encode(state["assert"]) == encode(assertion),
              f"{key}: missing or stale assertion for {sid}")
        actions.update(state["actions"])
    check("start" in seen and any(s["id"] == "start" and s["step"] == 0 for s in record["states"])
          and actions and actions <= taxonomy["actions"].keys(), f"{key}: missing entry or unknown actions")
    # Normalize only the text tracked in Git. Binary evidence remains byte-exact.
    identity = {k: v for k, v in record.items() if k != "status"}
    digests = {f: sha(case_bytes(base/f))
               for f in [*record["files"], "check.json"]}
    # Each site depends on the same navigation code and layout primitives.
    digests.update({f"examples/{f}": sha(case_bytes(root / "examples" / f)) for f in SHARED})
    return sha(encode([identity, taxonomy["semanticVersion"], digests]))


def sources(root=ROOT, selected=()):
    tax = load(root / "library/taxonomy.json")
    validator = checked_schema(root, "case")
    entries = []
    for path in sorted((root / "library/cases").iterdir()):
        check(path.is_dir() and path.resolve() == path and ID.fullmatch(path.name), "Invalid case directory")
        if selected and path.name not in selected:
            continue
        record = load(path / "case.json")
        validator.validate(record)
        check(path.name == record["id"], f"Incorrect case ID {path.name}")
        plan = load(root / "examples" / path.name / "check.json")
        digest = validate_source(root, record, plan, tax)
        entries.append({"example": record, "plan": plan, "digest": digest})
    check(entries and (not selected or len(entries) == len(selected)), "Empty, unknown or duplicate selection")
    return entries


def validate_evidence(item, report, folder=None):
    record, plan = item["example"], item["plan"]
    key = record["id"]
    check(report["id"] == key and report["version"] == record["version"] and
          report["source"] == item["digest"], f"{key}: stale evidence")
    check(report["sizes"] == SIZES and report["checks"] == [
        {"test": c["id"], "steps": len(c["steps"])} for c in plan["cases"]], f"{key}: incomplete checks")
    env = report["environment"]
    check(env["browser"] and env["platform"] and env["locale"] == "zh-TW" and env["scale"] == 1,
          f"{key}: missing environment")
    shots = report["images"]
    expected = {f"{s['id']}/{w}x{h}.png": (w, h) for s in record["states"] for w, h in SIZES[:2]}
    check(expected.keys() == shots.keys(), f"{key}: incomplete preview set")
    for filename, (width, height) in expected.items():
        check(re.fullmatch("[0-9a-f]{64}", shots[filename]), f"{key}: invalid digest")
        if folder:
            data = read(folder / "previews" / key / filename)
            check(sha(data) == shots[filename] and data.startswith(b"\x89PNG\r\n\x1a\n") and
                  struct.unpack(">I", data[16:20])[0] == width and
                  height <= struct.unpack(">I", data[20:24])[0] <= 8192, f"{key}: changed image {filename}")


def approved(root=ROOT, folder=None, selected=()):
    items = sources(root, selected)
    for item in items:
        record = item["example"]
        key = record["id"]
        check(record["status"] == "published", f"{key}: unpublished")
        receipt = load(root / "library/cases" / key / "approval.json")
        check(receipt["reviewer"].strip() and dt.date.fromisoformat(receipt["date"]), f"{key}: missing review")
        validate_evidence(item, receipt["evidence"], folder)
        item["approval"] = receipt
    return items


def approve(folder, reviewer, root=ROOT, selected=()):
    check(reviewer and reviewer.strip(), "Name the reviewer")
    records = []
    for item in sources(root, selected):
        record = item["example"]
        key = record["id"]
        check(record["status"] == "review", f"{key}: expected review version")
        evidence = load(folder / (key + ".json"))
        validate_evidence(item, evidence, folder)
        base = root / "library/cases" / key
        if (base / "approval.json").exists():
            last = load(base / "approval.json")["evidence"]["version"]
            check(tuple(map(int, record["version"].split("."))) > tuple(map(int, last.split("."))),
                  f"{key}: increase version before approving changed material")
        today = dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).date()
        records.append((base, record, {"date": today.isoformat(), "reviewer": reviewer, "evidence": evidence}))
    for base, record, receipt in records:
        record["status"] = "published"
        (base / "approval.json").write_bytes(encode(receipt))
        (base / "case.json").write_bytes(encode(record))
    approved(root, folder, selected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["check", "capture", "approve", "verify"])
    parser.add_argument("folder", nargs="?", type=Path)
    parser.add_argument("--reviewer")
    parser.add_argument("--ids", nargs="+", default=[])
    args = parser.parse_args()
    folder = direct_path(args.folder) if args.folder else None
    check((args.action == "check") == (folder is None), "Supply a folder except for check")
    if args.action == "capture":
        items = sources(selected=args.ids)
        check(folder.resolve() == folder, "Indirect destination")
        folder.mkdir(parents=True, exist_ok=False)
        subprocess.run(["node", "tools/render-cases.mjs"], cwd=ROOT, check=True,
                       input=encode({"cases": items, "folder": str(folder)}))
        for item in items:
            validate_evidence(item, load(folder / (item["example"]["id"] + ".json")), folder)
    elif args.action == "approve":
        approve(folder, args.reviewer, selected=args.ids)
    else:
        items = approved(folder=folder, selected=args.ids)
        print("Verified", len(items), "cases and", sum(len(i["approval"]["evidence"]["images"])
                                                        for i in items), "image references")


if __name__ == "__main__":
    main()
