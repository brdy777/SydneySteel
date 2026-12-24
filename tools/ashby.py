# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "scipy==1.18.1", "pyproj==3.8.0"]
# ///
"""Test the two Whitney candidates and the Wash Brook gap against the existing registration without fitting either."""
import csv
import hashlib
import json
from itertools import product
import zipfile

import numpy as np
import revise1900 as v

folder = v.base.DATA / "ashby"
source = folder / "readings.csv"
catalog = {r['id']: r for r in csv.DictReader((v.base.ROOT/'data/library.csv').read_text(encoding='utf-8-sig').splitlines())}
baseline = json.loads((v.base.DATA / "map.js").read_text(encoding="utf8").split("=", 1)[1].strip(";\n "))
origin = np.array(baseline["origin"])
to_pixel = lambda pts: ((pts - origin) / np.array([2.0, -2.0])).round(2).tolist()

high = v.lookup["High St", "Whitney Ave"]
center = v.lookup["Center St", "Whitney Ave"]
hospital = v.lookup["Hospital St", "Whitney Ave"]
howe = v.lookup["Hospital St", "Howe St"]
assert v.roles[hospital] == v.roles[howe] == "new"
axis = v.Y[center] - v.Y[high]
unit = axis / v.distance(axis)
normal = np.array([-unit[1], unit[0]])


def fraction(a, b, q):
    return round(float(100 * ((q - a) @ (b - a)) / ((b - a) @ (b - a))), 1)


def measure(q, target):
    mapped = v.bounded(q[None, :])[0]
    d = mapped - v.Y[target]
    return dict(utm=mapped.round(2).tolist(), gap=round(float(v.distance(d)), 2),
                along=round(float(d @ unit), 2), across=round(float(d @ normal), 2))


sheets = []
for row in csv.DictReader(source.read_text().splitlines()):
    item = catalog[row['id']]
    sheet = dict(id=item['id'], file=item['file'], url=item['url'], date=item['date'], credit=item['credit'])
    for name in ('high', 'center', 'near', 'far', 'brook'):
        if not row[name + 'X']:
            continue
        q = np.array([float(row[name + k]) for k in 'XY'])
        assert np.all((q > 0) & (q < [int(item['width']), int(item['height'])]))
        sheet[name] = q.tolist()
        if name in ('near', 'far', 'brook'):
            sheet[name + 'Pct'] = fraction(np.array(sheet['high']), np.array(sheet['center']), q)
    sheets.append(sheet)

near = np.array(sheets[0]['near'])
assert np.array_equal(sheets[0]['far'], v.X[hospital])
assert not np.any(np.all(v.X[v.fit] == near, axis=1))

# Read modern Wash Brook, its Whitney Avenue culvert, and the interrupted Howe-Rigby corridor.
roads = {str(r[0]): (r[1], np.array([v.base.utm.transform(*c) for c in r[2]]))
         for r in json.loads((v.base.DATA / "roads.json").read_text(encoding="utf8"))}
whitney_seg = roads["65802"][1]
howe_end = roads["909755"][1][-1]
rigby_end = roads["61582"][1][-1]
colby_junction = roads["65134"][1][-1]

with zipfile.ZipFile(v.base.ROOT / "data/Sydney-GIS.zip") as zf:
    water = json.loads(zf.read("Water_lines_fpca-jrmt.geojson"))
    crossings = json.loads(zf.read("Crossings_62ap-bhwk.geojson"))

brook_lines = []
for feat in water["features"]:
    if feat["properties"].get("rivname_1") != "Wash Brook":
        continue
    coords = feat["geometry"]["coordinates"]
    lines = [coords] if isinstance(coords[0][0], (int, float)) else coords
    for line in lines:
        pts = np.array([v.base.utm.transform(*c[:2]) for c in line])
        mask = (pts[:, 0] >= 717300) & (pts[:, 0] <= 718100) & (pts[:, 1] >= 5112350) & (pts[:, 1] <= 5113100)
        if np.any(mask):
            brook_lines.append(to_pixel(pts))

culvert_pts = None
for feat in crossings["features"]:
    coords = feat["geometry"]["coordinates"]
    line = coords if isinstance(coords[0][0], (int, float)) else coords[0]
    pts = np.array([v.base.utm.transform(*c[:2]) for c in line])
    if abs(pts[0, 0] - 717682.27) < 1 and abs(pts[0, 1] - 5112712.29) < 1:
        culvert_pts = pts
        brook_lines.append(to_pixel(pts))
        break
assert culvert_pts is not None

culvert_hit = None
c1, c2 = culvert_pts[0], culvert_pts[-1]
for p1, p2 in zip(whitney_seg[:-1], whitney_seg[1:]):
    mat = np.column_stack([p2 - p1, -(c2 - c1)])
    if abs(np.linalg.det(mat)) > 1e-9:
        t, s = np.linalg.solve(mat, c1 - p1)
        if 0 <= t <= 1 and 0 <= s <= 1:
            culvert_hit = p1 + t * (p2 - p1)
            break
assert culvert_hit is not None

# Check sensitivity to a two-pixel shift on each axis in the 1900 reading.
sample = near + np.array(list(product(range(-2, 3), repeat=2)))
sensitivity = v.distance(v.bounded(sample) - v.Y[hospital])
results = dict(
    sheets=sheets,
    modernPct=fraction(v.Y[high], v.Y[center], v.Y[hospital]),
    hospital=v.Y[hospital].round(3).tolist(),
    span=round(float(v.distance(axis)), 1),
    near=measure(near, hospital),
    far=measure(v.X[hospital], hospital),
    howe=measure(v.X[howe], howe),
    culvert=dict(utm=culvert_hit.round(2).tolist(), pct=fraction(v.Y[high], v.Y[center], culvert_hit),
                 farGap=round(float(v.distance(culvert_hit - v.bounded(v.X[hospital][None, :])[0])), 2)),
    corridor=dict(
        howeEnd=dict(utm=howe_end.round(2).tolist(), pct=fraction(v.Y[high], v.Y[center], howe_end)),
        rigbyEnd=dict(utm=rigby_end.round(2).tolist(), pct=fraction(v.Y[high], v.Y[center], rigby_end)),
        colby=dict(utm=colby_junction.round(2).tolist(),
                   hospitalMetres=round(float(v.distance(colby_junction - v.Y[hospital])), 1)),
    ),
    brookLines=brook_lines,
    sensitivity=[round(float(x), 2) for x in (sensitivity.min(), sensitivity.max())],
    sha256=hashlib.sha256(source.read_bytes().replace(b'\r\n', b'\n')).hexdigest(),
)
print([(s['date'], s['nearPct'], s.get('brookPct'), s.get('farPct')) for s in sheets])
print({k: x for k, x in results.items() if k not in ('sheets', 'brookLines')})
(folder / 'study.js').write_text("window.ashby=" + json.dumps(results, indent=2) + ";\n", encoding='utf8')
