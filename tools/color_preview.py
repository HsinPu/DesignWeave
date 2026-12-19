"""Build a portable gallery from reviewed case sources without editing examples/."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import re
from zipfile import ZipFile

import library
from site_colors import BASE, COVER, checked_scope, compile_profile, current_inventory
from palettes import ROOT, ASSETS, compile_index, publish
from release import archive, check, sha, sites_archive

UI = ROOT / "tools/colors"
OUT = ROOT / "dist/colors"
BINDINGS = ROOT / "library/bindings"
SKILL = ROOT / "skills/designweave"
PROPS = {"color", "background-color", "border-color", "fill", "stroke", "accent-color", "outline-color",
         "stop-color", "text-decoration-color", "caret-color", "--t", "--c", "--stripe", "--line", "--muted", "--accent"}


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def checked_files():
    active = library.approved(ROOT)
    entries = library.load(ASSETS / "cases.json")
    needed = {"LICENSE", "skills/designweave/assets/cases.json", "examples/index.html",
              "examples/site.css", "examples/site.js", "examples/previews/shots.json",
              "library/extended/sites.json", "library/taxonomy.json", "library/extended/navigation.js",
              "examples/previews/app.js", "examples/previews/style.css"}
    for item in active:
        row = item["example"]
        key = row["id"]
        needed.update(f"examples/{key}/{path}" for path in [*row["files"], "check.json"])
        needed.update(f"library/cases/{key}/{path}.json" for path in ("case", "approval"))
        needed.update(f"examples/previews/{key}-{suffix}.webp" for suffix in ("desktop", "mobile"))
    data = {path: library.read(ROOT / path) for path in needed}
    with ZipFile(BytesIO(sites_archive(data))) as z:
        return {item["example"]["id"]: item for item in active if item["example"]["id"] not in entries["revoked"]}, {
            "sites/" + name: z.read(name) for name in z.namelist()}


def read_binding(path):
    def unique(pairs):
        obj = {}
        for key, value in pairs:
            check(key not in obj and key not in ("__proto__", "prototype", "constructor"),
                  "Duplicate or unsafe binding field")
            obj[key] = value
        return obj

    return json.loads(library.read(path).decode("utf8"), object_pairs_hook=unique)


def validate_binding(row, item, roles, ids):
    key = item["example"]["id"]
    expected = {"schemaVersion", "caseId", "caseVersion", "source", "bindingVersion", "states",
                "tier", "protected", "scope", "variables", "components", "anchors", "samples"}
    check(set(row) == expected and row["schemaVersion"] == 1 and row["caseId"] == key and
          row["caseVersion"] == item["example"]["version"] and row["source"] == item["digest"] and
          re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}", row["bindingVersion"]),
          f"Stale case or binding {key}")
    check(row["states"] == [s["id"] for s in item["example"]["states"]], f"State mismatch {key}")
    check(row["tier"] in ("full", "partial", "none") and row["scope"].strip(), f"Missing scope {key}")
    check(isinstance(row["protected"], list) and all(isinstance(s, str) and s for s in row["protected"]),
          f"Bad protection {key}")
    if row["tier"] == "none":
        check(not any(row[k] for k in ("components", "variables", "anchors", "samples")), f"Unexpected overlay {key}")
        return
    check(row["anchors"] and len(set(row["samples"])) == len(row["samples"]) == 2 and
          set(row["samples"]) <= ids, f"Missing samples or anchors {key}")
    for anchor in row["anchors"]:
        check(set(anchor) == {"selector", "count"} and anchor["selector"] and type(anchor["count"]) is int and
              anchor["count"] > 0, f"Invalid anchor {key}")
    for var, role in row["variables"].items():
        check(re.fullmatch(r"--[a-z][a-z0-9-]*", var) and role in roles, f"Invalid variable {key}")
    for rule in row["components"]:
        check(set(rule) == {"selector", "style"} and rule["style"] and
              re.fullmatch(r"""[a-zA-Z0-9\.#_\-: ,\[\]\(\)="'~\*\+\^$>]+""", rule["selector"]),
              f"Invalid selector {key}")
        check(set(rule["style"]) <= PROPS and set(rule["style"].values()) <= set(roles), f"Invalid property {key}")


def css(binding):
    def declarations(values):
        return "".join(f"{prop}:var(--dw-{role.replace('.', '-')})!important;" for prop, role in values.items())
    scope = "html[data-dw-theme]"
    lines = [scope + "{" + declarations(binding["variables"]) + "}"]
    for rule in binding["components"]:
        selector = scope + " :is(" + rule["selector"] + ")"
        lines.append(selector + "{" + declarations(rule["style"]) + "}")
        if binding["tier"] == "partial" and "color" in rule["style"]:
            lines.append(selector + "{background-image:none!important;opacity:1!important;text-shadow:none!important}")
            lines.append(selector + " :is(span,strong,small,b,i,em){color:inherit!important}")
            lines.append(selector + "{box-shadow:inset 0 0 0 1px currentColor!important}")
    # Older bindings and partial previews use the same media boundary as profiles.
    return ("@media screen{\n" + "\n".join(lines) + "\n}\n").encode()


def native_print(source):
    # Filters switches its native theme for a screen preview. Reuse the two
    # approved native palettes on paper without replaying the theme button.
    text = source.decode()
    rules = []
    for theme, selector in (("light", ":root"), ("dark", ":root[data-theme=dark]")):
        values = re.findall(r"^" + re.escape(selector) + r"\s*(\{[^{}]*\})", text, re.MULTILINE)
        check(len(values) == 1 and f"color-scheme:{theme}" in values[0], "Review native print palette")
        rules.append(f":root[data-dw-print-theme={theme}]" + values[0])
    return ("@media print{\n" + "\n".join(rules) + "\n}\n").encode()


def js_bundle():
    # Two browser-safe modules only. Keep portable CLI filesystem access out of file://.
    parts = ["'use strict'\n;(function(){\n"]
    for source in ("color-core.mjs", "color-query.mjs"):
        text = (SKILL / "scripts" / source).read_text(encoding="utf8")
        text = re.sub(r"\Aimport \{[^}]+\} from './color-core.mjs'\n", "", text)
        text = re.sub(r"^export ", "", text, flags=re.M)
        check(not re.search(r"^(?:import|export) ", text, re.M), "Unexpected browser import")
        parts.append(text)
    parts.append("window.DW=Object.freeze({loadIndex,query,ranked,roles,modes,resolveEntry,contrast,hex,cssKey,digest})\n})()\n")
    return "\n".join(parts).encode()


def preview(candidate=None):
    files, _ = compile_index()
    publish(files, True)
    data = files[ASSETS / "palettes.json"].decode()
    lock = json.loads(files[ASSETS / "palettes-lock.json"])
    palette = json.loads(data)
    ids = {e["id"] for e in palette["entries"]}
    active, output = checked_files()
    inventory = {item['id']: item for item in current_inventory()}
    check(set(inventory) == set(active), 'Inventory mismatch')
    selected = {key for key, item in inventory.items() if candidate and item['phase'] == candidate}
    if candidate:
        check(selected, 'Unknown candidate phase')
    profiles = {}
    available = {}
    records = {}
    for path in sorted(BINDINGS.glob("*.json")):
        key = path.stem
        row = read_binding(COVER / key / 'candidate.json' if key in selected else path)
        check(key in active, f"Unknown case {key}")
        validate_binding(row, active[key], set(palette["roles"]), ids)
        if row['tier'] == 'full':
            profile = read_binding(COVER / key / 'coverage.json')
            checked_scope(row, profile, inventory[key], set(palette['roles']))
            profiles[key] = profile
        elif key in selected:
            raise ValueError(f'Incomplete candidate {key}')
        available[key] = row
    check(selected <= set(profiles), 'Missing candidate')
    for name in ["index.html", "studio.js", "studio.css", "bridge.js", "base.css"]:
        output[name] = library.read(UI / name)
    output["engine.js"] = js_bundle()
    for key, item in active.items():
        raw = item["example"]
        row = available.get(key)
        entry = {"id": key, "title": raw["title"], "family": raw["family"], "caseVersion": raw["version"],
                 "source": item["digest"], "tier": "none", "scope": "尚未建立對照，僅可開啟原作。"}
        if row:
            entry.update({k: row[k] for k in ("bindingVersion", "tier", "states", "samples", "scope", "protected")})
            entry["bindingHash"] = sha(encode(row).encode())
        records[key] = entry
        if not row or row["tier"] == "none":
            continue
        path = f"sites/{key}/"
        original = output[path + "index.html"].decode()
        # Paper Isle is the sole persistent fixture. Keep its preview shelf in
        # this frame only, even where file:// documents happen to share storage.
        if key == "paper-isle":
            reader = output[path + "app.js"]
            # Isolate persistence only. The reader and calendar share the classic script's
            # lexical bindings for the book collection, current page and in-frame shelf.
            check(reader.count(b"localStorage") == 2 and reader.count(b"localStorage.getItem(") == 1
                  and reader.count(b"localStorage.setItem(") == 1 and b"dwShelfPreview" not in reader,
                  "Review reader storage")
            local = b"const dwShelfPreview={v:null,getItem(){return this.v},setItem(k,v){this.v=v}}\n"
            output[path + "reader.js"] = local + reader.replace(b"localStorage.", b"dwShelfPreview.")
            check(original.count('src="app.js"') == 1, "Reader entry")
            original = original.replace('src="app.js"', 'src="reader.js"')
        check(original.count("</head>") == 1, f"Head marker {key}")
        meta = {"id": key, "source": item["digest"], "hash": entry["bindingHash"],
                "anchors": row["anchors"], "roles": palette["roles"], "tier": row["tier"],
                "areas": [c["selector"] for c in row["components"] if "color" in c["style"]]}
        layer = css(row)
        if key in profiles:
            profile = profiles[key]
            entry["coverageHash"] = meta["coverageHash"] = sha(encode(profile).encode())
            entry["routes"] = meta["routes"] = profile["routes"]
            if profile["phase"] != 'regression':
                layer = b''
            layer += compile_profile(row, profile)
        output[path + "binding.js"] = ("window.dwBinding=" + encode(meta) + "\n").encode()
        if key == "filters":
            layer += native_print(output[path + "filters.css"])
        output[path + "binding.css"] = layer
        head = ('<link rel="stylesheet" data-dw href="../../base.css">'
                '<link rel="stylesheet" data-dw href="binding.css">'
                '<script defer src="binding.js"></script><script defer src="../../bridge.js"></script>')
        output[path + "preview.html"] = original.replace("</head>", head + "</head>").encode()
    gallery = output["sites/index.html"].decode()
    for key, entry in records.items():
        if entry["tier"] == "none":
            continue
        marker = f'href="{key}/index.html"'
        pos = gallery.index("</h2>", gallery.index(marker)) + len("</h2>")
        gallery = gallery[:pos] + f'<a class="open" href="../index.html#site={key}">選配色 ↗</a>' + gallery[pos:]
    output["sites/index.html"] = gallery.encode()
    # Bind evidence to emitted bytes as well as their authoring records.
    manifest = {k: sha(output[k]) for k in sorted(output) if "/" not in k or k in {"sites/index.html", "sites/site.js"} or
                k.endswith(("/preview.html", "/binding.js", "/binding.css", "/reader.js"))}
    runtime = sha(encode(manifest).encode())
    meta = {"lock": lock, "runtime": runtime, "cases": records, "manifest": manifest}
    output["catalog.js"] = ("window.dwCatalog=" + encode({"raw": data, **meta}) + "\n").encode()
    output["LICENSE"] = library.read(ROOT / "LICENSE")
    return output


def verification(files):
    """Only a complete, reviewed matrix may accompany the offline bundle."""
    metadata = json.loads(files["catalog.js"].decode().removeprefix("window.dwCatalog="))
    lock = library.load(ASSETS / "color-evidence-lock.json")
    raw = library.read(ASSETS / "color-evidence.json")
    proof = json.loads(raw)
    report = library.load(ROOT / "benchmarks/results/site-colors.json")
    check(proof["schemaVersion"] == lock["schemaVersion"] == report["schemaVersion"] == 2 and
          sha(raw) == lock["sha256"] and len(raw) == lock["bytes"] <= 131072 and
          metadata["runtime"] == sha(encode(metadata["manifest"]).encode()) == lock["runtime"] and
          lock["siteHash"] == sha(library.read(ASSETS / "cases.json")) and
          metadata["lock"]["sha256"] == sha(metadata["raw"].encode()) == lock["paletteHash"],
          "Stale color evidence, rebuild and review")
    for k in ("runtime", "siteHash", "paletteHash"):
        check(proof[k] == report[k] == lock[k], f"Evidence mismatch {k}")
    for k in ("catalogVersion", "engineVersion", "digest", "environment", "runner"):
        check(proof[k] == report[k], f"Report mismatch {k}")
    cases = metadata["cases"]
    ids = [item["id"] for item in json.loads(metadata["raw"])["entries"]]
    check(proof["paletteSet"] == ids and len(ids) == len(set(ids)) > 0, "Invalid palette set")
    approved = {e["id"]: e for e in proof["eligible"]}
    check(len(report["detail"]) == len(approved) == len(proof["eligible"]) == report["coverage"]["full"]
          and {e["id"] for e in report["detail"]} == set(approved), "Incomplete coverage report")
    check({k for k, v in cases.items() if v["tier"] == "full"} == set(approved), "Stale case evidence")
    baseline = {v["id"] for v in library.load(BASE)["inventory"]}
    check(set(cases) == baseline, "Incomplete evidence inventory")
    for key, case in cases.items():
        binding = read_binding(BINDINGS / (key + ".json"))
        check(case["bindingHash"] == sha(encode(binding).encode()) and case["tier"] == binding["tier"] and
              case["id"] == key and case["source"] == binding["source"], "Stale case evidence " + key)
    for entry in report["detail"]:
        case = cases[entry["id"]]
        record = approved[entry["id"]]
        check(entry["version"] == case["caseVersion"] and entry["routes"] == case["routes"] and
              all(entry[k] == case[k] for k in ("bindingHash", "bindingVersion", "source", "scope", "coverageHash", "states"))
              and all(entry[k] == v for k, v in record.items()), f"Stale case evidence {case['id']}")
        expected = [["dark", width, "light", "dark"] for width in (1440, 390)] if case["id"] == "filters" else []
        check(record["excludedModes"] == expected, "Unrecognized mode exclusions")
        for kind, keys in (("route", case["routes"]), ("state", case["states"])):
            counts = entry[kind]
            blocked = len(ids) * len(expected) if kind == "state" else 0
            check(counts["failed"] == counts["manual"] == 0 and counts["blocked"] == blocked and
                  counts["passed"] + blocked == counts["total"] == len(keys) * len(ids) * 4,
                  f"Incomplete {kind} proof {case['id']}")
    return raw


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    parser.add_argument("--zip", action="store_true")
    parser.add_argument("--candidate", choices=['F2', 'F3', 'F4', 'F5', 'F6'])
    args = parser.parse_args()
    check(not (args.candidate and args.zip), 'Candidates cannot be released')
    dest = ROOT / '.artifacts' / 'colors' / args.candidate / 'preview' if args.candidate else OUT
    files = preview(args.candidate)
    proof = verification(files) if args.zip else None
    check(dest.resolve() == dest, "Refuse linked output")
    for name in files:
        target = dest / name
        check(target.resolve() == target and target.is_relative_to(dest), "Unsafe preview output")
        if not args.verify:
            target.parent.mkdir(parents=True, exist_ok=True)
    publish({dest / name: content for name, content in files.items()}, args.verify)
    if args.zip:
        version = library.load(ROOT / "package.json")["version"]
        files["verification.json"] = proof
        name = f"DesignWeave-{version}-colors"
        payload = archive(files)
        publish({ROOT / "dist" / (name + ".zip"): payload,
                 ROOT / "dist" / (name + ".sha256"): (sha(payload) + "  " + name + ".zip\n").encode()}, args.verify)
        print(f"Offline archive {name}.zip {sha(payload)}")
    print(f"{len(files)} files, {sum(k.endswith('/preview.html') for k in files)} overlays. {dest / 'index.html'}")


if __name__ == "__main__":
    main()
