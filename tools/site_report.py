"""Render reviewed counts in the static planning guide without importing raw captures."""
import argparse
import html
import json
import re
from pathlib import Path

from release import check, sha
from site_colors import current_inventory

ROOT = Path(__file__).resolve().parents[1]
GUIDE = ROOT / "docs/planning/site-colors/coverage.html"


def load(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def render():
    report = load("benchmarks/results/site-colors.json")
    inventory = current_inventory()
    proof = load("skills/designweave/assets/color-evidence.json")
    details = {row["id"]: row for row in report["detail"]}
    check(report["digest"] == proof["digest"] and
          list(details) == [item["id"] for item in proof["eligible"]], "Evidence list mismatch")
    document = GUIDE.read_text(encoding="utf-8")
    document = re.sub(r'<p class="score" data-score="[^"]+">[^\n]*</p>\n', '', document)
    document = re.sub(r' · <span data-score="[^"]+">[^<]+</span>', '', document)
    for item in inventory:
        key = item["id"]
        entry = details.get(key)
        original = item["phase"] == "regression"
        selector = 'data-keep' if original else 'data-case'
        marker = f'{selector}="{key}"'
        check(document.count(marker) == 1, f"Missing or duplicated card {key}")
        offset = document.index(marker)
        if not entry:
            check(not original, f"Lost existing site {key}")
            continue
        path = f"library/site-colors/{key}/coverage.json"
        coverage = json.dumps(load(path), ensure_ascii=False, separators=(',', ':')).encode()
        check(sha(coverage) == entry["coverageHash"] and entry["source"] == item["source"],
              f"Stale display evidence {key}")
        counts = [entry[k] for k in ('route', 'state')]
        passes = sum(row['passed'] for row in counts)
        blocked = sum(row['blocked'] for row in counts)
        expected = (len(item["routes"]) + len(item["states"])) * len(proof["paletteSet"]) * 4
        check(passes + blocked == expected and blocked == (240 if key == 'filters' else 0),
              f"Unresolved evidence {key}")
        score = f'{passes:,} 格通過' + (f'，{blocked:,} 格原生限制' if blocked else '')
        if original:
            insert = document.index('</small>', offset)
            block = f' · <span data-score="{key}">{score}</span>'
        else:
            insert = document.index('</h3>\n', offset) + 6
            text = html.escape(entry["scope"])
            block = (f'<p class="score" data-score="{key}"><b>整站對照 · {score}</b>　{text} '
                     f'<a href="../../../{path}">查看檢查項目</a></p>\n')
        document = document[:insert] + block + document[insert:]
    check(document.count('data-score="') == len(details), 'Unexpected evidence fragments')
    return document


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    result = render()
    if args.write:
        GUIDE.write_text(result, encoding='utf-8', newline='\n')
    else:
        check(result == GUIDE.read_text(encoding='utf-8'), "Rebuild the reviewed coverage guide")
    print(result.count('data-score="'), 'verified coverage records')
