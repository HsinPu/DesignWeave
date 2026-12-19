"""Build or verify the local release with only the Python standard library."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_STORED

if __package__:
    from .site_runtime import NAV, RUNTIME, source_hash
    from .web_image import artwork, preview, inspect_webp
else:
    from site_runtime import NAV, RUNTIME, source_hash
    from web_image import artwork, preview, inspect_webp

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "tools/release.json"
SKILL = "skills/designweave/"
ROOT_FILES = {".gitattributes", ".gitignore", "LICENSE", "CHANGELOG.md", "README.md", "README.zh-TW.md",
              "AGENTS.md", "MEMORY.md", "DESIGN.md", "THIRD_PARTY_NOTICES.md",
              "package.json", "package-lock.json", "index.html"}
DIRS = {"skills", "benchmarks", "docs", "examples", "tests", "tools", "library", "gallery"}
FORMATS = {".md", ".html", ".mjs", ".js", ".jsx", ".css", ".txt", ".py", ".json", ".yaml"}


def check(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load(root, name):
    parts = name.split("/")
    check(all(re.fullmatch(r"[a-zA-Z0-9_.-]+", p) and p not in (".", "..", "node_modules", "__pycache__")
              and (not p.startswith(".") or name in ROOT_FILES) for p in parts), f"Unsafe path {name}")
    spec_preview = re.fullmatch(r"docs/planning/spec/previews/SP-(?:0[1-9]|1[0-6])-(desktop|mobile)\.webp", name)
    flagship = re.fullmatch(r"library/flagships/(?:ops|admin|work|cut|ai)/previews/(desktop|mobile|active|error)\.webp", name)
    extended = re.fullmatch(r"examples/extended/previews/[a-z][a-z0-9-]*-(desktop|mobile)\.webp", name)
    binary = extended or artwork(name) or preview(name) or spec_preview or flagship
    check(binary or name in ROOT_FILES or (parts[0] in DIRS and
          (Path(name).suffix in FORMATS or name == SKILL + "LICENSE")), f"Not a release file {name}")
    path = root.joinpath(*parts)
    check(path.resolve() == path and path.is_file() and path.stat().st_nlink == 1, f"Not an independent file {name}")
    raw = path.read_bytes()
    if binary:
        size = inspect_webp(raw)
        if extended:
            expected = (390, 844) if extended[1] == "mobile" else (1440, 900)
            check(size == expected, f"Unexpected workflow preview size {name}")
        if flagship:
            expected = (390, 844) if flagship[1] == "mobile" else (1440, 900)
            check(size == expected, f"Unexpected flagship size {name}")
        if spec_preview:
            expected = (1440, 900) if spec_preview[1] == "desktop" else (390, 844)
            check(size == expected, f"Unexpected spec preview size {name}")
        return raw
    check(b"\0" not in raw, f"Expected text {name}")
    raw.decode("utf-8")
    return raw.replace(b"\r\n", b"\n")


def metadata(root):
    package = json.loads(load(root, "package.json"))
    version = package["version"]
    check(re.fullmatch(r"(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)", version), "Invalid version")
    check(package["license"] == "MIT" and package["private"] is True, "Unexpected package metadata")
    lock = json.loads(load(root, "package-lock.json"))
    check(lock["version"] == lock["packages"][""]["version"] == version, "Stale lockfile")
    check(load(root, "LICENSE") == load(root, SKILL+"LICENSE"), "License mismatch")
    head = load(root, SKILL+"SKILL.md").decode().split("\n---\n", 1)[0]
    for token in ("name: designweave", "license: MIT", f'  version: "{version}"'):
        check(token in head.splitlines(), f"Missing skill metadata {token}")
    return version


def skill_files(files):
    return {p[len(SKILL):]: sha(data) for p, data in files.items() if p.startswith(SKILL)}


def refresh(root):
    # Only adopt the reviewed Git inventory when the maintainer asks explicitly.
    tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode("utf-8")
    names = sorted(set(tracked.rstrip("\0").split("\0")) | {MANIFEST})
    files = {p: load(root, p) for p in names if p != MANIFEST}
    manifest = {"version": metadata(root), "skill": skill_files(files), "source": names}
    target = root / MANIFEST
    check(target.resolve() == target and (not target.exists() or target.stat().st_nlink == 1),
          "Unsafe release manifest")
    target.write_bytes((json.dumps(manifest, indent=2) + "\n").encode())
    print("Review", MANIFEST, len(names), "files")


def archive(files):
    stream = io.BytesIO()
    with ZipFile(stream, "w", ZIP_STORED) as bundle:
        for path, data in sorted(files.items()):
            info = ZipInfo(path, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, data)
    with ZipFile(stream) as result:
        check(result.testzip() is None and sorted(files) == result.namelist(), "Archive verification failed")
    return stream.getvalue()


def sites_archive(files):
    """Publish only the approved, active sites, their shared files and gallery previews."""
    index = json.loads(files[SKILL+"assets/cases.json"])
    shots = json.loads(files["examples/previews/shots.json"])
    sites = json.loads(files["library/extended/sites.json"])
    taxonomy = json.loads(files["library/taxonomy.json"])["semanticVersion"]
    check(sites["schemaVersion"] == 1 and sites["runtime"] == sha(files[RUNTIME]),
          "Unreviewed website runtime")
    ids = {item["id"] for item in index["entries"]}
    check(ids == set(sites["versions"]) == set(sites["approvals"]) and len(ids) == len(index["entries"]),
          "Incomplete site approvals")
    check(set(shots) == {f"{i}-{d}.webp" for i in ids for d in ("desktop", "mobile")},
          "Unexpected screenshot inventory")
    names = {"index.html", "previews/app.js", "previews/style.css", "site.css", "site.js"}
    credits = ["DesignWeave　／　風格圖鑑 " + index["catalogVersion"],
               "解壓完整資料夾，再以瀏覽器開啟 index.html。請保留所有相對路徑。",
               "內容均為本機示範。請使用虛構資料。書架會嘗試在瀏覽器記住閱讀位置。",
               "原創程式與文件採 MIT 授權，詳見 LICENSE。", "", "示意圖來源"]
    for case in index["entries"]:
        key = case["id"]
        check(re.fullmatch(r"[a-z][a-z0-9-]*", key) and key not in index["revoked"],
              "Unexpected site identifier")
        prefix = f"library/cases/{key}/"
        record = json.loads(files[prefix+"case.json"])
        evidence = json.loads(files[prefix+"approval.json"])["evidence"]
        check(record["status"] == "published" and record["id"] == evidence["id"] == key and
              record["version"] == case["version"] == evidence["version"] and
              case["source"] == evidence["source"], f"Unapproved site {key}")
        for name in record["files"]:
            check(re.fullmatch(r"[a-z0-9-]+\.(?:html|css|js|webp)", name), f"Unexpected site asset {name}")
            names.add(f"{key}/{name}")
        # Verify the signed layout and the complete, currently shipped site independently.
        digests = {p: sha(files[f"examples/{key}/{p}"]) for p in [*record["files"], "check.json"]}
        digests.update({"examples/site.css": sha(files["examples/site.css"]), RUNTIME: sha(files[NAV])})
        check(source_hash(record, taxonomy, digests) == case["source"], f"Changed layout source {key}")
        receipt = sites["approvals"][key]
        evidence = receipt["evidence"]
        version = sites["versions"][key]
        digests[RUNTIME] = sites["runtime"]
        check(receipt["reviewer"].strip() and receipt["date"] and evidence["id"] == key and
              version == evidence["version"] and re.fullmatch(r"\d+\.\d+\.\d+", version) and
              tuple(map(int, version.split("."))) > tuple(map(int, record["version"].split("."))) and
              source_hash(dict(record, version=version), taxonomy, digests) == evidence["source"],
              f"Unapproved site update {key}")
        for device, size in [("desktop", "1440x900"), ("mobile", "390x844")]:
            name = f"{key}-{device}.webp"
            check(shots[name]["approvedPng"] == evidence["images"][f"start/{size}.png"] and
                  shots[name]["webp"] == sha(files[f"examples/previews/{name}"]), f"Stale screenshot {key}")
            names.add("previews/"+name)
        credits.extend(key + "/" + text for text in record["rights"]["credits"])
    output = {name: files["examples/"+name] for name in names}
    output["LICENSE"] = files["LICENSE"]
    output["CREDITS.txt"] = ("\n".join(credits) + "\n").encode()
    return archive(output)


def check_flagship_sources(files):
    # The source ZIP contains the actual gallery too. A correctly sized but swapped
    # screenshot must not get through the standard build without the optional build.
    prefix = "library/flagships/"
    approved = json.loads(files["tools/flagship-trust.json"])
    manifest = json.loads(files[SKILL + "assets/flagship-pack.json"])
    check(manifest["files"] == approved["pack"] and manifest["version"] == approved["version"],
          "Unreviewed flagship inventory")
    expected = dict(approved["source"])
    for file, digest in approved["pack"].items():
        name = file if file == "LICENSE" else prefix + file
        check(name not in expected, "Duplicate flagship file " + name)
        expected[name] = digest
    check({k for k in files if k.startswith(prefix)} == {k for k in expected if k.startswith(prefix)},
          "Unexpected flagship inventory")
    for name, digest in expected.items():
        check(name in files and sha(files[name]) == digest, "Stale flagship file " + name)


def build(root=ROOT):
    manifest = json.loads(load(root, MANIFEST))
    version = metadata(root)
    check(manifest["version"] == version, "Refresh release manifest after version change")
    names = manifest["source"]
    check(names == sorted(set(names)) and len(set(n.casefold() for n in names)) == len(names), "Duplicate or unsorted names")
    check(ROOT_FILES.issubset(names) and MANIFEST in names, "Missing source files")
    files = {name: load(root, name) for name in names}
    check(skill_files(files) == manifest["skill"], "Skill files changed, review the manifest")
    folder = root / SKILL
    actual = {p.relative_to(folder).as_posix() for p in folder.rglob("*") if p.is_file() or p.is_symlink()}
    check(actual == set(manifest["skill"]), "Unexpected files in skill")
    check_flagship_sources(files)
    if __package__:
        from .extended import verify
    else:
        from extended import verify
    verify(root, files)
    prefix = "DesignWeave-" + version
    packages = {
        prefix + "-skill.zip": archive({"designweave/"+p: files[SKILL+p] for p in manifest["skill"]}),
        prefix + "-sites.zip": sites_archive(files),
        prefix + "-source.zip": archive({prefix+"/"+p: data for p, data in files.items()})
    }
    packages["SHA256SUMS.txt"] = "".join(f"{sha(data)}  {name}\n" for name, data in packages.items()).encode()
    return packages


def output(root, packages, verify=False):
    folder = root / "dist"
    check(folder.resolve() == folder, "Unsafe output path")
    if not verify:
        folder.mkdir(exist_ok=True)
    for name, data in packages.items():
        path = folder / name
        check(path.resolve() == path, "Unsafe output file")
        if not verify:
            with tempfile.NamedTemporaryFile(dir=folder, delete=False) as f:
                f.write(data)
            try:
                os.replace(f.name, path)
            finally:
                Path(f.name).unlink(missing_ok=True)
        check(path.read_bytes() == data, f"Mismatch {name}")
        print(sha(data), name, len(data), "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--verify", action="store_true", help="compare existing packages to a clean in-memory rebuild")
    mode.add_argument("--refresh", action="store_true", help="maintainers only, record tracked paths and skill hashes")
    args = parser.parse_args()
    if args.refresh:
        refresh(ROOT)
    else:
        output(ROOT, build(), args.verify)
