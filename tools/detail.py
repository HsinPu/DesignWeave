import copy
from urllib.parse import urlencode

if __package__:
    from .library import ROOT, load, read, check
    from .gallery import pages
else:
    from library import ROOT, load, read, check
    from gallery import pages


def details(item, root=ROOT):
    row = copy.deepcopy(item["example"])
    key = row["id"]
    base = root / "examples" / key
    reading = load(root / "library/cases" / key / "reading.json")
    check(reading.keys() == {s["id"] for s in row["states"]}, f"{key}: incomplete state guidance")
    row["reviewDate"] = item["approval"]["date"]
    row["browser"] = item["approval"]["evidence"]["environment"]["browser"]
    for state in row["states"]:
        guide = reading[state["id"]]
        lines = read(base / state["source"]).decode().splitlines()
        index = next((i for i, line in enumerate(lines) if guide["anchor"] in line), None)
        check(index is not None and guide["anchor"] and guide["how"].strip(),
              f"{key}: stale source location {state['id']}")
        first = max(index-2, 0)
        snippet = "\n".join(lines[first:first+10])
        state["line"] = first+1
        state["excerpt"] = snippet[:1400]+("…" if len(snippet)>1400 else "")
        state["how"] = guide["how"]
        test = next(t for t in item["plan"]["cases"] if t["id"] == state["test"])
        state["query"] = "?" + urlencode(test["query"]) if test.get("query") else ""
        for field in ["test", "step", "assert"]:
            del state[field]
    del row["check"]
    return row
