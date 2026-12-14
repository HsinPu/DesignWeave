"""Rebuild or verify the portable color catalog. No screenshot or network inputs."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "skills/designweave/assets"


def compile_index():
    run = subprocess.run(["node", "tools/palette-build.mjs"], cwd=ROOT, check=True, stdout=subprocess.PIPE)
    data = json.loads(run.stdout)
    return {ASSETS / "palettes.json": data["data"].encode(),
            ASSETS / "palettes-lock.json": data["lock"].encode()}, data["near"]


def publish(outputs, verify):
    for path, content in outputs.items():
        if path.is_symlink():
            raise ValueError(f"Refusing symlink {path.name}")
        if verify:
            if not path.is_file() or path.read_bytes() != content:
                raise ValueError(f"Stale {path.name}")
        else:
            with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
                tmp.write(content)
            Path(tmp.name).replace(path)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=["build", "verify"], default="verify", nargs="?")
    args = p.parse_args()
    files, near = compile_index()
    publish(files, args.action == "verify")
    lock = json.loads(files[ASSETS / "palettes-lock.json"])
    print(f"{lock['count']} palettes, {lock['count'] * 98} roles, {len(near)} reviewed pairs, "
          f"{lock['bytes']} bytes, sha256 {lock['sha256']}")


if __name__ == "__main__":
    main()
