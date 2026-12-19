"""Validate the authoring-only site inventory and compile a scoped, reversible layer."""
import json
import re
from pathlib import Path
from release import check, sha

ROOT = Path(__file__).resolve().parents[1]
COVER = ROOT / 'library/site-colors'
BASE = ROOT / 'benchmarks/fixtures/site-colors.json'
SELECTOR = re.compile(r"""[a-zA-Z0-9\.#_\-: ,\[\]\(\)="'~\*\+\^$>]+""")


def current_inventory():
    """Keep the F0 routes immutable and check each replacement receipt before use."""
    items = json.loads(BASE.read_bytes())['inventory']
    revisions = json.loads((ROOT / 'benchmarks/colors/layout-revisions.json').read_bytes())
    check(set(revisions) == {'daymark', 'flowkit', 'gatehouse', 'pulsegrid'}, 'Unknown layout revisions')
    for item in items:
        key = item['id']
        if key in revisions:
            raw = (ROOT / 'library/cases' / key / 'approval.json').read_bytes()
            proof = json.loads(raw)['evidence']
            version = dict(source=proof['source'], version=proof['version'], approval=sha(raw))
            check(proof['id'] == key and version == revisions[key], f'Stale layout revision {key}')
            item.update(version)
    return items


def checked_scope(binding, profile, inventory, roles):
    key = binding['caseId']
    fields = {'schemaVersion', 'caseId', 'caseVersion', 'source', 'phase', 'priority', 'routes', 'states',
              'bindingHash', 'checks', 'preserve', 'effects'}
    check(set(profile) == fields and profile['schemaVersion'] == 1, f'Unexpected coverage format {key}')
    check(binding['tier'] == 'full' and binding['caseVersion'] == profile['caseVersion'] == inventory['version'] and
          binding['source'] == profile['source'] == inventory['source'] and key == profile['caseId'] == inventory['id']
          and profile['bindingHash'] == sha(json.dumps(binding, ensure_ascii=False, separators=(',', ':')).encode()),
          f'Stale coverage {key}')
    check(all(profile[f] == inventory[f] for f in ('routes', 'states', 'priority', 'phase')) and
          set(profile['states']) == set(binding['states']), f'Incomplete route/state coverage {key}')
    check(profile['checks'] and profile['preserve'].keys() == set(binding['protected']), f'Incomplete checks {key}')
    for sel, reason in profile['preserve'].items():
        check(SELECTOR.fullmatch(sel) and reason.strip() and sel not in ('*', 'body', 'html', 'main', '[data-page]'),
              f'Invalid protection {key}')
    seen = set()
    for rule in profile['checks']:
        check(set(rule) == {'selector', 'when', 'property', 'role', 'count'} and
              SELECTOR.fullmatch(rule['selector']) and rule['role'] in roles and
              rule['property'] in {'color', 'backgroundColor', 'borderTopColor', 'fill', 'stroke', 'accentColor'}
              and (rule['count'] == 'positive' or type(rule['count']) is int and rule['count'] > 0),
              f'Invalid component check {key}')
        where = rule['when']
        allowed = {'always', *('route/' + r for r in profile['routes']), *('state/' + s for s in profile['states'])}
        token = (where, rule['selector'], rule['property'])
        check(where in allowed and token not in seen, f'Ambiguous component check {key}')
        seen.add(token)
    check(('always', 'body', 'backgroundColor') in seen, f'Page color not checked {key}')
    for name, selectors in profile['effects'].items():
        check(name in EFFECTS and selectors and all(SELECTOR.fullmatch(s) for s in selectors),
              f'Invalid effect {key}')


# The allowed templates contain no author-provided property values or URLs.
EFFECTS = {
    'caption': 'justify-self:start;box-shadow:0 0 0 clamp(10px,1.6vw,24px) var(--dw-surface-panel)!important',
    'mat': 'box-shadow:0 0 0 6px var(--dw-surface-panel)!important',
    'swatch': 'background-color:var(--t)!important',
    # Dispatch labels name three fixed colors. Keep that code on the rim of
    # each numbered pin, independently of its themed foreground and surface.
    'route-code': 'border-color:var(--t)!important;box-shadow:0 0 0 2px var(--dw-surface-raised)!important',
    'capacity': 'background-image:linear-gradient(90deg,var(--c) var(--pct),var(--dw-surface-page) var(--pct))!important',
    'levels': 'background-image:repeating-linear-gradient(to top,var(--dw-border-subtle) 0 1px,transparent 1px 20%)!important',
    'narrow': 'align-self:flex-start',
    'unfiltered': 'filter:none!important',
    'channel': 'border-top-color:var(--hue)!important',
    'level-meter': ('background-image:repeating-linear-gradient(transparent 0 5px,var(--dw-surface-page) 5px 8px),'
                    'linear-gradient(var(--dw-status-danger-mark) 10%,var(--dw-status-warning-mark) 10% 32%,'
                    'var(--dw-status-success-mark) 32%)!important'),
    'slider': ('background:linear-gradient(var(--dw-text-body) 0 0) center/6px 100% no-repeat,'
               'repeating-linear-gradient(0deg,var(--dw-border-control) 0 1px,transparent 1px 8px) center/32px 92% no-repeat!important'),
    # Sticky notes and their ink are authored content. Only the vote counters,
    # selection, disabled cue and focus rings belong to the surrounding UI.
    'paper': '--ink:#222522!important',
    'hue-sample': 'background-color:var(--paper)!important',
    'vote': 'box-shadow:0 0 0 3px var(--dw-text-body),0 0 0 7px var(--dw-surface-page)!important',
    'slant': 'box-shadow:0 0 0 clamp(10px,1.6vw,24px) var(--dw-surface-panel),3vw 0 0 clamp(10px,1.6vw,24px) var(--dw-surface-panel)!important',
    'daily': 'background-image:linear-gradient(90deg,var(--dw-chart-cat-1) var(--dw-portion),var(--dw-surface-page) 0)!important',
    'goal': 'background-image:linear-gradient(90deg,var(--c) var(--dw-portion),var(--dw-surface-page) 0)!important',
    'completion': 'background-image:conic-gradient(var(--dw-chart-cat-1) var(--level),var(--dw-surface-page) 0)!important',
    'ring': 'background-image:radial-gradient(circle closest-side,var(--dw-surface-panel) 86%,transparent 87%),conic-gradient(var(--dw-chart-cat-1) var(--amount),var(--dw-border-subtle) 0)!important',
    'divider': 'box-shadow:0 0 0 1px var(--dw-focus-outer)!important',
    'author-ink': 'color:var(--ink)!important',
    'no-shadow': 'box-shadow:none!important',
    'backdrop': 'background-color:color-mix(in srgb,var(--dw-surface-page) 33%,#050b13 67%)!important;opacity:.76!important',
    'surface': 'background-image:none!important;text-shadow:none!important',
    'legible': 'opacity:1!important;text-shadow:none!important;mix-blend-mode:normal!important',
    'grid': 'background-image:linear-gradient(var(--dw-border-subtle) 1px,transparent 1px),linear-gradient(90deg,var(--dw-border-subtle) 1px,transparent 1px)!important',
    'elevation': 'box-shadow:0 4px 18px color-mix(in srgb,var(--dw-text-body) 10%,transparent),inset 0 0 0 1px var(--dw-border-subtle)!important',
    'keyline': 'box-shadow:inset 0 0 0 1px var(--dw-border-control)!important',
    'active': 'box-shadow:inset 0 -3px var(--dw-text-link)!important;text-decoration:underline!important;text-underline-offset:.27em',
    'focus': 'outline-color:var(--dw-focus-outer)!important',
    'rule': 'box-shadow:4px 4px var(--dw-text-body)!important'
}

def compile_profile(binding, profile):
    """Emit screen-only rules. Protected objects retain their own style and user-selected colors."""
    key = binding['caseId']
    prefix = f'html[data-dw-theme][data-dw-site="{key}"][data-dw-tier="full"]'
    protected = ','.join(binding['protected'])
    exclude = f':not(:where(:is({protected}),:is({protected}) *))' if protected else ''
    lines = ['@media screen{']

    def emit(selector, style):
        pseudo = re.search(r'::?(before|after|backdrop|marker|placeholder)$', selector)
        suffix = ''
        if pseudo:
            suffix = '::' + pseudo.group(1)
            selector = selector[:pseudo.start()]
        if selector == ':root':
            target = prefix
        else:
            target = prefix + ' :where(' + selector + ')' + exclude
        lines.append(target + suffix + '{' + style + '}')

    def declarations(values):
        return ''.join(f"{k}:var(--dw-{v.replace('.', '-')})!important;" for k, v in values.items())

    if profile['phase'] != 'regression':
        emit(':root', declarations(binding['variables']))
        for rule in binding['components']:
            emit(rule['selector'], declarations(rule['style']))
    for name, selectors in profile['effects'].items():
        for sel in selectors:
            emit(sel, EFFECTS[name])
    # Two original sprites are printed with multiply blending. Recreate the
    # original paper *inside* the sprite so the changing page cannot tint it.
    backings = {'sprout': ('.plate', '#fbf8e9'), 'stillwood': ('.spread .b', '#eae5dd')}
    if key in backings:
        sel, paper = backings[key]
        check('.plate' in profile['preserve'], f'Missing artwork protection {key}')
        target = prefix + ' :where(' + sel + ')'
        lines.append(target + '{mix-blend-mode:normal!important;background-color:' + paper + '!important}')
        lines.append(target + '::before{mix-blend-mode:multiply!important}')
        if key == 'sprout':
            # Keep the three small bag prints on separate blend layers.
            # Otherwise a fractional row origin can shift a raster column.
            lines.append(prefix + ' :where(#bagList .plate){will-change:mix-blend-mode}')
    lines.append('}')
    return ('\n'.join(lines)+'\n').encode()
