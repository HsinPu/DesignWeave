"""Build a static visual index for the source tree from approved Chromium screenshots."""
import argparse
from html import escape
from pathlib import Path
import subprocess

if __package__:
    from .case_paths import direct_path
    from .library import ROOT, approved, check, encode, load, read, sha
    from .looks import LOOKS, NEW, ordered, search_terms, shortcuts, swatches
    from .web_image import inspect_webp
else:
    from case_paths import direct_path
    from library import ROOT, approved, check, encode, load, read, sha
    from looks import LOOKS, NEW, ordered, search_terms, shortcuts, swatches
    from web_image import inspect_webp

SIZES = {"desktop": (1440, 900), "mobile": (390, 844)}
NAMES = {"desktop": "桌面", "mobile": "手機"}


def render(rows, version, taxonomy):
    groups = dict.fromkeys(LOOKS[row["id"]][0] for row in rows)
    filters = ''.join(f'<button data-group="{g}" aria-pressed="false">{g}</button>' for g in groups)
    new_count = sum(row["id"] in NEW for row in rows)
    cards = []
    for i, row in enumerate(rows):
        key = row["id"]
        group, style, _ = LOOKS[key]
        title = escape(row["title"])
        visit = "開啟工作區" if group in {"工作介面", "影音製作", "後台管理", "伺服器監控"} else "進入網站"
        tags = escape(search_terms(row, taxonomy))
        new = " data-new" if key in NEW else ""
        images = []
        for mode, label in NAMES.items():
            src = f'previews/{key}-{mode}.webp'
            lazy = ' loading="lazy"' if i > 2 else ''
            images.append(f'<img class="{mode}"{lazy} alt="{title}，{label}截圖" src="{src}">')
        cards.append(f"""<article data-case="{key}" data-category="{group}" data-keywords="{tags}"{new}>
<a class="shot" href="previews/{key}-desktop.webp" aria-label="放大{title}截圖">{''.join(images)}</a>
<div class="info"><p>{style}{swatches(key)}</p>
<h2><a class="open" href="{key}/index.html">{title}<span>{visit} ↗</span></a></h2>
{shortcuts(key)}</div>
<noscript><a href="previews/{key}-mobile.webp">手機截圖</a></noscript>
</article>""")
    return f"""<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'self' file:; script-src 'self' file:; base-uri 'none'">
<title>風格圖鑑 · DesignWeave</title>
<link rel="stylesheet" href="previews/style.css">
<script defer src="previews/app.js"></script>
</head>
<body>
<header><div class="wrap">
<div class="brand"><svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
<rect width="36" height="36" rx="10" fill="#172b42"/>
<g stroke-linecap="round" fill="none" stroke-width="3"><path stroke="#81e3c4" d="M6 10h4c8 0 8 16 17 16h3M6 17h3c5 0 6 11 12 13"/>
<path stroke="#fff" d="M6 26h4c8 0 8-16 17-16h3M19 9l2-2"/></g></svg>DesignWeave</div>
<span>案例庫　{escape(version)}</span>
</div></header>
<main class="wrap">
<div class="intro"><h1>風格圖鑑</h1><p>{len(rows)} 個網站與工作區。點截圖看整頁，也可以直接開啟作品或內頁。</p></div>
<div class="tools enhanced">
<div class="controls">
<label class="search"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
<input type="search" id="query" maxlength="120" aria-label="搜尋案例" placeholder="搜尋名稱、風格或功能" autocomplete="off"></label>
<label class="new"><input type="checkbox" id="recent">只看新增 <b>{new_count}</b></label>
<div class="devices" role="group" aria-label="預覽裝置">
<button data-mode="desktop" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4-3v3"/></svg>桌面</button>
<button data-mode="mobile" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>手機</button>
</div></div>
<div class="groups" role="group" aria-label="案例分類"><button data-group="" aria-pressed="true">全部</button>{filters}
<span id="match" role="status">共 {len(rows)} 個案例</span></div></div>
<div id="none" hidden><h2>沒有符合的案例</h2><p>換個關鍵字，或清除系列和新增條件再試一次。</p><button type="button" id="reset">清除篩選</button></div>
<div class="grid">{''.join(cards)}</div>
</main>
<footer class="wrap">Chromium 整頁實拍　·　部分示意圖由 OpenAI imagegen 生成　·　資料與交易均為本機示範</footer>
<dialog aria-labelledby="detail">
<div class="bar"><h2 id="detail" aria-live="polite"></h2>
<button id="toggle" type="button"></button><button id="close" aria-label="關閉預覽" autofocus>×</button></div>
<div class="frame" role="region" aria-label="完整截圖" tabindex="0"><img id="picture" alt=""></div>
<div class="bar"><button id="previous" aria-label="上一個案例">←</button>
<span id="index"></span><button id="next" aria-label="下一個案例">→</button>
<a id="visit">開啟作品 ↗</a></div></dialog>
</body></html>
""".encode()


def process(evidence=None, root=ROOT, *, replace_reviewed=False):
    folder = root / "examples/previews"
    page = root / "examples/index.html"
    record = folder / "shots.json"
    catalog = load(root / "library/catalog.json")
    rows = []
    entries = {}
    for item in approved(root, evidence, integrated=True):
        row = item["example"]
        key = row["id"]
        if key in catalog["revoked"]:
            continue
        rows.append(row)
        for mode, (width, height) in SIZES.items():
            name = f"{key}-{mode}.webp"
            path = folder / name
            source = f"start/{width}x{height}.png"
            digest = item["approval"]["evidence"]["images"][source]
            if evidence:
                # Keep original dimensions and content. No cropping or added UI.
                raw = read(evidence / "previews" / key / source)
                check(sha(raw) == digest, f"Changed screenshot {key}")
                data = subprocess.run([
                    "ffmpeg", "-v", "error", "-i", "pipe:0", "-map_metadata", "-1", "-frames:v", "1",
                    "-c:v", "libwebp", "-quality", "92", "-compression_level", "5", "-pix_fmt", "yuv420p",
                    "-f", "webp", "pipe:1"
                ], input=raw, capture_output=True, check=True).stdout
                check(path.resolve() == path and (not path.exists() or (path.stat().st_nlink == 1 and
                      (replace_reviewed or read(path) == data))),
                      f"Unexpected preview {name}, review the existing file first")
                inspect_webp(data)
                if not path.exists():
                    with path.open("xb") as stream:
                        stream.write(data)
                elif read(path) != data:
                    path.write_bytes(data)
            data = read(path)
            w, h = inspect_webp(data)
            check(w == width and h >= height, f"Invalid preview dimensions {name}")
            entries[name] = {"approvedPng": digest, "webp": sha(data)}
    check({f.name for f in folder.glob("*.webp")} == entries.keys(), "Incorrect screenshot inventory")
    html = render(ordered(rows), catalog["catalogVersion"], load(root / "library/taxonomy.json"))
    for path, blob in [(record, encode(entries)), (page, html)]:
        if evidence:
            check(path.resolve() == path and (not path.exists() or path.stat().st_nlink == 1),
                  "Indirect preview output")
            path.write_bytes(blob)
        check(read(path).replace(b"\r\n", b"\n") == blob, f"Stale preview index {path.name}")
    print("Verified", len(rows), "examples and", len(entries), "source previews")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["build", "verify"])
    parser.add_argument("evidence", nargs="?", type=Path)
    parser.add_argument("--replace-reviewed", action="store_true", help="replace existing WebPs from approved captures")
    args = parser.parse_args()
    check(not args.replace_reviewed or args.action == "build", "Replacement requires approved captures")
    check((args.action == "build") == bool(args.evidence), "Only build requires a screenshot folder")
    process(direct_path(args.evidence) if args.evidence else None, replace_reviewed=args.replace_reviewed)
