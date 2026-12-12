import copy
from pathlib import Path
import shutil
import tempfile
import unittest

from jsonschema.exceptions import ValidationError
from tools.library import ROOT, approved, approve, encode, load, validate_evidence


class LibraryTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        shutil.copytree(ROOT / 'library', self.root / 'library')
        shutil.copytree(ROOT / 'examples', self.root / 'examples')
        self.base = self.root / 'library/cases/exhibition'
        self.case = self.base / 'case.json'

    def mutate(self, change):
        obj = load(self.case)
        change(obj)
        self.case.write_bytes(encode(obj))

    def test_structural_review_and_stale_assertions(self):
        original = self.case.read_bytes()
        for change in (
            lambda r: r.update(status="draft"),
            lambda r: r.update(unknown=42),
            lambda r: r["rights"].update(license="unknown"),
            lambda r: r["states"][1].update(step=3),
            lambda r: r["states"][1].update(actions=["guess"]),
            lambda r: r["states"][1].update(source="../x.js"),
            lambda r: r["states"][1].update(id="start"),
            lambda r: r["states"][1].update(expect="different claim"),
            lambda r: r.update(id="filters"),
        ):
            with self.subTest(change=change):
                self.mutate(change)
                with self.assertRaises((ValueError, ValidationError)):
                    approved(self.root)
                self.case.write_bytes(original)

    def test_changed_or_missing_source_and_extra_files(self):
        example = self.root / 'examples/exhibition'
        extra = example / 'note.txt'
        extra.write_text('not part of this case')
        with self.assertRaisesRegex(ValueError, 'undeclared'):
            approved(self.root)
        extra.unlink()
        page = example / 'index.html'
        page.write_bytes(page.read_bytes() + b' ')
        with self.assertRaisesRegex(ValueError, 'stale'):
            approved(self.root)
        page.unlink()
        with self.assertRaisesRegex(ValueError, 'undeclared'):
            approved(self.root)

    def test_approval_requires_real_images_and_all_states(self):
        item = next(i for i in approved(self.root) if i["example"]["id"] == "exhibition")
        report = copy.deepcopy(item["approval"]["evidence"])
        key = "start/390x844.png"
        png = self.root / "previews/exhibition" / key
        png.parent.mkdir(parents=True)
        png.write_bytes(b'invalid')
        with self.assertRaisesRegex(ValueError, 'changed image'):
            validate_evidence(item, report, self.root)
        report["images"].pop(key)
        with self.assertRaisesRegex(ValueError, 'incomplete preview'):
            validate_evidence(item, report)
        with self.assertRaisesRegex(ValueError, 'expected review'):
            approve(self.root, "test", self.root, ["exhibition"])

    def test_wrong_viewport_or_semantic_version_invalidates_evidence(self):
        path = self.root / 'library/taxonomy.json'
        tax = load(path)
        tax["semanticVersion"] += 1
        path.write_bytes(encode(tax))
        with self.assertRaisesRegex(ValueError, 'stale'):
            approved(self.root)
        item = approved(ROOT)[0]
        report = copy.deepcopy(item["approval"]["evidence"])
        report['sizes'].pop()
        with self.assertRaisesRegex(ValueError, "incomplete checks"):
            validate_evidence(item, report)
