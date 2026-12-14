"""Explicit project-local management. No third party packages or browser execution."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
from tempfile import TemporaryDirectory
from uuid import uuid4
from zipfile import ZipFile, BadZipFile

if __package__:
    from .case_paths import direct_path
    from .web_image import artwork, inspect_webp
else:
    from case_paths import direct_path
    from web_image import artwork, inspect_webp

ROOT = Path(__file__).resolve().parents[1]
MANAGER = "designweave-cases/v1"
MB = 1024 * 1024
MAX_ARCHIVE_BYTES = 192 * MB
MAX_CONTENT_BYTES = 192 * MB
MAX_FILES = 4096


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def safe_dir(folder, create=False):
    require(folder.resolve() == folder and not folder.is_symlink(), f"Indirect directory: {folder.name}")
    if create:
        folder.mkdir(exist_ok=True)
    require(folder.is_dir(), f"Missing directory: {folder.name}")
    return folder


def read(path, max_size=8 * MB):
    require(path.resolve() == path and path.is_file() and not path.is_symlink() and
            path.stat().st_nlink == 1 and path.stat().st_size <= max_size, f"Unsafe file: {path.name}")
    return path.read_bytes()


def safe_name(name):
    require(isinstance(name, str) and len(name) <= 200 and
            all(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*", s) and not s.endswith(".")
                and not re.match(r"^(?:con|nul|prn|aux|com\d|lpt\d)(?:\.|$)", s, re.I) for s in name.split("/")),
            "Unsafe archive path")
    require(name == "LICENSE" or artwork(name) or name.rsplit(".", 1)[-1] in {"json", "html", "css", "js", "png"},
            "Disallowed file type")


def semver(version):
    require(re.fullmatch(r"(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)", version), "Invalid version")
    return tuple(map(int, version.split(".")))


def trusted(sig, registry, allow_revoked=False):
    require(sig in registry["approved"] and re.fullmatch("[a-z][a-z0-9-]*", sig["packId"]),
            "Unknown release")
    semver(sig["catalogVersion"])
    require(allow_revoked or sig["manifestSha256"] not in registry["revoked"], "Withdrawn pack")


def manifest(raw, sig):
    require(sha(raw) == sig["manifestSha256"], "Unrecognized manifest")
    value = json.loads(raw)
    require(value["schemaVersion"] == 1 and all(value[k] == sig[k] for k in
            ["packId", "catalogVersion", "indexSha256"]), "Mismatched index")
    paths = {"pack.json"}
    for entry in value["files"]:
        key = entry["path"]
        safe_name(key)
        require(key.casefold() not in paths and 0 < entry["bytes"] <= 8 * MB, "Duplicate or oversize entry")
        paths.add(key.casefold())
    return value


def verify_file(entry, data):
    require(len(data) == entry["bytes"] and sha(data) == entry["sha256"], f"Changed file: {entry['path']}")
    if artwork(entry["path"]):
        inspect_webp(data)


def inspect_zip(archive, sig, registry, version):
    trusted(sig, registry)
    blob = read(archive, MAX_ARCHIVE_BYTES)
    with ZipFile(io.BytesIO(blob)) as z:
        infos = z.infolist()
        require(len(infos) <= MAX_FILES and sum(i.file_size for i in infos) <= MAX_CONTENT_BYTES,
                "Too much content")
        names = set()
        for item in infos:
            safe_name(item.filename)
            require(item.orig_filename == item.filename and item.filename.casefold() not in names
                    and stat.S_ISREG(item.external_attr >> 16) and item.file_size <= 8 * MB,
                    "Indirect, duplicate or oversized file")
            names.add(item.filename.casefold())
        require(sha(blob) == sig["archiveSha256"], "Unrecognized archive checksum")
        data = {"pack.json": z.read("pack.json")}
        meta = manifest(data["pack.json"], sig)
        require(semver(meta["minimumSkill"]) <= semver(version) < semver(meta["maximumSkillExclusive"]),
                "Incompatible Skill source")
        require(len(names) == len(meta["files"]) + 1, "Unexpected file list")
        for entry in meta["files"]:
            key = entry["path"]
            data[key] = z.read(key)
            verify_file(entry, data[key])
        return data


def location(folder, sig):
    return folder / sig["packId"] / sig["catalogVersion"]


def verify_tree(base, sig):
    safe_dir(base)
    meta = manifest(read(base/"pack.json"), sig)
    expected = {"pack.json"}
    for entry in meta["files"]:
        file = base / entry["path"]
        verify_file(entry, read(file))
        expected.add(entry["path"])
        expected.update(parent.relative_to(base).as_posix() for parent in file.parents if base in parent.parents)
    seen = set()

    def walk(path):
        for child in path.iterdir():
            rel = child.relative_to(base).as_posix()
            require(rel in expected and child.resolve() == child and not child.is_symlink(),
                    f"Unexpected or linked content: {rel}")
            seen.add(rel)
            if child.is_dir():
                walk(child)
    walk(base)
    require(seen == expected, "Missing files")
    return meta


def snapshot(folder, registry):
    pointer = folder / "active.json"
    if not os.path.lexists(pointer):
        return None
    raw = read(pointer, 32768)
    state = json.loads(raw)
    require(set(state) == {"manager", "current", "previous"} and state["manager"] == MANAGER
            and state["current"] and state["current"] != state["previous"], "Unmanaged installation")
    for sig in [state["current"], state["previous"]]:
        if sig is not None:
            trusted(sig, registry, allow_revoked=True)
            safe_dir(folder / sig["packId"])
            verify_tree(location(folder, sig), sig)
    require(raw == encode(state), "Edited activation record")
    return state


def encode(state):
    return (json.dumps(state, sort_keys=True, indent=2)+"\n").encode()


def activate(folder, state):
    pending = folder / ("pending-" + uuid4().hex + ".json")
    with pending.open("xb") as out:
        out.write(encode(state))
        out.flush()
        os.fsync(out.fileno())
    try:
        os.replace(pending, folder / "active.json")
    finally:
        pending.unlink(missing_ok=True)


def discard(folder, sig):
    # A management record authorizes only exact, unchanged files within that version.
    base = location(folder, sig)
    meta = verify_tree(base, sig)
    dirs = set()
    for entry in meta["files"]:
        path = base / entry["path"]
        verify_file(entry, read(path))
        path.unlink()
        dirs.update(p for p in path.parents if base in p.parents)
    for path in sorted(dirs, key=lambda d: -len(d.parts)):
        path.rmdir()
    manifest(read(base / "pack.json"), sig)
    (base / "pack.json").unlink()
    base.rmdir()
    if not any(base.parent.iterdir()):
        base.parent.rmdir()


def describe(state, sig, registry):
    if not state:
        return {"status": "absent"}
    current = state["current"]
    status = ("revoked" if current["manifestSha256"] in registry["revoked"] else
              "matched" if current == sig else "pack-mismatch")
    return {"status": status, "catalog": current["catalogVersion"],
            "previous": state["previous"] and state["previous"]["catalogVersion"]}


def manage(action, project, archive=None, root=ROOT):
    project = safe_dir(direct_path(project))
    registry = json.loads(read(root / "tools/pack-trust.json"))
    sig = json.loads(read(root / "skills/designweave/assets/cases-lock.json"))
    version = json.loads(read(root / "package.json"))["version"]
    require(sha(read(root/"skills/designweave/assets/cases.json")) == sig["indexSha256"], "Stale source")
    require(action in {"preview", "install", "status", "upgrade", "rollback", "remove"}, "Invalid action")
    need_archive = action in {"preview", "install", "upgrade"}
    require(need_archive == bool(archive), "Expected project and ZIP for preview, install or upgrade")
    if need_archive:
        data = inspect_zip(direct_path(archive), sig, registry, version)
    parent = project / ".designweave"
    folder = parent / "cases"
    for directory in [parent, folder]:
        if os.path.lexists(directory):
            safe_dir(directory)
    state = snapshot(folder, registry) if folder.exists() else None
    if action == "status":
        return describe(state, sig, registry)
    if action == "preview":
        return {**describe(state, sig, registry), "proposed": sig, "sourceSkill": version,
                "bytes": sum(map(len, data.values())), "destination": str(location(folder, sig))}
    require(bool(state) == (action != "install"), "Wrong installation state")
    if action == "upgrade":
        require(semver(sig["catalogVersion"]) > semver(state["current"]["catalogVersion"]), "Not newer")
    if action == "rollback":
        require(state["previous"], "No previous version")
        trusted(state["previous"], registry)
    safe_dir(parent, create=True)
    safe_dir(folder, create=True)
    lock = folder / "update.lock"
    with lock.open("xb"):
        pass
    try:
        require(snapshot(folder, registry) == state, "Concurrent change")
        if action == "remove":
            (folder / "active.json").unlink()
            for old in [state["previous"], state["current"]]:
                if old:
                    discard(folder, old)
            return {"status": "removed"}
        if action == "rollback" or (state and state["previous"] == sig):
            next_state = dict(state, current=state["previous"], previous=state["current"])
            activate(folder, next_state)
        else:
            dest = location(folder, sig)
            require(not os.path.lexists(dest), "Refusing to replace an existing version")
            safe_dir(dest.parent, create=True)
            with TemporaryDirectory(prefix="staging-", dir=folder) as temp:
                stage = safe_dir(Path(temp).absolute()) / "pack"
                for key, content in data.items():
                    path = stage / key
                    path.parent.mkdir(parents=True, exist_ok=True)
                    with path.open("xb") as out:
                        out.write(content)
                verify_tree(stage, sig)
                require(snapshot(folder, registry) == state and not os.path.lexists(dest), "Concurrent change")
                stage.rename(dest)
                try:
                    verify_tree(dest, sig)
                    activate(folder, {"manager": MANAGER, "current": sig,
                                      "previous": state and state["current"]})
                except BaseException:
                    if snapshot(folder, registry) == state:
                        dest.rename(stage)
                    raise
            if state and state["previous"]:
                discard(folder, state["previous"])
        return describe(snapshot(folder, registry), sig, registry)
    finally:
        lock.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["preview", "install", "upgrade", "status", "rollback", "remove"])
    parser.add_argument("project", type=Path)
    parser.add_argument("archive", type=Path, nargs="?")
    args = parser.parse_args()
    try:
        print(json.dumps(manage(args.action, args.project, args.archive), ensure_ascii=False))
    except (ValueError, OSError, KeyError, TypeError, BadZipFile) as error:
        parser.exit(2, f"Case management stopped: {error}\n")
