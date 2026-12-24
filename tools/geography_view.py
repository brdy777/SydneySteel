# /// script
# dependencies = ["shapely==2.2.0"]
# ///
"""uv run tools/geography_view.py — rebuild inferred labels, leaving source geometry alone."""
import json
from pathlib import Path
import re

from shapely import STRtree, transform
from shapely.geometry import shape
from shapely.ops import unary_union

DATA = Path(__file__).resolve().parents[1] / 'data'


def read(name, field='features'):
    script = (DATA / (name + '.js')).read_text(encoding='utf-8')
    return json.loads(script.split('=', 1)[1].strip().rstrip(';'))[field]


def metric(feature):
    # Local metres suffice for corridor comparisons across the city.
    return transform(shape(feature['geometry']), lambda xy: (xy + [60.19, -46.14]) * [77300, 111150])


def short(name):
    suffix = {'Street': 'St', 'Road': 'Rd', 'Avenue': 'Ave', 'Drive': 'Dr'}
    return re.sub(r' (Street|Road|Avenue|Drive)$', lambda m: ' ' + suffix[m[1]], name)


def build():
    former = [r for r in read('streetAtlas', 'lines') if 1978 in r['properties']['sheets']]
    later = read('censusRoads')
    lines = list(map(metric, later))
    index = STRtree(lines)
    older = list(map(metric, former))
    old_index = STRtree(older)
    labels = {}
    replaced = {}
    for row in read('historic'):
        p = row['properties']
        if p['group'] != 'Streets':
            continue
        road = metric(row)
        nearby = index.query(road, predicate='dwithin', distance=16)
        # A road observed in 2005/06 supersedes earlier linework only where it
        # already covers most of that segment. Keep cross streets.
        for year in (2005, 2006):
            updates = [lines[i] for i in nearby if later[i]['properties']['validYear'] <= year]
            if updates and road.intersection(unary_union(updates).buffer(12, cap_style=2)).length > road.length * .65:
                replaced[p['key']] = year
                break
        if p['name'] != 'Road' or road.length < 28:
            continue
        candidates = {}
        for i in nearby:
            name = short(later[i]['properties']['name'])
            candidates.setdefault(name, []).append(i)
        # Require most of the federal line to follow a single named corridor
        # both before and after the survey. Flat ends reject crossings.
        matches = []
        for name, ids in candidates.items():
            if name == 'Unnamed road':
                continue
            band = unary_union([lines[i] for i in ids]).buffer(16, cap_style=2)
            if road.intersection(band).length < .8 * road.length:
                continue
            prior = [i for i in old_index.query(road, predicate='dwithin', distance=32)
                     if former[i]['properties']['name'] == name]
            if not prior or road.intersection(unary_union([older[i] for i in prior]).buffer(32, cap_style=2)).length < .65 * road.length:
                continue
            matches.append(dict(name=name, earlier=sorted(former[i]['properties']['key'] for i in prior),
                                later=sorted(int(later[i]['properties']['segment']) for i in ids)))
        if len(matches) == 1:
            labels[p['key']] = matches[0]
    return dict(labels=labels, replaced=replaced)


if __name__ == '__main__':
    result = build()
    script = 'window.viewLabels=' + json.dumps(result, sort_keys=True, separators=(',', ':')) + '\n'
    (DATA / 'viewLabels.js').write_bytes(script.encode())
    print(len(result['labels']), 'segments,', len({r['name'] for r in result['labels'].values()}), 'street names')
