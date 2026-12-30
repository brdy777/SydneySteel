# /// script
# dependencies = ["shapely==2.2.0"]
# ///
"""uv run tools/geography_view.py — rebuild inferred labels, leaving source geometry alone."""
from collections import defaultdict
import csv
import json
from pathlib import Path
import re

from shapely import STRtree, transform
from shapely.geometry import LineString, shape
from shapely.ops import substring, unary_union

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


def segments(line):
    coords = list(line.coords)
    for a, b in zip(coords, coords[1:]):
        if a != b:
            yield LineString([a, b])


def direction(edge):
    a, b = edge.coords
    return complex(b[0]-a[0], b[1]-a[1]) / edge.length


def replacement(road, nearby, lines, later):
    # A crossing or a nearby endpoint alone must not retire an older road.
    # Measure only portions running within 30 degrees of each other.
    edges = [(later[i]['properties']['validYear'], e, direction(e))
             for i in nearby for e in segments(lines[i])]
    # Keep distances on the original survey line, including uncovered ends.
    intervals = defaultdict(list)
    offset = 0
    for part in segments(road):
        axis = direction(part)
        for year, edge, bearing in edges:
            if abs((axis / bearing).real) < .8660254 or part.distance(edge) > 12:
                continue
            hit = part.intersection(edge.buffer(12, cap_style=2))
            if hit.length:
                intervals[year].append((offset + part.project(hit.boundary.geoms[0]),
                                        offset + part.project(hit.boundary.geoms[1])))
        offset += part.length
    covered = []
    changes = {}
    for year in sorted(intervals):
        covered.extend(intervals[year])
        end = 0
        gaps = []
        for a, b in sorted(covered):
            if a > end:
                gaps.append((end, a))
            end = max(end, b)
        if end < road.length:
            gaps.append((end, road.length))
        missing = sum(b-a for a, b in gaps)
        # Avoid clipping a short line for incidental overlap. Ignore small
        # internal gaps only when most of the survey segment is covered.
        if missing >= road.length * .35:
            continue
        spans = [substring(road, a, b) for a, b in gaps if b-a > 12]
        if not spans:
            return year, changes
        changes[year] = [[[round(x/77300-60.19, 8), round(y/111150+46.14, 8)]
                          for x, y in span.coords] for span in spans]
    return None, changes


def review(result, candidates):
    # Same-name comparisons are leads. Missing coverage cannot date a street.
    plans = defaultdict(list)
    for f in read('streetAtlas', 'lines') + read('beatonAtlas'):
        p = f['properties']
        if p['group'] == 'Streets':
            for sheet in p['sheets']:
                plans[sheet, p['name']].append((p['key'], metric(f)))
    # These two source traces share the same vertices. Report separately
    # without assigning a rename date or extending either name to other years.
    grand = plans[1955, 'Grand Lake Rd']
    welton = plans[1978, 'Welton St']
    assert len(grand) == len(welton) == 1 and grand[0][1].equals(welton[0][1])
    with (DATA / 'roadReview.csv').open('w', encoding='utf-8', newline='') as out:
        writer = csv.writer(out, lineterminator='\n')
        writer.writerow(['NTDB_1988_96', 'candidate_name', 'illustration_1934', 'plan_1952_57', 'plan_1978',
                         'possible_1952_57_Grand_Lake_for_Welton',
                         'CanVec_segments', 'display_replacement_year', 'longitude', 'latitude'])
        for row in read('historic'):
            p = row['properties']
            if p['group'] != 'Streets':
                continue
            key = p['key']
            label = candidates.get(key, {})
            name = label.get('name', '')
            road = metric(row)
            links = []
            for sheet, street in [(1934, name), (1955, name), (1978, name),
                                  (1955, 'Grand Lake Rd' if name == 'Welton St' else '')]:
                parts = [(k, line) for k, line in plans[sheet, street]
                         if road.intersection(line.buffer(32, cap_style=2)).length > 0]
                band = unary_union([line for _, line in parts]).buffer(32, cap_style=2)
                if parts and road.intersection(band).length >= .65 * road.length:
                    links.append(' '.join(sorted(k for k, _ in parts)))
                else:
                    links.append('')
            writer.writerow([key, name, *links, ' '.join(map(str, label.get('later', []))),
                             result['replaced'].get(key, ''), *row['geometry']['coordinates'][0]])


def build():
    former = [r for r in read('streetAtlas', 'lines') if 1978 in r['properties']['sheets']]
    later = read('censusRoads')
    lines = list(map(metric, later))
    index = STRtree(lines)
    older = list(map(metric, former))
    old_index = STRtree(older)
    labels = {}
    replaced = {}
    partial = {}
    review_rows = {}
    for row in read('historic'):
        p = row['properties']
        if p['group'] != 'Streets':
            continue
        road = metric(row)
        nearby = index.query(road, predicate='dwithin', distance=16)
        year, changes = replacement(road, nearby, lines, later)
        if changes:
            partial[p['key']] = changes
        if year:
            replaced[p['key']] = year
        if p['name'] != 'Road' or road.length < 28:
            continue
        candidates = {}
        for i in nearby:
            name = short(later[i]['properties']['name'])
            candidates.setdefault(name, []).append(i)
        # Require most of the federal line to follow a single named corridor
        # both before and after the survey. Flat ends reject crossings.
        matches = []
        plausible = []
        for name, ids in candidates.items():
            if name == 'Unnamed road':
                continue
            band = unary_union([lines[i] for i in ids]).buffer(16, cap_style=2)
            if road.intersection(band).length < .8 * road.length:
                continue
            plausible.append(dict(name=name, later=sorted(int(later[i]['properties']['segment']) for i in ids)))
            prior = [i for i in old_index.query(road, predicate='dwithin', distance=32)
                     if former[i]['properties']['name'] == name]
            if not prior or road.intersection(unary_union([older[i] for i in prior]).buffer(32, cap_style=2)).length < .65 * road.length:
                continue
            matches.append(dict(name=name, earlier=sorted(former[i]['properties']['key'] for i in prior),
                                later=sorted(int(later[i]['properties']['segment']) for i in ids)))
        if len(plausible) == 1:
            review_rows[p['key']] = plausible[0]
        if len(matches) == 1:
            labels[p['key']] = matches[0]
    return dict(labels=labels, replaced=replaced, partial=partial), review_rows


if __name__ == '__main__':
    # Synthetic crossings and phased updates exercise the display rule.
    lines = [LineString([(50, -20), (50, 20)]), LineString([(0, 2), (40, 2)]),
             LineString([(40, 2), (98, 2)])]
    later = [dict(properties=dict(validYear=y)) for y in (2005, 2007, 2012)]
    road = LineString([(0, 0), (100, 0)])
    assert replacement(road, [0, 1], lines, later)[0] is None
    assert replacement(road, [0, 1, 2], lines, later)[0] == 2012
    assert replacement(LineString([(46, 0), (54, 0)]), [0], lines, later)[0] is None
    year, fragments = replacement(road, [0], [LineString([(20, 0), (100, 0)])], later)
    assert year is None and len(fragments[2005]) == 1
    result, candidates = build()
    review(result, candidates)
    script = 'window.viewLabels=' + json.dumps(result, sort_keys=True, separators=(',', ':')) + '\n'
    (DATA / 'viewLabels.js').write_bytes(script.encode())
    print(len(result['labels']), 'segments,', len({r['name'] for r in result['labels'].values()}), 'street names')
