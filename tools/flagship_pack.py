"""Create the optional, deterministic local workspace gallery from the approved inventory."""
import argparse
import json
import re

if __package__:
    from .release import ROOT, SKILL, archive, check, load, metadata, output, sha
else:
    from release import ROOT, SKILL, archive, check, load, metadata, output, sha


def build(root=ROOT):
    approval = json.loads(load(root, "tools/flagship-trust.json"))
    for path, digest in approval["source"].items():
        check(sha(load(root, path)) == digest, "Stale source " + path)
    anchor = load(root, SKILL + "scripts/flagship-root.mjs").decode()
    lock = load(root, SKILL + "assets/flagship-lock.json")
    check(sha(lock) == approval["lockDigest"] and anchor.endswith('rootHash="' + sha(lock) + '"\n'), "Stale root")
    for name, digest in json.loads(lock)["files"].items():
        check(re.fullmatch(r"flagship-[a-z]+\.json", name) and sha(load(root, SKILL + "assets/" + name)) == digest,
              "Stale description")
    manifest = json.loads(load(root, SKILL + "assets/flagship-pack.json"))
    check(manifest["files"] == approval["pack"] and manifest["version"] == approval["version"], "Stale inventory")
    payload = {}
    for path, digest in manifest["files"].items():
        source = path if path == "LICENSE" else "library/flagships/" + path
        raw = load(root, source)
        check(sha(raw) == digest, "Unreviewed file " + path)
        payload["flagships/" + path] = raw
    label = "DesignWeave-" + metadata(root) + "-flagships.zip"
    data = archive(payload)
    return {label: data, label + ".sha256": (sha(data) + "  " + label + "\n").encode()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    output(ROOT, build(), parser.parse_args().verify)
