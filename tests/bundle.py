"""Exercise the real Skill and gallery archives in a fresh project with no credentials."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.cases import manage  # noqa: E402

archive = Path(sys.argv[1]).absolute()
with tempfile.TemporaryDirectory() as raw:
    project = Path(raw).resolve()
    (project/"DESIGN.md").write_bytes(b"keep me")
    def install(action):
        subprocess.run(["node", "tools/install.mjs", action, str(project)], cwd=ROOT, check=True)

    install("install")
    finder = project / ".agents/skills/designweave/scripts/cases.mjs"

    def query(*options):
        payload = subprocess.check_output(["node", str(finder), "--project", str(project), *options,
            "mobile booking sold out subtotal retry"], cwd=project)
        assert len(payload) <= 12 * 1024
        return json.loads(payload)

    assert query()["access"] == "summary-only"
    assert manage("preview", project, archive)["status"] == "absent"
    manage("install", project, archive)
    before = {p: p.stat().st_mtime_ns for p in project.rglob("*")}
    data = query("--state", "filters/retry")
    assert data["access"] == "verified-text" and data["pack"] == "verified"
    assert len(data["items"]) == 3
    for index, item in enumerate(data["items"]):
        ref = item["reference"]
        assert len(ref["images"]) == (1 if index else 2)
        assert all((project / path).is_file() for path in ref["images"])
        assert ref["excerpt"].removesuffix("…") in (project/ref["source"]).read_text(encoding="utf8")
    assert next(item for item in data["items"] if item["id"] == "filters")["reference"]["state"] == "retry"
    assert before == {p: p.stat().st_mtime_ns for p in project.rglob("*")}
    shot = project / data["items"][0]["reference"]["images"][0]
    image = shot.read_bytes()
    shot.write_bytes(b"edited")
    assert query()["pack"] == "pack-mismatch"
    assert all("reference" not in row for row in query()["items"])
    shot.write_bytes(image)
    active = project / ".designweave/cases/active.json"
    raw = active.read_bytes()
    damaged = json.loads(raw)
    damaged["current"]["catalogVersion"] = "77.1.1"
    active.write_text(json.dumps(damaged))
    assert query()["access"] == "summary-only"
    active.write_bytes(raw)
    assert query()["access"] == "verified-text"
    install("remove")
    assert active.exists()
    manage("remove", project)
    assert (project/"DESIGN.md").read_bytes() == b"keep me"
    print("Real installed pack passed: size, evidence, fallback, no writes and independent removal")
