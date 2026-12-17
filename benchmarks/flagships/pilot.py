"""Reconcile the G8 pilot from private inputs. Emit aggregates and receipts only.

This is a retrospective audit of six separate forward trials, not an eligible ledger.
The tiny pilot, route diagnostics and inert discovery probe all remain out of score().
"""
from collections import Counter
from itertools import combinations
import json
from pathlib import Path
import subprocess
import sys

from study import ROOT, HERE, SEAL, PIN, digest, tasks, load_packs, fingerprints


def reader(path):
    assert path.is_file() and not path.is_symlink() and path.stat().st_nlink == 1
    return path.read_bytes()


def read(path):
    return json.loads(reader(path))


def tree(path):
    assert path.absolute() == path.resolve()
    return {k.relative_to(path).as_posix(): digest(reader(k)) for k in path.rglob("*") if k.is_file()}


def blind_checks(folder, trial):
    runs = read(folder / "run.json")
    assert len(runs) == 8
    assert {(x["key"], x["width"]) for x in runs} == {
        (key, width) for key in trial for width in [390, 1440]}
    images = {}
    for row in runs:
        key = row["key"]
        assert row["receipt"] == trial[key]["index.html"]
        assert not row["fail"] and not row["errors"]
        assert len(set(row["pass"])) == len(row["pass"]) == 19
        assert set(row["images"]) == {"active", "error", "start"}
        for state, (file, sha) in row["images"].items():
            assert file == row["caseId"] + "-" + state + ".png" and Path(file).name == file
            data = reader(folder / file)
            assert data.startswith(b"\x89PNG\r\n\x1a\n") and digest(data) == sha
            assert int.from_bytes(data[16:20], "big") == row["width"]
            images[key, row["width"], state] = sha
    assert len(set(images.values())) == len(images) == 24
    return images


def group_votes(folder, observations, images):
    judges = read(observations)
    labels = read(folder / "labels.json")
    assert len(labels) == len(judges) == 2 and len({r["reviewer"] for r in judges}) == 2
    assert all(labels[0][1][k] != labels[1][1][k] for k in labels[0][1])
    pairs = {"".join(sorted(p)): [] for p in combinations("VOSF", 2)}
    for judge, (directory, mapping) in zip(judges, labels, strict=True):
        assert judge["map"] == mapping and judge["folder"] == directory and judge["seen"] == len(images)
        assert len(set(mapping.values())) == len(mapping) == 4
        expected = {f"{name}-{width}-{state}.png": sha for name, key in mapping.items()
                    for (entry, width, state), sha in images.items() if key == entry}
        assert len(expected) == len(images)
        assert tree(Path(directory)) == expected
        seen = set()
        for vote in judge["votes"]:
            a, b, winner = [vote[v] for v in ("a", "b", "winner")]
            pair = "".join(sorted([mapping[a][-1], mapping[b][-1]]))
            assert pair not in seen and winner in (a, b, "tie") and vote["why"].strip()
            seen.add(pair)
            pairs[pair].append("tie" if winner == "tie" else mapping[winner][-1])
        assert seen == set(pairs)
    return {k: {"votes": values, "result": values[0] if len(set(values)) == 1 else "tie"}
            for k, values in pairs.items()}


def verify_preview(path, trial):
    checks = read(path)
    by_task = {"t17-1-F": ["original", "A", "B", "C"], "t18-1-F": ["original"]}
    assert len(checks) == 20
    assert {(x["key"], x["variant"], x["width"]) for x in checks} == {
        (k, v, w) for k, variants in by_task.items() for v in variants for w in [320, 390, 768, 1440]}
    for row in checks:
        key, variant, width = row["key"], row["variant"], row["width"]
        assert row["inputs"] == trial[key][variant]
        base = next(t for t in checks if t["key"] == key and t["width"] == width and t["variant"] == "original")
        assert row["help"] == base["help"] and row["inputs"]["help.html"] == base["inputs"]["help.html"]
        if variant != "original":
            assert row["overflow"] == 0
    return {k: {"previews": len(variants)-1, "widths": [320, 390, 768, 1440],
                "originalOverflowWidths": sorted(x["width"] for x in checks
                    if x["key"] == k and x["variant"] == "original" and x["overflow"] > 0),
                "unchanged": True} for k, variants in by_task.items()}


def summarize(holdout, lab, folder, discovery, dist):
    subprocess.run(["node", HERE / "freeze.mjs", dist, holdout], cwd=ROOT, check=True, stdout=subprocess.PIPE)
    source = read(holdout)
    packs = load_packs(dist)
    schedule = {f"{t['id']}-{r}-{a}": (t, a, r, seed) for t, a, r, seed in tasks(source)}
    ledger = read(lab / "ledger.json")
    assert ledger["seal"] == SEAL["sha256"] and len(ledger["runs"]) == 6
    refs = {"V": ["filters", "exhibition", "studio"], "O": ["filters"],
            "S": ["filters", "greenbar"], "F": ["filters"]}
    observations, trial, variants = {}, {}, {}
    for row in ledger["runs"]:
        key = row["key"]
        task, arm, n, seed = schedule[key]
        assert key not in observations and n == 1 and seed == row["seed"]
        home = lab / row["id"]
        assert home.resolve().parent == lab.resolve()
        assert row["request"] == digest(reader(home / "request.txt")) == digest(task["prompt"].encode())
        assert row["source"] == fingerprints(task["files"])
        assert row["runtime"] == tree(home / ".agents/skills/designweave") == fingerprints(packs[arm][0])
        assert row["gallery"] == tree(home / "flagships") == fingerprints(packs[arm][1])
        report = reader(home / "evidence/report.md")
        text = report.decode("utf8")
        site = tree(home / "site")
        obs = {"report": digest(report), "seedScheduled": seed, "flagshipContribution": "unproven",
               "legacySummaries": refs[arm] if task["mode"] != "auto" else []}
        assert all(s in text for s in obs["legacySummaries"])
        if task["mode"] == "create":
            assert set(site) == {"index.html"}
            trial[key] = site
            obs.update(output=site["index.html"], outcome="observed-working", checks=38)
            if arm == "F":
                assert "spent=922" in text and "No flagship adopted" in text
                obs.update(query="no-match", returnedBytes=922)
        else:
            assert site == row["source"]
            variants[key] = {"original": site}
            if task["mode"] == "preview":
                for label in "ABC":
                    variants[key][label] = tree(home / "previews" / label / "site")
                assert len({x["index.html"] for x in variants[key].values()}) == 4
                assert "spent 1009" in text and "No flagship adoption" in text
                obs.update(outcome="previews-only", query="no-match", returnedBytes=1009)
            else:
                assert read(home / "evidence/result.json") == {"status": "not-started", "route": "discuss", "files": []}
                obs.update(outcome="failed-not-started", query="not-reached")
        observations[key] = obs
    assert set(trial) == {"t16-1-" + a for a in "VOSF"} and set(variants) == {"t17-1-F", "t18-1-F"}
    images = blind_checks(folder, trial)
    pairs = group_votes(folder, lab / "opinions.json", images)
    preview = verify_preview(lab / "preview-checks.json", variants)
    routes = read(lab / "routing.json")
    assert routes["scope"] == "fixture-routing-only" and routes["candidate"] == PIN["version"]
    assert routes["holdout"] == SEAL["sha256"] and routes["rejectedDamagedGallery"] is True
    assert len(routes["routes"]) == 216 and len(routes["limits"]) == 18
    assert {f"{i}-{r}-{a}" for i, a, r, _, _ in routes["routes"]} == {k for k in schedule if k.startswith("t")}
    assert {f"{i}-{r}-F" for i, r, _, _ in routes["limits"]} == {k for k in schedule if k.startswith("l")}
    assert routes["authorized"] == 0 and not any(r[-1] for r in routes["routes"])
    assert all(r[-1] == "not-started" for r in routes["limits"])
    probe = read(discovery)
    assert probe["scope"] == "inert-first-request-only"
    expected = {t["id"]: t["shouldTrigger"] for t in source["natural"]}
    rows = probe["results"]
    assert len(rows) == 30
    assert {(r["id"], r["repeat"]) for r in rows} == {(k, n) for k in expected for n in [1, 2, 3]}
    assert all(expected[r["id"]] is r["expected"] and isinstance(r["bodyLoaded"], bool) for r in rows)
    assert probe.get("version", PIN["version"]) == PIN["version"]
    files = [lab / name for name in ("routing.json", "ledger.json", "opinions.json", "trial2.cjs",
             "preview2.cjs", "preview-checks.json")] + [folder / "run.json", folder / "labels.json", discovery]
    return {"schemaVersion": 1, "scope": "exploratory-only", "publication": "unverified",
            "candidate": PIN["version"], "freeze": probe["fingerprint"],
            "formal": {"runs": 0, "limitations": 0, "natural": 0, "completeTasks": 0, "netWins": None},
            "pilot": {"sessions": observations, "sites": preview, "checks": 152,
                      "distinctImages": len(images), "aiReviewers": 2, "pairs": pairs},
            "diagnostics": {"cli": probe["cli"], "routeOnly": dict(Counter(r[3] for r in routes["routes"])),
                "limitOnly": dict(Counter(r[2] for r in routes["limits"])), "writes": 0,
                "rejectedDamagedGallery": True,
                "inert": [{"shouldTrigger": v, "requests": sum(r["expected"] == v for r in rows),
                           "included": sum(r["expected"] == v and r["bodyLoaded"] for r in rows)}
                          for v in (True, False)]},
            "unknown": ["model sampling seed", "isolated host enforcement", "total tokens and elapsed time",
                        "complete read byte and repair counts", "paired task scores", "natural model selection"],
            "receipts": {f.name: digest(reader(f)) for f in files}}


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run with assertions enabled")
    result = summarize(*(Path(x).resolve() for x in sys.argv[1:]), ROOT / "dist")
    print(json.dumps(result, sort_keys=True, indent=2))
