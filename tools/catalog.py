"""Compile only verified, public summaries. No files from the evaluation suite."""
import argparse
import re

if __package__:
    from .library import ROOT, ID, approved, check, encode, load, read, sha
else:
    from library import ROOT, ID, approved, check, encode, load, read, sha


def summaries(items):
    for item in items:
        case = item["example"]
        summary = {k: case[k] for k in ("id", "family", "version", "title", "page", "industry", "style",
                                        "devices", "task", "useWhen", "avoidWhen")}
        summary["states"] = [{k: state[k] for k in ("id", "actions", "patterns")} for state in case["states"]]
        summary["source"] = item["digest"]
        yield summary


def catalog(root=ROOT):
    config = load(root / "library/catalog.json")
    check(set(config) == {"schemaVersion", "packId", "catalogVersion", "revoked"} and
          config["schemaVersion"] == 1 and ID.fullmatch(config["packId"]) and
          re.fullmatch(r"\d+\.\d+\.\d+", config["catalogVersion"]), "Unsupported catalog configuration")
    removed = config["revoked"]
    check(isinstance(removed, list) and all(ID.fullmatch(x) for x in removed), "Invalid withdrawals")
    ids = [p.name for p in (root / "library/cases").iterdir() if p.name not in removed]
    check(ids, "No active cases")
    tax = load(root / "library/taxonomy.json")
    for category in ("actions", "page", "industry", "style", "devices"):
        terms = set()
        for key, aliases in tax[category].items():
            check(ID.fullmatch(key) and isinstance(aliases, list) and aliases, f"Invalid taxonomy key {key}")
            for alias in aliases:
                term = alias.casefold().strip()
                check(term and term not in terms, f"Empty or ambiguous alias: {term}")
                terms.add(term)
    data = encode({**config, "taxonomy": tax, "entries": list(summaries(approved(root, selected=ids)))},
                  compact=True)
    check(len(data) <= 256 * 1024, "Index exceeds 256 KiB")
    return data


def compile_index(root=ROOT, verify=False):
    data = catalog(root)
    assets = root / "skills/designweave/assets"
    path = assets / "cases.json"
    lock = assets / "cases-lock.json"
    signature = {"indexSha256": sha(data)}
    if verify:
        check(read(path) == data and load(lock)["indexSha256"] == sha(data), "Index is stale")
    else:
        if lock.exists() and load(lock)["indexSha256"] == sha(data):
            signature = load(lock)
        if path.exists() and read(path) != data:
            current = load(path)["catalogVersion"]
            proposed = load(root / "library/catalog.json")["catalogVersion"]
            check(tuple(map(int, proposed.split("."))) > tuple(map(int, current.split("."))),
                  "Raise catalogVersion before replacing a published index")
        path.write_bytes(data)
        lock.write_bytes(encode(signature))
    print("Verified case index" if verify else "Built case index", len(data), "bytes", sha(data))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    compile_index(verify=parser.parse_args().verify)
