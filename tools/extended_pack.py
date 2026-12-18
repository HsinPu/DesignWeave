"""Build a separate offline edition without changing any approved original files."""
import argparse
from html import escape
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

if __package__:
    from .extended import PREFIX, catalog, verify
    from .release import MANIFEST, ROOT, archive, check, load, metadata, output, sha, sites_archive
else:
    from extended import PREFIX, catalog, verify
    from release import MANIFEST, ROOT, archive, check, load, metadata, output, sha, sites_archive


START = """<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="0;url=examples/extended/index.html">
<title>DesignWeave · 進階案例</title></head>
<body><main><h1>DesignWeave</h1>
<a href="examples/extended/index.html">開啟進階圖鑑</a> · <a href="examples/index.html">瀏覽原版圖鑑</a>
</main></body></html>
""".encode()

# This bar participates in layout, so it never floats over an existing action.
STYLES = """#dw-route{display:flex;flex-wrap:wrap;gap:0 16px;justify-content:space-between;align-items:center;
  box-sizing:border-box;width:100%;max-width:100%;margin:0;padding:3px clamp(10px,3vw,32px);
  background:#15362c;color:white;font:500 14px/1.5 "Segoe UI","Microsoft JhengHei",sans-serif;
  letter-spacing:0;text-transform:none;overflow-wrap:anywhere}
#dw-route a{display:inline-flex;align-items:center;min-height:38px;max-width:100%;margin:0;
  text-decoration:none;font:inherit;background:none;color:inherit;border:0;padding:0}
#dw-route a:last-child{color:#beffd2;font-weight:700}
#dw-route a:hover{text-decoration:underline;text-underline-offset:4px}
#dw-route a:focus-visible{outline:2px solid white;outline-offset:1px}
#dw-content{position:relative}
@media(min-width:761px){#dw-route.dw-sidebar{margin-left:var(--sidebar);width:calc(100% - var(--sidebar))}}
@media print{#dw-route{display:none}}
""".encode()


def link_original(data, row=None):
    source = data.decode("utf-8")
    check(source.count("<body>") == source.count("</head>") == 1 and "dw-route" not in source,
          "Unknown original layout")
    parent = "../" if row else ""
    href = parent + "extended/index.html"
    target = href + "?case=" + row["id"] if row else href
    label = escape(row["task"]) + " →" if row else "進階圖鑑 →"
    back = '<a href="' + href + "#" + row["id"] + '">← 進階圖鑑</a>' if row else "<span>DesignWeave</span>"
    sidebar = ' class="dw-sidebar"' if row and row["id"] == "stockroom" else ""
    bar = ('<div id="dw-route"' + sidebar + ' role="navigation" aria-label="進階網站集">' + back +
           '<a data-workflow href="' + target + '">' + label + '</a></div>')
    # Anchor the four overlaid headers to their own hero, below the added bar.
    if row and row["id"] in {"wild-coast", "brine", "aurora", "mist-lodge"}:
        check(source.count("</body>") == 1, "Missing original body")
        bar += '<div id="dw-content">'
        source = source.replace("</body>", "</div></body>")
    css = '<link rel="stylesheet" href="' + parent + 'extended-links.css">'
    return source.replace("</head>", css + "\n</head>").replace("<body>", "<body>\n" + bar).encode()


def build(root=ROOT):
    version = metadata(root)
    manifest = json.loads(load(root, MANIFEST))
    check(manifest["version"] == version, "Stale source manifest")
    names = manifest["source"]
    check(names == sorted(set(names)) and len({name.casefold() for name in names}) == len(names),
          "Duplicate or unsorted source paths")
    files = {name: load(root, name) for name in names}
    verify(root, files)
    originals = sites_archive(files)
    previous = json.loads(files["benchmarks/flagships/revision.json"])
    original_name = "DesignWeave-" + previous["version"] + "-sites.zip"
    check(sha(originals) == previous["archives"][original_name], "Original archive changed")
    rows = catalog(root)
    payload = {"index.html": START, "examples/extended-links.css": STYLES, "LICENSE": files["LICENSE"]}
    payload["CREDITS.txt"] = (
        "DesignWeave " + version + " · 進階網站集\n"
        "先完整解壓縮，開啟 index.html。無需伺服器或帳號。請只使用虛構資料。\n"
        "進階頁面使用本機資料，重整會清除紀錄。下載檔案請自行保管。\n"
        "原站只增加返回進階版的導覽。原站素材與個別注意事項見 examples/CREDITS.txt。\n"
        "程式與文件授權見 LICENSE。\n").encode()
    with ZipFile(BytesIO(originals)) as source:
        for name in source.namelist():
            payload["examples/" + name] = source.read(name)
    original = "examples/index.html"
    payload[original] = link_original(payload[original])
    for row in rows:
        key = "examples/" + row["id"] + "/index.html"
        payload[key] = link_original(payload[key], row)
    payload.update({name: data for name, data in files.items() if name.startswith(PREFIX)})
    palette = "library/flagships/shared/palettes.js"
    payload[palette] = files[palette]
    name = "DesignWeave-" + version + "-extended.zip"
    raw = archive(payload)
    return {name: raw, name + ".sha256": (sha(raw) + "  " + name + "\n").encode()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    parser.add_argument("--extract", type=Path, help="extract the verified edition to a new folder")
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
