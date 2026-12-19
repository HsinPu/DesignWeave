"""Package the same websites with the approved state evidence used for detailed lookup."""
import argparse
import io
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED

if __package__:
    from .case_paths import direct_path
    from .cases import MAX_ARCHIVE_BYTES, MAX_CONTENT_BYTES, MAX_FILES
    from .library import ROOT, SHARED, approved, checked_schema, check, encode, load, read, sha, case_bytes
    from .catalog import compile_index
    from .detail import details
    from .gallery import pages
else:
    from case_paths import direct_path
    from cases import MAX_ARCHIVE_BYTES, MAX_CONTENT_BYTES, MAX_FILES
    from library import ROOT, SHARED, approved, checked_schema, check, encode, load, read, sha, case_bytes
    from catalog import compile_index
    from detail import details
    from gallery import pages


def archive(files):
    check(len(files) <= MAX_FILES and sum(map(len, files.values())) <= MAX_CONTENT_BYTES,
          "Too much content")
    out = io.BytesIO()
    with ZipFile(out, "w") as z:
        for name, data in sorted(files.items()):
            info = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, data, compress_type=ZIP_STORED)
    check(out.tell() <= MAX_ARCHIVE_BYTES, "Case pack exceeds archive size limit")
    return out.getvalue()


def produce(folder, root=ROOT):
    compile_index(root, verify=True)
    assets = root / "skills/designweave/assets"
    catalog = load(assets / "cases.json")
    ids = [case["id"] for case in catalog["entries"]]
    layouts = approved(root, selected=ids)
    items = approved(root, selected=ids, integrated=True)
    rows = [details(item, root) for item in items]
    files = pages(rows, catalog)
    files["LICENSE"] = read(root / "LICENSE").replace(b"\r\n", b"\n")
    for name in ["gallery.css", "gallery.js"]:
        files[name] = read(root / "tools/gallery" / name).replace(b"\r\n", b"\n")
    for name in SHARED:
        files[f"examples/{name}"] = case_bytes(root / "examples" / name)
    metadata = []
    for row, item, layout in zip(rows, items, layouts, strict=True):
        key = row["id"]
        # The lookup contract identifies the reusable layout. The pack manifest
        # also binds the whole site's source, version, runtime and actual images.
        check(layout["example"]["id"] == key, "Mismatched layout reference")
        metadata.append({"id": key, "version": layout["example"]["version"], "source": layout["digest"],
                         "states": [s["id"] for s in row["states"]]})
        files[f"details/{key}.json"] = encode(dict(row, websiteVersion=row["version"], websiteSource=item["digest"],
                                                   version=layout["example"]["version"]))
        for name in row["files"]:
            path = f"examples/{key}/{name}"
            files[path] = case_bytes(root / path)
        for name, digest in item["approval"]["evidence"]["images"].items():
            path = f"previews/{key}/{name}"
            data = read(folder / path)
            check(sha(data) == digest, f"Unapproved image {path}")
            files[path] = data
    manifest = {"schemaVersion": 1, "packId": catalog["packId"], "catalogVersion": catalog["catalogVersion"],
                "indexSha256": sha(read(assets / "cases.json")), "minimumSkill": "1.10.0",
                "maximumSkillExclusive": "2.0.0", "cases": metadata,
                "files": [{"path": name, "bytes": len(data), "sha256": sha(data),
                           "type": name.rsplit(".", 1)[1] if "." in name else "license"}
                          for name, data in sorted(files.items())]}
    checked_schema(root, "pack").validate(manifest)
    files["pack.json"] = encode(manifest)
    blob = archive(files)
    signature = {k: manifest[k] for k in ("packId", "catalogVersion", "indexSha256")}
    signature.update(manifestSha256=sha(files["pack.json"]), archiveSha256=sha(blob))
    return files, blob, signature


def build(folder, action, target, root=ROOT):
    files, blob, sig = produce(folder, root)
    name = f"DesignWeave-cases-{sig['catalogVersion']}"
    registry = root / "tools/pack-trust.json"
    lock = root / "skills/designweave/assets/cases-lock.json"
    trusted = load(registry) if registry.exists() else {"approved": [], "revoked": []}
    check(sig["manifestSha256"] not in trusted["revoked"], "Withdrawn pack")
    existing = [s for s in trusted["approved"] if s["packId"] == sig["packId"] and
                s["catalogVersion"] == sig["catalogVersion"]]
    if action != "preview":
        if action == "seal":
            check(not existing or existing == [sig], "Increase catalog version before changing an approved package")
            if not existing:
                trusted["approved"].append(sig)
        else:
            check(load(lock) == sig and sig in trusted["approved"], "New or changed pack needs review")
    check(target.resolve() == target, "Indirect destination")
    path = target / (name + ".zip")
    checksum = target / (name + ".sha256")
    fingerprint = (sig["archiveSha256"] + "  " + path.name + "\n").encode()
    if action == "verify":
        check(read(path) == blob and read(checksum) == fingerprint, "Rebuilt package differs")
    else:
        target.mkdir(parents=True, exist_ok=True)
        site = target / name
        if site.exists():
            check(site.resolve() == site and all(read(site / f) == data for f, data in files.items()),
                  "Output has changed. Use a new destination")
        else:
            for f, data in files.items():
                dst = site / f
                dst.parent.mkdir(exist_ok=True, parents=True)
                with dst.open("xb") as out:
                    out.write(data)
        for dst, data in [(path, blob), (checksum, fingerprint)]:
            if dst.exists():
                check(read(dst) == data, "Archive exists with different content")
            else:
                with dst.open("xb") as out:
                    out.write(data)
    if action == "seal":
        check(lock.resolve() == lock and registry.resolve() == registry, "Indirect trust file")
        registry.write_bytes(encode(trusted))
        lock.write_bytes(encode(sig))
    print(action, name, len(files), "files", len(blob), "bytes", sig["archiveSha256"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["preview", "seal", "build", "verify"])
    parser.add_argument("evidence", type=Path, help="Captured evidence or trusted extracted pack with previews/")
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    build(direct_path(args.evidence), args.command, direct_path(args.out))
