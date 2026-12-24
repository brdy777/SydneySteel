# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "scipy==1.18.1", "pyproj==3.8.0"]
# ///
"""Test the two Whitney candidates against the existing registration without fitting either."""
import csv
import json
import hashlib
from itertools import product

import numpy as np
import revise1900 as v

folder = v.base.DATA / "ashby"
source = folder / "readings.csv"
catalog = {r['id']: r for r in csv.DictReader((v.base.ROOT/'data/library.csv').read_text(encoding='utf-8-sig').splitlines())}
high = v.lookup["High St", "Whitney Ave"]
center = v.lookup["Center St", "Whitney Ave"]
hospital = v.lookup["Hospital St", "Whitney Ave"]
howe = v.lookup["Hospital St", "Howe St"]
assert v.roles[hospital] == v.roles[howe] == "new"
axis = v.Y[center]-v.Y[high]
unit = axis / v.distance(axis)
normal = np.array([-unit[1],unit[0]])

def fraction(a,b,q):
    return round(float(100*((q-a)@(b-a))/((b-a)@(b-a))),1)

def measure(q, target):
    mapped = v.bounded(q[None,:])[0]
    d = mapped - v.Y[target]
    return dict(utm=mapped.round(2).tolist(), gap=round(float(v.distance(d)),2),
                along=round(float(d@unit),2), across=round(float(d@normal),2))

sheets = []
for row in csv.DictReader(source.read_text().splitlines()):
    item = catalog[row['id']]
    sheet = dict(id=item['id'],file=item['file'],url=item['url'],date=item['date'],credit=item['credit'])
    for name in ('high','center','near','far'):
        if not row[name+'X']:
            continue
        q = np.array([float(row[name+k]) for k in 'XY'])
        assert np.all((q>0) & (q<[int(item['width']),int(item['height'])]))
        sheet[name] = q.tolist()
        if name in ('near','far'):
            sheet[name+'Pct'] = fraction(np.array(sheet['high']),np.array(sheet['center']),q)
    sheets.append(sheet)
near = np.array(sheets[0]['near'])
assert np.array_equal(sheets[0]['far'],v.X[hospital])
assert not np.any(np.all(v.X[v.fit]==near,axis=1))
# Check sensitivity to a two-pixel shift on each axis in the 1900 reading.
sample = near + np.array(list(product(range(-2,3),repeat=2)))
sensitivity = v.distance(v.bounded(sample)-v.Y[hospital])
results = dict(sheets=sheets, modernPct=fraction(v.Y[high],v.Y[center],v.Y[hospital]),
               hospital=v.Y[hospital].round(3).tolist(),
               span=round(float(v.distance(axis)),1), near=measure(near,hospital),
               far=measure(v.X[hospital],hospital), howe=measure(v.X[howe],howe),
               sensitivity=[round(float(x),2) for x in (sensitivity.min(),sensitivity.max())],
               sha256=hashlib.sha256(source.read_bytes().replace(b'\r\n',b'\n')).hexdigest())
print([(s['date'],s['nearPct'],s.get('farPct')) for s in sheets])
print({k:x for k,x in results.items() if k!='sheets'})
(folder/'study.js').write_text("window.ashby="+json.dumps(results,indent=2)+";\n",encoding='utf8')
