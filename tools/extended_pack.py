"""Compatibility CLI. Resolve old build scripts to the same, single offline gallery."""
import argparse
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

if __package__:
    from .collection import build
    from .release import ROOT, check, output
else:
    from collection import build
    from release import ROOT, check, output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    parser.add_argument("--extract", type=Path, help="extract the verified gallery to a new folder")
    args = parser.parse_args()
    if args.extract and not args.verify:
        parser.error("Use --verify with --extract")
    packages = build()
    output(ROOT, packages, args.verify)
    if args.extract:
        # Only materialize the independently rebuilt, byte-identical archive.
        target = args.extract.absolute()
        check(target.resolve() == target, "Unsafe extraction folder")
        target.mkdir(exist_ok=False)
        with ZipFile(BytesIO(next(iter(packages.values())))) as bundle:
            bundle.extractall(target)


if __name__ == "__main__":
    main()
