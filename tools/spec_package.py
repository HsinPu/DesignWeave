"""Build the optional offline HTML spec gallery from bundled examples and reviewed images."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

if __package__:
    from .release import ROOT, SKILL, MANIFEST, archive, check, load, metadata, output, sha
else:
    from release import ROOT, SKILL, MANIFEST, archive, check, load, metadata, output, sha

LAYOUTS = [f"SP-{i:02d}" for i in range(1, 17)]
SIZES = {"desktop": (1440, 900), "mobile": (390, 844)}
IMAGES = {f"previews/{layout}-{mode}.webp": size for layout in LAYOUTS for mode, size in SIZES.items()}
PAGES = "index requirements architecture interfaces workflows api acceptance changelog".split()
PARTS = [page + ".html" for page in PAGES] + ["assets/spec.css", "assets/spec.js", "data/spec.json",
                                             "data/acceptance.json", "data/requirements.json"]
EXPECTED = {f"{layout}/{part}" for layout in LAYOUTS for part in PARTS} | {
    "index.html", "gallery.css", "gallery.js", "gallery.json"
}
RENDER = """
import {readFileSync} from 'node:fs'
import {gallery} from './skills/designweave/scripts/spec-gallery.mjs'
await gallery(process.argv[1],{prepared:JSON.parse(readFileSync(0,'utf8'))})
"""


def views(folder):
    paths = [f"{layout}/{file}" for layout in LAYOUTS for file in ("index.html", "assets/spec.css", "assets/spec.js")]
    return {path: sha((folder / path).read_bytes()) for path in paths}


def review(folder):
    """Only print the candidate. Never approve or replace the reference images automatically."""
    data = json.loads((folder / "gallery.json").read_bytes())
    capture = data["capture"]
    check(set(capture["images"]) == set(IMAGES), "Expected both sizes for all sixteen layouts")
    for name, image in capture["images"].items():
        check(sha((folder / name).read_bytes()) == image["sha256"], "Changed preview " + name)
    return {"capture": capture, "views": views(folder)}


def render_gallery(root):
    """Render and check the same approved views for both offline galleries."""
    approved = json.loads(load(root, "tools/spec-previews.json"))
    capture = approved["capture"]
    check(set(capture["images"]) == set(IMAGES), "Unexpected spec preview list")
    files = {"LICENSE": load(root, "LICENSE")}
    for name, size in IMAGES.items():
        data = load(root, "docs/planning/spec/" + name)
        check(capture["images"][name] == {"width": size[0], "height": size[1], "sha256": sha(data)},
              "Changed preview " + name)
        files[name] = data
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp).resolve() / "gallery"
        subprocess.run(["node", "--input-type=module", "-e", RENDER, str(folder)], cwd=root, check=True,
                       input=json.dumps(capture).encode(), timeout=60)
        check(views(folder) == approved["views"], "Review screenshots after changing the rendered layouts")
        paths = {p.relative_to(folder).as_posix() for p in folder.rglob("*") if p.is_file() or p.is_symlink()}
        check(paths == EXPECTED, "Unexpected gallery content")
        for name in paths:
            path = folder / name
            check(path.is_file() and path.resolve() == path and path.stat().st_nlink == 1, "Invalid gallery file " + name)
            files[name] = path.read_bytes()
    return files


def build(root=ROOT):
    version = metadata(root)
    manifest = json.loads(load(root, MANIFEST))
    check(version == manifest["version"], "Stale release manifest")
    for name, expected in manifest["skill"].items():
        check(sha(load(root, SKILL + name)) == expected, "Changed skill file " + name)
    files = render_gallery(root)
    name = f"DesignWeave-{version}-specs.zip"
    bundle = archive(files)
    return {name: bundle, name + ".sha256": f"{sha(bundle)}  {name}\n".encode()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--verify", action="store_true")
    modes.add_argument("--review", type=Path, metavar="GALLERY")
    args = parser.parse_args()
    if args.review:
        print(json.dumps(review(args.review), indent=2, sort_keys=True))
    else:
        output(ROOT, build(), args.verify)
