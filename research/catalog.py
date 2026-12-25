"""Read the atlas register without executing JavaScript or modifying originals."""
from collections import Counter
import csv
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
LOCAL = ROOT / 'runtime' / 'research'
STATES = ('Priority', 'Usable', 'Review', 'Unusable', 'Reference')
AREAS = ('Victoria Park', 'Whitney Pier', 'North End', 'Downtown', 'Wentworth',
         'Ashby', 'South End', 'Hardwood Hill', 'Steel Plant', 'Coke Ovens',
         'Railway', 'Harbour', 'Other', 'Unplaced')


def original(row):
    path = (ROOT / row['file']).resolve()
    if not path.is_relative_to(ROOT / 'assets') or path.suffix.lower() not in ('.jpg', '.png'):
        raise ValueError(row['id'])
    return path


def inventory(verify=False):
    records = json.loads((ROOT / 'data/library.js').read_text(encoding='utf8')
                         .split('=', 1)[1].rstrip('; \r\n'))
    with (HERE / 'screening.csv').open(encoding='utf8', newline='') as f:
        decisions = list(csv.DictReader(f))
    by_id = {r['id']: r for r in decisions}
    if len(by_id) != len(decisions):
        raise ValueError('Repeated screening ID')
    out = {}
    for r in records:
        if not r.get('file') or r['kind'] not in ('Photo', 'Postcard', 'Aerial', 'Map'):
            continue
        key = r['id']
        path = original(r)
        if key in out or not path.is_file():
            raise ValueError(f'Duplicate ID or missing file for {key}')
        if verify and hashlib.sha256(path.read_bytes()).hexdigest() != r['sha256']:
            raise ValueError(f'Original changed for {key}')
        plan = r['kind'] == 'Map'
        pick = by_id.pop(key, {})
        areas = pick.get('areas', 'Unplaced').split('|')
        state = pick.get('state', 'Reference' if plan else 'Review')
        if state not in STATES or not set(areas) <= set(AREAS):
            raise ValueError(key)
        r.update(areas=areas, status=state, reason=pick.get('reason', 'Unscreened'),
                 period=('Undated' if r['start'] is None else
                         'Outside' if r['end'] < 1900 or r['start'] > 1950 else
                         'Within' if 1900 <= r['start'] and r['end'] <= 1950 else 'Overlap'))
        out[key] = r
    if by_id:
        raise ValueError(f'Missing catalogue entries {list(by_id)}')
    return out


if __name__ == '__main__':
    items = inventory(True)
    print(len(items), 'verified images')
    for period in ['Within', 'Overlap', 'Undated', 'Outside']:
        print(period, Counter(i['status'] for i in items.values() if i['period'] == period))
