"""Build disposable, self-contained test copies. Never alter approved originals."""
from hashlib import sha256
import json
from pathlib import Path
from tempfile import mkdtemp
import re

from library import ROOT, SHARED, sources, case_bytes, check


def digest(data):
    return sha256(data).hexdigest()


def isolate():
    folder = ROOT / '.artifacts'
    folder.mkdir(exist_ok=True)
    check(folder.resolve() == folder, 'Expected local artifacts folder')
    root = Path(mkdtemp(prefix='flagships-originals-', dir=folder))
    catalog = (ROOT / 'benchmarks/flagships/g0/cases.json').read_bytes()
    index = json.loads((ROOT / 'skills/designweave/assets/cases.json').read_bytes())
    version = json.loads((ROOT / 'library/catalog.json').read_bytes())['catalogVersion']
    check(index == dict(json.loads(catalog), catalogVersion=version), 'Unreviewed layout change')
    check(digest(case_bytes(ROOT / 'examples/site.js')) ==
          json.loads((ROOT / 'library/extended/sites.json').read_bytes())['runtime'], 'Unreviewed site script')
    pin = json.loads((ROOT / 'benchmarks/flagships/baseline.json').read_bytes())
    check(digest(catalog) == pin['publication']['skills/designweave/assets/cases.json'], 'Unapproved catalog')
    approved = {e['id']: e['source'] for e in json.loads(catalog)['entries']}
    manifest = {}
    for item in sources():
        entry = item['example']
        key = entry['id']
        check(entry['status'] == 'published' and approved[key] == item['digest'], 'Stale source '+key)
        dest = root / key
        dest.mkdir()
        files = {}
        for rel in item['plan']['files']:
            name = rel.split('/')[-1]
            check(rel in [f'examples/{key}/{f}' for f in entry['files']] +
                  [f'examples/{f}' for f in SHARED] and name not in files, rel)
            original = case_bytes(ROOT / rel)
            data = original
            if name == 'index.html':
                data = re.sub(rb'(\b(?:src|href)\s*=\s*["\'])\.\./(site\.(?:css|js))(?=["\'])', rb'\1\2', original)
                check(b'../site.' not in data, 'Unrecognized shared path')
            with (dest / name).open('xb') as handle:
                handle.write(data)
            files[name] = dict(original=rel, before=digest(original), after=digest(data))
        manifest[key] = dict(source=item['digest'], files=files)
    check(set(approved) == set(manifest), 'Incomplete catalog')
    (root / 'mapping.json').write_text(json.dumps(manifest, indent=2), encoding='utf8')
    return root


if __name__ == '__main__':
    print(isolate())
