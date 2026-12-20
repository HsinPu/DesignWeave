"""Build only the pinned, text-only relationships used by the installed skill."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = Path("skills/designweave/assets")
INDEX = ASSETS / "product-cases.json"
SCRIPT = ASSETS.parent / "scripts/product-cases.mjs"


def check(value, message):
    if not value:
        raise ValueError(message)


def build(root=ROOT):
    def read(path):
        return json.loads((root / path).read_text("utf-8"))

    catalog = read(ASSETS / "cases.json")
    companion = read(ASSETS / "extended-cases.json")
    sites = read("library/extended/sites.json")
    named = read(ASSETS / "flagship-index.json")
    base = {e["id"]: e for e in catalog["entries"]}
    products = {e["id"]: e for e in named["entries"]}
    check(len(base) == len(catalog["entries"]) == len(companion["entries"]) == 81 and
          len(products) == len(named["entries"]) == 5 and not base.keys() & products.keys(), "site IDs")
    check(set(base) == sites["versions"].keys() == sites["approvals"].keys() ==
          {e["id"] for e in companion["entries"]} and
          catalog["catalogVersion"] == companion["catalogVersion"], "site revisions")
    rows = read("library/products/relationships.json")
    check(len(rows) == 86 and {r["id"] for r in rows} == base.keys() | products.keys(), "one row per site")
    check(all(len({r[k] for r in rows}) == len(rows) for k in ("pattern", "protect", "inspect")), "repeated advice")
    for row in rows:
        key, action = row["id"], row["action"]
        check(set(row) == set("id role keys action subjects verbs pattern protect topics signals inspect".split()), key)
        check(re.fullmatch("[a-z][a-z-]{1,35}", row["role"]), key)
        for name in ("keys", "subjects", "verbs", "topics", "signals"):
            terms = row[name].split(" ") if name in ("topics", "signals") else row[name]
            check(1 <= len(terms) == len(set(terms)) <= 14 and all(
                re.fullmatch("[a-z][a-zA-Z0-9]{0,38}" if name == "keys" else r"[\w-]{2,32}", term)
                for term in terms), key + " invalid " + name)
        check(all(5 <= len(row[k]) <= 96 and not re.search(r"[\x00-\x1f<>]", row[k])
                  for k in ("pattern", "protect", "inspect")), key + " length")
        if key in base:
            entry = base[key]
            check(key not in catalog["revoked"] and
                  any(action in state["actions"] for state in entry["states"]), key + " action")
            version = sites["versions"][key]
            row["layout"] = entry["version"]
        else:
            entry = products[key]
            version = entry["version"]
            check(key + "@" + version not in named["revoked"] and any(
                a["flow"] == action and row["keys"] == a["requires"] and row["role"] in a["roles"]
                for a in entry["actions"]), key + " flow")
        check(re.fullmatch(r"\d+\.\d+\.\d+", version), key + " version")
        row["version"] = version
    index = dict(schemaVersion=1, catalog=catalog["catalogVersion"], named=named["version"],
                 caseHash=hashlib.sha256((root / ASSETS / "cases.json").read_bytes()).hexdigest(), entries=rows)
    data = (json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    check(len(data) <= 65536, "product guidance too large")
    return data


PROFILES = Path("library/products/surfaces.json")
SURFACES = ASSETS / "structural-index.json"
ADAPTER = ASSETS.parent / "scripts/sr-catalog.mjs"
KEYS = "navigation controls above target title tone sections rows fields regions tables media".split()


def profiles(relationships, root=ROOT):
    """Validate the reviewed observations against the approved inputs, then pack numbers only."""
    raw = (root / PROFILES).read_bytes()
    doc = json.loads(raw)
    rows = json.loads(relationships)
    check(doc["schema"] == 1 and doc["sizes"] == [[1440, 900], [390, 844]], "wrong measurements")
    check(len(doc["entries"]) == len(rows["entries"]) == 86, "incomplete profile")
    names = {"library/extended/sites.json", "examples/site.js", "examples/site.css", "library/extended/workflows.json"}
    names.update(str(ASSETS / f"{name}.json").replace("\\", "/")
                 for name in ("cases", "extended-cases", "product-cases", "flagship-lock", "flagship-pack"))
    packed = []
    for original, entry in zip(rows["entries"], doc["entries"]):
        key, version = original["id"], original["version"]
        check((entry["id"], entry["version"]) == (key, version), key + " profile version")
        if "layout" in original:
            names.add(f"examples/{key}/index.html")
            views = ["home", "workbench"]
        else:
            names.add(f"library/flagships/{key}/site/index.html")
            product = json.loads((root / ASSETS / f"flagship-{key}.json").read_bytes())
            check(version == product["version"] and len(product["patterns"]) == 5, key + " product")
            views = ["home"] + [p["view"] for p in product["patterns"]]
        expected = [(w, v) for w, _ in doc["sizes"] for v in views]
        check([(s["width"], s["view"]) for s in entry["samples"]] == expected, key + " view order")
        samples = []
        for observation in entry["samples"]:
            check(set(observation) == set(KEYS) | {"width", "view"}, key + " measurement keys")
            check(observation["navigation"] in ("none", "row", "left", "right") and
                  observation["tone"] in ("light", "dark"), key + " navigation or contrast")
            check(all(type(observation[k]) is int and 0 <= observation[k] < 20000
                      for k in KEYS if k not in ("navigation", "tone")), key + " sample range")
            check(observation["above"] <= observation["controls"] and observation["title"] > 0,
                  key + " visible controls")
            samples.append([observation[k] for k in KEYS])
        packed.append([key, version, views, samples])
    check(set(doc["inputs"]) == names, "profile source set")
    for name in sorted(names):
        check(hashlib.sha256((root / name).read_bytes()).hexdigest() == doc["inputs"][name],
              "stale measured source " + name)
    data = dict(schemaVersion=1, measurements=hashlib.sha256(raw).hexdigest(),
                products=hashlib.sha256(relationships).hexdigest(), columns=KEYS, sizes=doc["sizes"], rows=packed)
    encoded = (json.dumps(data, separators=(",", ":")) + "\n").encode()
    check(len(encoded) <= 65536, "profile budget")
    return encoded


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="prepare a review candidate, never approve it")
    args = parser.parse_args()
    raw = build()
    signature = hashlib.sha256(raw).hexdigest()
    print(f"86 product relationships / {len(raw)} bytes / {signature}")
    target = ROOT / INDEX
    if args.write:
        target.write_bytes(raw)
    else:
        check(target.read_bytes() == raw, "stale product index")
        check("const pin='" + signature + "'" in (ROOT / SCRIPT).read_text("utf-8"), "unreviewed product index")
    encoded = profiles(raw)
    pin = hashlib.sha256(encoded).hexdigest()
    print(f"86 structural profiles / {len(encoded)} bytes / {pin}")
    if args.write:
        (ROOT / SURFACES).write_bytes(encoded)
    else:
        check((ROOT / SURFACES).read_bytes() == encoded, "stale structural profile")
        check("const pin='" + pin + "'" in (ROOT / ADAPTER).read_text("utf-8"), "unreviewed structural profile")


if __name__ == "__main__":
    main()
